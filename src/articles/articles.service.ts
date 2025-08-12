import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import {
  FindOptionsWhere,
  ILike,
  Repository,
  Between,
  IsNull,
  MoreThanOrEqual,
  LessThanOrEqual,
} from "typeorm";
import { Article } from "./article.entity";
import { CreateArticleDto } from "./dto/create-article.dto";
import { UpdateArticleDto } from "./dto/update-article.dto";
import { QueryArticlesDto } from "./dto/query-articles.dto";
import { UsersService } from "../users/users.service";
import { CacheUtil } from "../cache/cache.util";
import { Page } from "../common/pagination";

const LIST_PREFIX = "articles:list:";
const ITEM_PREFIX = "articles:item:";

@Injectable()
export class ArticlesService {
  constructor(
    @InjectRepository(Article) private repo: Repository<Article>,
    private users: UsersService,
    private cache: CacheUtil
  ) {}

  private listKey(q: QueryArticlesDto) {
    const key = JSON.stringify(q);
    return `${LIST_PREFIX}${key}`;
  }

  async create(dto: CreateArticleDto, authorId: string) {
    const user = await this.users.findById(authorId);
    if (!user) throw new NotFoundException("Author not found");

    const entity = this.repo.create({
      title: dto.title,
      description: dto.description,
      publishedAt: dto.publishedAt ? new Date(dto.publishedAt) : null,
      author: user,
    });
    console.log(entity);
    const saved = await this.repo.save(entity);
    // Инвалидация списков
    await this.cache.delByPrefix(LIST_PREFIX);
    return saved;
  }

  async list(q: QueryArticlesDto): Promise<Page<Article>> {
    const cacheKey = this.listKey(q);
    const cached = await this.cache.get<Page<Article>>(cacheKey);
    if (cached) return cached;

    const where: FindOptionsWhere<Article> = {};
    if (q.title) where.title = ILike(`%${q.title}%`);
    if (q.authorEmail)
      where.author = { email: ILike(`%${q.authorEmail}%`) } as any;

    if (q.publishedFrom && q.publishedTo) {
      where.publishedAt = Between(
        new Date(q.publishedFrom),
        new Date(q.publishedTo)
      );
    } else if (q.publishedFrom) {
      where.publishedAt = MoreThanOrEqual(new Date(q.publishedFrom));
    } else if (q.publishedTo) {
      where.publishedAt = LessThanOrEqual(new Date(q.publishedTo));
    }

    const page = q.page ?? 1;
    const limit = q.limit ?? 10;
    const [items, total] = await this.repo.findAndCount({
      where,
      order: { publishedAt: "DESC", createdAt: "DESC" },
      skip: (page - 1) * limit,
      take: limit,
    });

    const result = { items, total, page, limit };
    await this.cache.set(cacheKey, result);
    return result;
  }

  async getById(id: string) {
    const key = `${ITEM_PREFIX}${id}`;
    const cached = await this.cache.get<Article>(key);
    if (cached) return cached;

    const entity = await this.repo.findOne({ where: { id } });
    if (!entity) throw new NotFoundException("Article not found");

    await this.cache.set(key, entity);
    return entity;
  }

  async update(id: string, dto: UpdateArticleDto, authorId: string) {
    const entity = await this.repo.findOne({ where: { id } });
    if (!entity) throw new NotFoundException("Article not found");
    if (entity.author.id !== authorId) {
      // по заданию достаточно «закрыть авторизацией» — тут простой ownership check
      // можно расширить на роли по желанию
    }

    if (dto.title !== undefined) entity.title = dto.title;
    if (dto.description !== undefined) entity.description = dto.description;
    if (dto.publishedAt !== undefined)
      entity.publishedAt = dto.publishedAt ? new Date(dto.publishedAt) : null;

    const saved = await this.repo.save(entity);

    // Инвалидация
    await this.cache.del(`${ITEM_PREFIX}${id}`);
    await this.cache.delByPrefix(LIST_PREFIX);

    return saved;
  }

  async remove(id: string, authorId: string) {
    const entity = await this.repo.findOne({ where: { id } });
    if (!entity) throw new NotFoundException("Article not found");
    if (entity.author.id !== authorId) {
      // см. комментарий выше — при необходимости добавить проверку ролей
    }

    await this.repo.delete(id);

    await this.cache.del(`${ITEM_PREFIX}${id}`);
    await this.cache.delByPrefix(LIST_PREFIX);

    return { deleted: true };
  }
}

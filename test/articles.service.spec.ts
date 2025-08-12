// test/articles.service.spec.ts
import { Test } from "@nestjs/testing";
import { ArticlesService } from "../src/articles/articles.service";
import { getRepositoryToken } from "@nestjs/typeorm";
import { Article } from "../src/articles/article.entity";
import { Repository } from "typeorm";
import { UsersService } from "../src/users/users.service";
import { CacheUtil } from "../src/cache/cache.util";

describe("ArticlesService (unit)", () => {
  let svc: ArticlesService;
  let repo: Repository<Article>;

  const repoMock = {
    create: jest.fn(),
    save: jest.fn(),
    findAndCount: jest.fn(),
    findOne: jest.fn(),
    delete: jest.fn(),
  };

  const usersMock = {
    findById: jest.fn(),
  };

  const cacheMock = {
    get: jest.fn(),
    set: jest.fn(),
    del: jest.fn(),
    delByPrefix: jest.fn(),
  };

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        ArticlesService,
        { provide: getRepositoryToken(Article), useValue: repoMock },
        { provide: UsersService, useValue: usersMock },
        { provide: CacheUtil, useValue: cacheMock },
      ],
    }).compile();

    svc = module.get(ArticlesService);
    repo = module.get(getRepositoryToken(Article));
    jest.clearAllMocks();
  });

  // ─────────────────────────────────────────────────────────────────────────────

  it("создание статьи сохраняет и инвалидирует кэш списков", async () => {
    // мокаем автора и сохранение статьи
    usersMock.findById.mockResolvedValue({ id: "u1", email: "a@b.c" });
    repoMock.create.mockReturnValue({ title: "t", description: "d" });
    repoMock.save.mockResolvedValue({ id: "a1" });

    const res = await svc.create({ title: "t", description: "d" }, "u1");

    expect(res).toEqual({ id: "a1" });
    // проверяем, что снесли все ключи списков по префиксу
    expect(cacheMock.delByPrefix).toHaveBeenCalledWith("articles:list:");
  });

  it("список статей берётся из кэша, если он есть", async () => {
    const cached = { items: [1, 2] as any, total: 2, page: 1, limit: 10 };
    cacheMock.get.mockResolvedValue(cached);

    const res = await svc.list({ page: 1, limit: 10 });

    expect(res).toEqual(cached);
    expect(repo.findAndCount).not.toHaveBeenCalled();
  });

  it("получение по id: при промахе кэша читаем из БД и кладём в кэш", async () => {
    cacheMock.get.mockResolvedValue(undefined);
    repoMock.findOne.mockResolvedValue({ id: "x" });

    const res = await svc.getById("x");

    expect(res).toEqual({ id: "x" });
    expect(cacheMock.set).toHaveBeenCalled(); // кэшируем результат
  });

  // ───────────────────── Доп. проверки по запросу ─────────────────────

  it("фильтрация по автору (authorEmail) формирует условие ILike", async () => {
    cacheMock.get.mockResolvedValue(undefined);
    repoMock.findAndCount.mockResolvedValue([[], 0]);

    await svc.list({ authorEmail: "alice@example.com", page: 1, limit: 10 });

    expect(repoMock.findAndCount).toHaveBeenCalledTimes(1);
    const callArg = repoMock.findAndCount.mock.calls[0][0];

    // where.author.email должен быть FindOperator ilike c "%alice@example.com%"
    expect(callArg.where).toBeDefined();
    expect(callArg.where.author).toBeDefined();

    const emailOp = (callArg.where as any).author.email;
    // Проверяем тип и значение FindOperator (в TypeORM 0.3 у оператора есть поля type/value)
    expect(emailOp).toBeDefined();
    expect(String(emailOp.type || emailOp._type)).toMatch(/ilike/i);
    expect(String(emailOp.value)).toContain("alice@example.com");
    expect(String(emailOp.value)).toContain("%"); // подстрочное сопоставление

    // Также проверим, что пагинация по умолчанию корректна
    expect(callArg.skip).toBe(0);
    expect(callArg.take).toBe(10);
  });

  it("пагинация и лимит корректно передаются в findAndCount", async () => {
    cacheMock.get.mockResolvedValue(undefined);
    repoMock.findAndCount.mockResolvedValue([[], 0]);

    await svc.list({ page: 3, limit: 15 });

    const callArg = repoMock.findAndCount.mock.calls[0][0];
    // page=3 => skip=(3-1)*15 = 30, take=15
    expect(callArg.skip).toBe(30);
    expect(callArg.take).toBe(15);
  });

  it('фильтрация по дате публикации: с "publishedFrom" и "publishedTo" использует Between', async () => {
    cacheMock.get.mockResolvedValue(undefined);
    repoMock.findAndCount.mockResolvedValue([
      [
        /* items */
      ],
      1,
    ]);

    const from = "2025-01-01T00:00:00.000Z";
    const to = "2025-12-31T23:59:59.000Z";

    await svc.list({ publishedFrom: from, publishedTo: to });

    const callArg = repoMock.findAndCount.mock.calls[0][0];
    const op = callArg.where.publishedAt;

    expect(op).toBeDefined();
    expect(String(op.type || op._type)).toMatch(/between/i);

    // value должен быть массивом из двух дат
    const val = op.value as [Date, Date];
    expect(Array.isArray(val)).toBe(true);
    expect(new Date(val[0]).toISOString()).toBe(from);
    expect(new Date(val[1]).toISOString()).toBe(to);
  });

  it('фильтрация по дате публикации: только "publishedFrom" использует MoreThanOrEqual', async () => {
    cacheMock.get.mockResolvedValue(undefined);
    repoMock.findAndCount.mockResolvedValue([[], 0]);

    const from = "2025-03-10T12:00:00.000Z";
    await svc.list({ publishedFrom: from });

    const callArg = repoMock.findAndCount.mock.calls[0][0];
    const op = callArg.where.publishedAt;

    expect(op).toBeDefined();
    expect(String(op.type || op._type)).toMatch(/moreThanOrEqual/i);
    expect(new Date(op.value).toISOString()).toBe(from);
  });

  it('фильтрация по дате публикации: только "publishedTo" использует LessThanOrEqual', async () => {
    cacheMock.get.mockResolvedValue(undefined);
    repoMock.findAndCount.mockResolvedValue([[], 0]);

    const to = "2025-06-30T23:59:59.000Z";
    await svc.list({ publishedTo: to });

    const callArg = repoMock.findAndCount.mock.calls[0][0];
    const op = callArg.where.publishedAt;

    expect(op).toBeDefined();
    expect(String(op.type || op._type)).toMatch(/lessThanOrEqual/i);
    expect(new Date(op.value).toISOString()).toBe(to);
  });
});

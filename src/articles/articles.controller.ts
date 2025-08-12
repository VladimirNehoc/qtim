import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from "@nestjs/common";
import { ArticlesService } from "./articles.service";
import { QueryArticlesDto } from "./dto/query-articles.dto";
import { CreateArticleDto } from "./dto/create-article.dto";
import { UpdateArticleDto } from "./dto/update-article.dto";
import { JwtAuthGuard } from "../auth/jwt.guard";
import { ApiBearerAuth, ApiOperation, ApiResponse } from "@nestjs/swagger";

@Controller("articles")
export class ArticlesController {
  constructor(private svc: ArticlesService) {}

  @Get()
  @ApiOperation({
    summary: "Получить список статей",
    description:
      "Поддерживает пагинацию и фильтрацию по названию, автору, дате публикации.",
  })
  @ApiResponse({ status: 200, description: "Список статей с пагинацией" })
  list(@Query() q: QueryArticlesDto) {
    return this.svc.list(q);
  }

  @Get(":id")
  @ApiOperation({ summary: "Получить статью по id" })
  @ApiResponse({ status: 200, description: "Данные статьи" })
  @ApiResponse({ status: 404, description: "Статья не найдена" })
  get(@Param("id") id: string) {
    return this.svc.getById(id);
  }

  @UseGuards(JwtAuthGuard)
  @Post()
  @ApiBearerAuth()
  @ApiOperation({ summary: "Создать статью" })
  @ApiResponse({ status: 201, description: "Статья создана" })
  @ApiResponse({ status: 400, description: "Валидационная ошибка" })
  @ApiResponse({ status: 401, description: "Не авторизован" })
  create(@Req() req: any, @Body() dto: CreateArticleDto) {
    return this.svc.create(dto, req.user.userId);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(":id")
  @ApiBearerAuth()
  @ApiOperation({ summary: "Обновить статью" })
  @ApiResponse({ status: 200, description: "Статья обновлена" })
  @ApiResponse({ status: 401, description: "Не авторизован" })
  @ApiResponse({ status: 404, description: "Статья не найдена" })
  update(
    @Req() req: any,
    @Param("id") id: string,
    @Body() dto: UpdateArticleDto
  ) {
    return this.svc.update(id, dto, req.user.userId);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(":id")
  @ApiBearerAuth()
  @ApiOperation({ summary: "Удалить статью" })
  @ApiResponse({ status: 200, description: "Статья удалена" })
  @ApiResponse({ status: 401, description: "Не авторизован" })
  @ApiResponse({ status: 404, description: "Статья не найдена" })
  remove(@Req() req: any, @Param("id") id: string) {
    return this.svc.remove(id, req.user.userId);
  }
}

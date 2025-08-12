import {
  IsDateString,
  IsInt,
  IsOptional,
  IsString,
  Min,
} from "class-validator";
import { Type } from "class-transformer";
import { ApiPropertyOptional } from "@nestjs/swagger";

export class QueryArticlesDto {
  @ApiPropertyOptional({
    example: "Hello",
    description: "Подстрочный поиск по названию",
  })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional({
    example: "user@example.com",
    description: "Подстрочный поиск по email автора",
  })
  @IsOptional()
  @IsString()
  authorEmail?: string;

  @ApiPropertyOptional({
    example: "2025-01-01T00:00:00.000Z",
    description: "Дата публикации от",
  })
  @IsOptional()
  @IsDateString()
  publishedFrom?: string;

  @ApiPropertyOptional({
    example: "2025-12-31T23:59:59.000Z",
    description: "Дата публикации до",
  })
  @IsOptional()
  @IsDateString()
  publishedTo?: string;

  @ApiPropertyOptional({
    example: 1,
    minimum: 1,
    description: "Номер страницы",
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  page? = 1;

  @ApiPropertyOptional({
    example: 10,
    minimum: 1,
    description: "Размер страницы",
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  limit? = 10;
}

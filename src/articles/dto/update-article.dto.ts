import { PartialType } from "@nestjs/mapped-types";
import { CreateArticleDto } from "./create-article.dto";
import { IsDateString, IsOptional } from "class-validator";
import { ApiPropertyOptional } from "@nestjs/swagger";

export class UpdateArticleDto extends PartialType(CreateArticleDto) {
  @ApiPropertyOptional({ example: "2025-08-12T10:00:00.000Z", nullable: true })
  @IsOptional()
  @IsDateString()
  publishedAt?: string;
}

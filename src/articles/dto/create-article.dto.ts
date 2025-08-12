import { ApiProperty } from "@nestjs/swagger";
import {
  IsDateString,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from "class-validator";

export class CreateArticleDto {
  @ApiProperty({ example: "Hello World", maxLength: 200 })
  @IsString()
  @MaxLength(200)
  @IsNotEmpty()
  title!: string;

  @ApiProperty({ example: "Some description text" })
  @IsString()
  @IsNotEmpty()
  description!: string;

  @ApiProperty({
    example: "2025-08-12T10:00:00.000Z",
    required: false,
    nullable: true,
  })
  @IsOptional()
  @IsDateString()
  publishedAt?: string;
}

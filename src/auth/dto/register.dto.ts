import { ApiProperty } from "@nestjs/swagger";
import { IsEmail, IsNotEmpty, MinLength } from "class-validator";

export class RegisterDto {
  @ApiProperty({ example: "user@example.com" })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: "Alice" })
  @IsNotEmpty()
  name!: string;

  @ApiProperty({ example: "secret123", minLength: 6 })
  @MinLength(6)
  password!: string;
}

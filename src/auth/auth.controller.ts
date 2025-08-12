import { Body, Controller, Post } from "@nestjs/common";
import { AuthService } from "./auth.service";
import { RegisterDto } from "./dto/register.dto";
import { LoginDto } from "./dto/login.dto";
import { ApiOperation, ApiResponse } from "@nestjs/swagger";

@Controller("auth")
export class AuthController {
  constructor(private auth: AuthService) {}

  @Post("register")
  @ApiOperation({ summary: "Регистрация нового пользователя" })
  @ApiResponse({
    status: 201,
    description: "Пользователь успешно зарегистрирован, возвращает JWT-токен",
  })
  @ApiResponse({
    status: 400,
    description: "Невалидные данные или email уже занят",
  })
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto.email, dto.name, dto.password);
  }

  @Post("login")
  @ApiOperation({ summary: "Аутентификация пользователя" })
  @ApiResponse({
    status: 201,
    description: "Успешный вход, возвращает JWT-токен",
  })
  @ApiResponse({ status: 401, description: "Неверный email или пароль" })
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto.email, dto.password);
  }
}

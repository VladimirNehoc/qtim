import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { UsersService } from "../users/users.service";
import * as bcrypt from "bcrypt";
import { JwtService } from "@nestjs/jwt";

@Injectable()
export class AuthService {
  constructor(private users: UsersService, private jwt: JwtService) {}

  async register(email: string, name: string, password: string) {
    const exists = await this.users.findByEmail(email);
    if (exists) throw new BadRequestException("Email already in use");

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await this.users.create({ email, name, passwordHash });
    return this.issueToken(user.id, user.email);
  }

  async login(email: string, password: string) {
    const user = await this.users.findByEmail(email);
    if (!user) throw new UnauthorizedException();

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) throw new UnauthorizedException();

    return this.issueToken(user.id, user.email);
  }

  private async issueToken(sub: string, email: string) {
    const access_token = await this.jwt.signAsync({ sub, email });
    return { access_token };
  }
}

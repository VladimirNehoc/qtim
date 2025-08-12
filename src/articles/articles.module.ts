import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Article } from "./article.entity";
import { ArticlesController } from "./articles.controller";
import { ArticlesService } from "./articles.service";
import { UsersModule } from "../users/users.module";
import { CacheUtil } from "../cache/cache.util";

@Module({
  imports: [TypeOrmModule.forFeature([Article]), UsersModule],
  controllers: [ArticlesController],
  providers: [ArticlesService, CacheUtil],
})
export class ArticlesModule {}

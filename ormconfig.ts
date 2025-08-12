import "dotenv/config";
import { DataSource } from "typeorm";
import { User } from "./src/users/users.entity";
import { Article } from "./src/articles/article.entity";
import { Init1700000000000 } from "./migrations/1700000000000-init";

export default new DataSource({
  type: "postgres",
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT ?? 5432),
  username: process.env.DB_USER,
  password: process.env.DB_PASS,
  database: process.env.DB_NAME,
  entities: [User, Article],
  migrations: [Init1700000000000],
  synchronize: false,
  logging: false,
});

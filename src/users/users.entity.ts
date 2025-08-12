import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  Unique,
} from "typeorm";
import { Article } from "../articles/article.entity";

@Entity("users")
@Unique(["email"])
export class User {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ length: 200 })
  email!: string;

  @Column({ length: 100 })
  name!: string;

  @Column({ select: false })
  passwordHash!: string;

  @CreateDateColumn({ select: false })
  createdAt!: Date;

  @OneToMany(() => Article, (a) => a.author)
  articles!: Article[];
}

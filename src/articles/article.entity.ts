import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  Index,
} from "typeorm";
import { User } from "../users/users.entity";

@Entity("articles")
export class Article {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ length: 200 })
  @Index()
  title!: string;

  @Column({ type: "text" })
  description!: string;

  @Column({ type: "timestamptz", nullable: true })
  @Index()
  publishedAt!: Date | null;

  @ManyToOne(() => User, (u) => u.articles, {
    eager: true,
    onDelete: "CASCADE",
  })
  author!: User;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}

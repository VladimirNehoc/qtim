// src/cache/cache.util.ts
import { CACHE_MANAGER } from "@nestjs/cache-manager";
import { Inject, Injectable } from "@nestjs/common";
import type { Cache } from "cache-manager";

@Injectable()
export class CacheUtil {
  constructor(@Inject(CACHE_MANAGER) private cache: Cache) {}

  async del(key: string) {
    await this.cache.del(key);
  }

  async set<T>(key: string, val: T, ttlSeconds?: number) {
    await this.cache.set(
      key,
      val,
      ttlSeconds ? ({ ttl: ttlSeconds * 1000 } as any) : undefined
    );
  }

  async get<T>(key: string): Promise<T | undefined> {
    return (await this.cache.get<T>(key)) ?? undefined;
  }

  // 👇 фикс
  private getRedisClient(): any | undefined {
    // cache-manager-redis-yet: client лежит в store.client, иногда есть store.getClient()
    const store: any = (this.cache as any).store;
    if (!store) return undefined;
    if (typeof store.getClient === "function") return store.getClient();
    return store.client;
  }

  async delByPrefix(prefix: string) {
    const client = await this.getRedisClient();
    if (!client || typeof client.scan !== "function") return;

    let cursor = "0";
    const match = `${prefix}*`;
    do {
      const res = await client.scan(cursor, "MATCH", match, "COUNT", 100);

      // Нормализуем результат в { next, keys[] }
      let next: string = "0";
      let keys: string[] = [];

      if (Array.isArray(res)) {
        // ioredis обычно: [cursor, string[]]
        if (res.length === 2 && Array.isArray(res[1])) {
          next = String(res[0]);
          keys = res[1] as string[];
        } else {
          // на всякий случай — плоский массив: ['0','k1','k2', ...]
          next = String(res[0]);
          keys = res.slice(1) as string[];
        }
      } else if (res && typeof res === "object") {
        // некоторые клиенты: { cursor, keys }
        next = String((res as any).cursor ?? "0");
        keys = ((res as any).keys ?? []) as string[];
      } else {
        // неизвестный формат — выходим
        break;
      }

      if (keys.length) {
        // важна форма вызова для разных клиентов
        await client.del(...keys);
      }

      cursor = next;
    } while (cursor !== "0");
  }
}

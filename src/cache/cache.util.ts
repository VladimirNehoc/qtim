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

  private getRedisClient(): any | undefined {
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

      let next: string = "0";
      let keys: string[] = [];

      if (Array.isArray(res)) {
        if (res.length === 2 && Array.isArray(res[1])) {
          next = String(res[0]);
          keys = res[1] as string[];
        } else {
          next = String(res[0]);
          keys = res.slice(1) as string[];
        }
      } else if (res && typeof res === "object") {
        next = String((res as any).cursor ?? "0");
        keys = ((res as any).keys ?? []) as string[];
      } else {
        break;
      }

      if (keys.length) {
        await client.del(...keys);
      }

      cursor = next;
    } while (cursor !== "0");
  }
}

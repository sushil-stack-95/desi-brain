import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import Redis from 'ioredis';

/**
 * Provides room/queue persistence in Redis when available,
 * falling back cleanly to in-memory storage during offline local dev.
 */
@Injectable()
export class StateStoreService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(StateStoreService.name);
  private redis: Redis | null = null;
  private readonly memory = new Map<string, string>();
  private useRedis = false;

  async onModuleInit(): Promise<void> {
    const redisUrl = process.env.REDIS_URL;
    if (!redisUrl) {
      this.logger.log('REDIS_URL not set — running with in-memory room store.');
      return;
    }

    try {
      const client = new Redis(redisUrl, {
        lazyConnect: true,
        maxRetriesPerRequest: 1,
        connectTimeout: 2000,
      });
      await client.connect();
      this.redis = client;
      this.useRedis = true;
      this.logger.log('Connected to Redis state store.');
    } catch (err) {
      this.logger.warn(`Redis unavailable (${(err as Error).message}) — falling back to in-memory store.`);
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (this.redis) {
      await this.redis.quit();
    }
  }

  async setJson(key: string, value: unknown, ttlSec = 7200): Promise<void> {
    const payload = JSON.stringify(value);
    if (this.useRedis && this.redis) {
      await this.redis.set(key, payload, 'EX', ttlSec);
    } else {
      this.memory.set(key, payload);
    }
  }

  async getJson<T>(key: string): Promise<T | null> {
    const raw = this.useRedis && this.redis ? await this.redis.get(key) : this.memory.get(key) ?? null;
    if (!raw) return null;
    return JSON.parse(raw) as T;
  }

  async delete(key: string): Promise<void> {
    if (this.useRedis && this.redis) {
      await this.redis.del(key);
    } else {
      this.memory.delete(key);
    }
  }
}

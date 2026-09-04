import Redis from 'ioredis';

const globalForRedis = global as unknown as { redis: Redis | null };

export const getRedisClient = (): Redis | null => {
  if (globalForRedis.redis) {
    return globalForRedis.redis;
  }

  const redisUrl = process.env.REDIS_URL;
  if (!redisUrl) {
    console.warn('[Redis] REDIS_URL not configured, running without redis cache.');
    return null;
  }

  try {
    const client = new Redis(redisUrl, {
      maxRetriesPerRequest: 2,
      retryStrategy(times) {
        if (times > 3) {
          return null; // Stop retrying after 3 attempts to prevent blocking
        }
        return Math.min(times * 100, 2000);
      },
      connectTimeout: 5000,
      lazyConnect: true,
    });

    client.on('error', (err) => {
      console.warn('[Redis] Connection warning:', err.message);
    });

    if (process.env.NODE_ENV !== 'production') {
      globalForRedis.redis = client;
    }

    return client;
  } catch (error) {
    console.warn('[Redis] Initialization skipped:', error);
    return null;
  }
};

export const redis = getRedisClient();

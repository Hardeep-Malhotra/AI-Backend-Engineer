const { createClient } = require("redis");

const redis = createClient({
  url: process.env.REDIS_URL || "redis://localhost:6379",
});

redis.on("error", (err) => {
  console.error("Redis Error:", err);
});

const WINDOW_MS = 10_000; // 10 seconds
const LIMIT = 5;

async function isAllowed(userId) {
  const now = Date.now();
  const windowStart = now - WINDOW_MS;

  const key = `sliding-limit:${userId}`;

  // 1. Window se purani requests remove karo
  await redis.zRemRangeByScore(key, 0, windowStart);

  // 2. Current window mein requests count karo
  const requestCount = await redis.zCard(key);

  // 3. Limit reach ho gayi to reject karo
  if (requestCount >= LIMIT) {
    return {
      allowed: false,
      remaining: 0,
    };
  }

  // 4. Current request record karo
  await redis.zAdd(key, [
    {
      score: now,
      value: `${now}-${Math.random()}`,
    },
  ]);

  // 5. Key ko expire hone do agar traffic ruk jaaye
  await redis.pExpire(key, WINDOW_MS);

  return {
    allowed: true,
    remaining: LIMIT - requestCount - 1,
  };
}

async function main() {
  await redis.connect();

  try {
    for (let i = 1; i <= 7; i++) {
      const result = await isAllowed("user-123");

      console.log(
        `Request ${i}:`,
        result.allowed ? "ALLOWED" : "BLOCKED",
        "| Remaining:",
        result.remaining
      );
    }
  } finally {
    await redis.quit();
  }
}

main().catch(console.error);
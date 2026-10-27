require("dotenv").config();

const { createClient } = require("redis");

const redis = createClient({
  url: process.env.REDIS_URL || "redis://localhost:6379",
});

redis.on("error", (err) => {
  console.error("Redis Error:", err);
});

// Lua script: refill + check + consume atomically
const tokenBucketScript = `
  local key = KEYS[1]

  local capacity = tonumber(ARGV[1])
  local refillRate = tonumber(ARGV[2])
  local now = tonumber(ARGV[3])

  local data = redis.call(
    "HMGET", key, "tokens", "last_refill"
  )

  local tokens = tonumber(data[1])
  local lastRefill = tonumber(data[2])

  if tokens == nil then
    tokens = capacity
    lastRefill = now
  end

  local elapsed = math.max(0, now - lastRefill) / 1000

  tokens = math.min(
    capacity,
    tokens + elapsed * refillRate
  )

  local allowed = 0

  if tokens >= 1 then
    tokens = tokens - 1
    allowed = 1
  end

  redis.call(
    "HSET", key,
    "tokens", tokens,
    "last_refill", now
  )

  redis.call("PEXPIRE", key, math.ceil(capacity / refillRate * 2000))

  return { allowed, tokens }
`;

const CAPACITY = 5;
const REFILL_RATE = 1; // 1 token per second

async function checkTokenBucket(identity) {
  const key = `token-bucket:${identity}`;
  const now = Date.now();

  const result = await redis.eval(tokenBucketScript, {
    keys: [key],
    arguments: [
      String(CAPACITY),
      String(REFILL_RATE),
      String(now),
    ],
  });

  return {
    allowed: Number(result[0]) === 1,
    remaining: Math.floor(Number(result[1])),
  };
}

async function main() {
  await redis.connect();

  // Demo ke har run ke liye fresh bucket
  const demoIdentity = `demo-${Date.now()}`;

  try {
    for (let i = 1; i <= 7; i++) {
      const result = await checkTokenBucket(demoIdentity);

      console.log(
        `Request ${i}:`,
        result.allowed ? "ALLOWED" : "BLOCKED",
        "| Tokens remaining:",
        result.remaining
      );
    }
  } finally {
    await redis.quit();
  }
}

main().catch(console.error);
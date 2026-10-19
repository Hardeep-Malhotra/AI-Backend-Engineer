require("dotenv").config();

const express = require("express");
const { createClient } = require("redis");
const { rateLimit } = require("express-rate-limit");
const { RedisStore } = require("rate-limit-redis");

const app = express();

app.use(express.json());

const redis = createClient({
  url: process.env.REDIS_URL,
});

redis.on("error", (err) => {
  console.error("Redis Error:", err);
});

// Test route par limiter baad mein attach karenge
async function startServer() {
  try {
    // 1. Pehle Redis connect hoga
    await redis.connect();
    console.log("Redis connected successfully");

    // 2. Connection ke baad rate limiter initialize hoga
const limiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,

  store: new RedisStore({
    sendCommand: (...args) => redis.sendCommand(args),
    prefix: "rate-limit:",
  }),

  message: {
    message: "Too many requests. Please try again later.",
  },
});

    // 3. Route par limiter apply hoga
    app.get("/api/test", limiter, (req, res) => {
  res.json({
    message: "Request successful",
  });
});

    // 4. Sab ready hone ke baad server start hoga
    app.listen(process.env.PORT || 5000, () => {
      console.log(
        `Server running on port ${process.env.PORT || 5000}`
      );
    });
  } catch (error) {
    console.error("Startup failed:", error);
    process.exit(1);
  }
}

startServer();
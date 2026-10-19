require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const { createClient } = require("redis");
const Product = require("./models/Product");

const app = express();

app.use(express.json());

const redis = createClient({
  url: process.env.REDIS_URL,
});

redis.on("error", (err) => {
  console.error("Redis Error:", err);
});


// CREATE product
// CREATE product
app.post("/api/products", async (req, res) => {
  try {
    const { name, price, category } = req.body;

    const product = await Product.create({
      name,
      price,
      category,
    });

    return res.status(201).json({
      message: "Product created successfully",
      data: product,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Failed to create product",
    });
  }
});
// GET product: Redis -> MongoDB fallback
app.get("/api/products/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid product ID",
      });
    }

    const cacheKey = `product:${id}`;

    // 1. Redis mein check karo
    const cachedProduct = await redis.get(cacheKey);

    if (cachedProduct) {
      console.log("CACHE HIT");

      return res.json({
        source: "redis",
        data: JSON.parse(cachedProduct),
      });
    }

    console.log("CACHE MISS");

    // 2. Redis mein nahi mila, MongoDB se fetch karo
    const product = await Product.findById(id).lean();

    if (!product) {
      return res.status(404).json({
        message: "Product not found",
      });
    }

    // 3. Product ko Redis mein 60 seconds ke liye save karo
    await redis.set(cacheKey, JSON.stringify(product), {
      EX: 60,
    });

    // 4. Client ko response do
    return res.json({
      source: "mongodb",
      data: product,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
});

// UPDATE product + cache invalidation
app.put("/api/products/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid product ID",
      });
    }

    const allowedFields = ["name", "price", "category"];
    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    const product = await Product.findByIdAndUpdate(
      id,
      { $set: updates },
      {
        new: true,
        runValidators: true,
      }
    ).lean();

    if (!product) {
      return res.status(404).json({
        message: "Product not found",
      });
    }

    // MongoDB update ke baad purana cached product delete karo
    await redis.del(`product:${id}`);

    return res.json({
      message: "Product updated successfully",
      cache: "invalidated",
      data: product,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
});

async function startServer() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB connected");

    await redis.connect();
    console.log("Redis connected");

    app.listen(process.env.PORT || 5000, () => {
      console.log(`Server running on port ${process.env.PORT || 5000}`);
    });
  } catch (error) {
    console.error("Startup failed:", error);
    process.exit(1);
  }
}

startServer();
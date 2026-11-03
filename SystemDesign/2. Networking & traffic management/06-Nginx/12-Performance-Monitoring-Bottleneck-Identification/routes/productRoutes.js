
const express = require("express");
const { performance } = require("node:perf_hooks");
const Product = require("../models/Product");

const router = express.Router();

router.get("/", async (req, res, next) => {
  const start = performance.now();

  try {
    const products = await Product.find({})
      .lean()
      .exec();

    const queryDuration = performance.now() - start;

    console.log("[MONGODB QUERY]", {
      operation: "Product.find",
      durationMs: Number(queryDuration.toFixed(2)),
      resultCount: products.length,
    });

    if (queryDuration > 200) {
      console.warn("[SLOW DB QUERY]", {
        operation: "Product.find",
        durationMs: Number(queryDuration.toFixed(2)),
      });
    }

    res.json({
      success: true,
      count: products.length,
      data: products,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;


require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const performanceMonitor = require("./middleware/performanceMonitor");
const productRoutes = require("./routes/productRoutes");

const app = express();

app.use(express.json());
app.use(performanceMonitor);

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

// Testing ke liye intentionally slow endpoint
app.get("/api/slow", async (req, res) => {
  await new Promise((resolve) => setTimeout(resolve, 800));
  res.json({ message: "Slow endpoint completed" });
});

app.use("/api/products", productRoutes);

// Central error handler
app.use((err, req, res, next) => {
  console.error("[ERROR]", err.message);

  if (res.headersSent) {
    return next(err);
  }

  res.status(500).json({
    success: false,
    message: "Internal server error",
  });
});

async function startServer() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("MongoDB connected");

    const port = process.env.PORT || 5000;

    app.listen(port, () => {
      console.log(`Server running on port ${port}`);
    });
  } catch (error) {
    console.error("Startup failed:", error.message);
    process.exit(1);
  }
}

startServer();

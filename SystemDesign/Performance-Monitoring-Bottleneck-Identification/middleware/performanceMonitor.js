
const { performance } = require("node:perf_hooks");

function performanceMonitor(req, res, next) {
  const start = performance.now();

  res.on("finish", () => {
    const duration = performance.now() - start;
    const status = res.statusCode;

    const log = {
      method: req.method,
      route: req.route?.path || req.path,
      status,
      durationMs: Number(duration.toFixed(2)),
    };

    if (duration > 500) {
      console.warn("[SLOW REQUEST]", log);
    } else {
      console.log("[REQUEST]", log);
    }

    if (status >= 500) {
      console.error("[SERVER ERROR]", log);
    }
  });

  next();
}

module.exports = performanceMonitor;

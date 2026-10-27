
const { Queue, Worker } = require("bullmq");

const connection = {
  host: "127.0.0.1",
  port: 6379,
};

async function main() {
  const queue = new Queue("stalled-demo-queue", { connection });

  // Purani demo jobs hata kar clean test karein
  await queue.drain(true);

  await queue.add("ai-notes", {
    video: "Node.js Streams",
  });

  await queue.close();

  const worker = new Worker(
    "stalled-demo-queue",
    async (job) => {
      console.log("Processing job:", job.id);

      // Demo ke liye Worker ko crash karna
      process.exit(1);
    },
    {
      connection,
      lockDuration: 5000,
      stalledInterval: 5000,
      maxStalledCount: 1,
    }
  );

  worker.on("error", (err) => {
    console.error("Worker error:", err.message);
  });
}

main().catch(console.error);

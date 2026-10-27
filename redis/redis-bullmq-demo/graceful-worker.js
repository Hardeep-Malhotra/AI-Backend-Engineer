
const { Worker } = require("bullmq");

const connection = {
  host: "127.0.0.1",
  port: 6379,
};

const worker = new Worker(
  "graceful-demo-queue",
  async (job) => {
    console.log("Job started:", job.id);

    await new Promise((resolve) => setTimeout(resolve, 5000));

    console.log("Job finished:", job.id);
  },
  { connection }
);

worker.on("ready", () => {
  console.log("Worker ready");
});

async function shutdown() {
  console.log("Shutdown requested...");

  try {
    await worker.close();
    console.log("Worker closed safely");
  } catch (error) {
    console.error("Shutdown error:", error);
  }
}

process.on("SIGINT", shutdown);

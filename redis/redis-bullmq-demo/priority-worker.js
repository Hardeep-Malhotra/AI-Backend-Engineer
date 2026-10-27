
const { Worker } = require("bullmq");

const connection = {
  host: "127.0.0.1",
  port: 6379,
};

const worker = new Worker(
  "priority-email-queue",
  async (job) => {
    console.log(
      `Processing: ${job.data.type} | Priority: ${job.opts.priority ?? 0} | Email: ${job.data.email}`
    );

    // Simulate email processing
    await new Promise((resolve) => setTimeout(resolve, 1000));

    console.log(`Completed: ${job.data.type}`);
  },
  { connection }
);

worker.on("failed", (job, error) => {
  console.error(`Job ${job?.id} failed:`, error.message);
});

console.log("Priority worker is running...");

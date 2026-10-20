
const { Worker } = require("bullmq");

const connection = {
  host: "127.0.0.1",
  port: 6379,
};

const worker = new Worker(
  "email-queue",
  async (job) => {
    console.log("Processing job:", job.id);
    console.log("Sending email to:", job.data.email);
    console.log("Name:", job.data.name);

    // Email sending ka demo
    await new Promise((resolve) => setTimeout(resolve, 1000));

    console.log("Email processed successfully!");
    return { success: true };
  },
  {
    connection,
    concurrency: 2,
  }
);

worker.on("completed", (job) => {
  console.log("Job completed:", job.id);
});

worker.on("failed", (job, err) => {
  console.log("Job failed:", job?.id, err.message);
});

console.log("Worker is waiting for jobs...");

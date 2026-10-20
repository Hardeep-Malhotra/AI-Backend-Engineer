const { Worker  , Queue} = require("bullmq");

const connection = {
  host: "127.0.0.1",
  port: 6379,
};
// Separate Dead Letter Queue
const dlq = new Queue("email-dlq", {
  connection,
});


const worker = new Worker(
  "email-queue",
  async (job) => {
    console.log("Processing job:", job.id);

    // Permanent failure simulate kar rahe hain
    throw new Error("Email server permanently unavailable");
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
  console.log(`Attempt failed for job ${job?.id}:`, err.message);
});


console.log("Worker is waiting for jobs...");

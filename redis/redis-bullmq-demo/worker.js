
// const { Worker } = require("bullmq");

// const connection = {
//   host: "127.0.0.1",
//   port: 6379,
// };

// const worker = new Worker(
//   "delayed-email-queue",
//   async (job) => {
//     console.log("Processing job:", job.id);
//     console.log("Email:", job.data.email);
//     console.log("Name:", job.data.name);

//     // Simulate email processing
//     await new Promise((resolve) => setTimeout(resolve, 1000));

//     console.log("Email processed successfully!");

//     return { success: true };
//   },
//   {
//     connection,
//     concurrency: 2,
//   }
// );

// worker.on("completed", (job, result) => {
//   console.log("Job completed:", job.id, result);
// });

// worker.on("failed", (job, err) => {
//   console.error(`Job failed: ${job?.id}`, err.message);
// });

// worker.on("error", (err) => {
//   console.error("Worker error:", err.message);
// });

// console.log("Worker is waiting for jobs...");


const { Worker } = require("bullmq");

const connection = {
  host: "127.0.0.1",
  port: 6379,
};

const worker = new Worker(
  "scheduled-email-queue",
  async (job) => {
    console.log("Processing job:", job.id);
    console.log("Job name:", job.name);
    console.log("Email:", job.data.email);
    console.log("Time:", new Date().toLocaleTimeString());

    return { success: true };
  },
  {
    connection,
    concurrency: 2,
  }
);

worker.on("completed", (job, result) => {
  console.log("Job completed:", job.id, result);
});

worker.on("failed", (job, error) => {
  console.error("Job failed:", job?.id, error.message);
});

worker.on("error", (error) => {
  console.error("Worker error:", error.message);
});

console.log("Scheduled worker is running...");

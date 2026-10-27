
const { Queue } = require("bullmq");

const connection = {
  host: "127.0.0.1",
  port: 6379,
};

const dlq = new Queue("email-dlq", { connection });
const emailQueue = new Queue("email-queue", { connection });

async function retryFailedJobs() {
  try {
    const jobs = await dlq.getJobs(["waiting"]);

    console.log("Jobs found in DLQ:", jobs.length);

    for (const job of jobs) {
      const failedData = job.data;

      const retryJob = await emailQueue.add(
        "send-email",
        failedData.data,
        {
          attempts: 3,
          backoff: {
            type: "fixed",
            delay: 5000,
          },
        }
      );

      console.log("Job added back to email-queue:", retryJob.id);
      console.log("Email:", failedData.data.email);

      // Remove the DLQ copy only after the new job is added.
      await job.remove();

      console.log("DLQ copy removed:", job.id);
    }
  } catch (error) {
    console.error("Recovery failed:", error);
  } finally {
    await dlq.close();
    await emailQueue.close();
  }
}

retryFailedJobs();

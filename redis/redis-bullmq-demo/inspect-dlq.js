
const { Queue } = require("bullmq");

const connection = {
  host: "127.0.0.1",
  port: 6379,
};

async function inspectDLQ() {
  const dlq = new Queue("email-dlq", { connection });

  try {
    const jobs = await dlq.getJobs([
      "waiting",
      "active",
      "completed",
      "failed",
      "delayed",
    ]);

    console.log("DLQ jobs:", jobs.length);

    for (const job of jobs) {
      console.log({
        id: job.id,
        originalJobId: job.data.originalJobId,
        email: job.data.data.email,
        reason: job.data.failedReason,
        attemptsMade: job.data.attemptsMade,
      });
    }
  } finally {
    await dlq.close();
  }
}

inspectDLQ().catch(console.error);

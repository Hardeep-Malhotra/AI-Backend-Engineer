
const { Queue } = require("bullmq");

const connection = {
  host: "127.0.0.1",
  port: 6379,
};

const emailQueue = new Queue("duplicate-demo-queue", {
  connection,
});

async function addDuplicateJobs() {
  try {
    const job1 = await emailQueue.add(
      "send-email",
      { email: "user@example.com" },
      { jobId: "email-job-101" }
    );

    const job2 = await emailQueue.add(
      "send-email",
      { email: "user@example.com" },
      { jobId: "email-job-101" }
    );

    console.log("First job ID:", job1.id);
    console.log("Second job ID:", job2.id);
  } catch (error) {
    console.error("Error:", error);
  } finally {
    await emailQueue.close();
  }
}

addDuplicateJobs().catch(console.error);

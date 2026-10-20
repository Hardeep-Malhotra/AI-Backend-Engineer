const { Queue } = require("bullmq");

const connection = {
  host: "127.0.0.1",
  port: 6379,
};

const emailQueue = new Queue("email-queue", { connection });

async function addJobs() {
  for (let i = 1; i <= 3; i++) {
    const job = await emailQueue.add("send-email", {
      email: `user${i}@example.com`,
      name: `User ${i}`,
    });

    console.log("Job added:", job.id);
  }

  await emailQueue.close();
}

addJobs().catch(console.error);
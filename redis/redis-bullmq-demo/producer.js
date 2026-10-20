const { Queue } = require("bullmq");

const connection = {
  host: "127.0.0.1",
  port: 6379,
};

const emailQueue = new Queue("email-queue", {
  connection,
});

async function addJobs() {
  const job = await emailQueue.add(
    "send-email",
    {
      email: "retry@example.com",
      name: "Retry User",
    },
    {
      attempts: 3,
      backoff: {
        type: "exponential",
        delay: 1000,
      },
    },
  );

  console.log("Retry demo job added:", job.id);

  await emailQueue.close();
}

addJobs().catch(console.error);

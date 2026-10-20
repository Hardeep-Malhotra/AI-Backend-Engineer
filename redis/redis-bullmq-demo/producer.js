
const { Queue } = require("bullmq");

const connection = {
  host: "127.0.0.1",
  port: 6379,
};

const emailQueue = new Queue("scheduled-email-queue", {
  connection,
});

async function createScheduler() {
  try {
    const job = await emailQueue.upsertJobScheduler(
      "email-every-10-seconds",
      {
        every: 10000,
      },
      {
        name: "send-scheduled-email",
        data: {
          email: "scheduled@example.com",
          name: "Scheduled User",
        },
      }
    );

    console.log("Scheduler created/updated!");
    console.log("First scheduled job ID:", job?.id);
  } catch (error) {
    console.error("Scheduler error:", error);
  } finally {
    await emailQueue.close();
  }
}

createScheduler();

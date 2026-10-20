
const { Queue } = require("bullmq");

const connection = {
  host: "127.0.0.1",
  port: 6379,
};

async function removeScheduler() {
  const queue = new Queue("scheduled-email-queue", {
    connection,
  });

  try {
    const removed = await queue.removeJobScheduler(
      "email-every-10-seconds"
    );

    console.log("Scheduler removed:", removed);
  } catch (error) {
    console.error("Error removing scheduler:", error);
  } finally {
    await queue.close();
  }
}

removeScheduler().catch(console.error);

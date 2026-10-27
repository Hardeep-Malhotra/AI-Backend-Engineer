
const { Queue } = require("bullmq");

const connection = {
  host: "127.0.0.1",
  port: 6379,
};

const emailQueue = new Queue("priority-email-queue", {
  connection,
});

async function addEmailJobs() {
  try {
    // Normal priority
    await emailQueue.add(
      "send-email",
      { email: "normal@example.com", type: "Normal" },
      { priority: 5 }
    );

    // High priority
    await emailQueue.add(
      "send-email",
      { email: "urgent@example.com", type: "Urgent" },
      { priority: 1 }
    );

    // Low priority
    await emailQueue.add(
      "send-email",
      { email: "low@example.com", type: "Low" },
      { priority: 10 }
    );

    console.log("All priority jobs added!");
  } catch (error) {
    console.error("Producer error:", error);
  } finally {
    await emailQueue.close();
  }
}

addEmailJobs();

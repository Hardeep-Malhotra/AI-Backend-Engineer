
const { Queue } = require("bullmq");

const connection = {
  host: "127.0.0.1",
  port: 6379,
};

async function inspectJobs() {
  const queue = new Queue("scheduled-email-queue", {
    connection,
  });

  try {
    const counts = await queue.getJobCounts(
      "waiting",
      "active",
      "delayed",
      "completed",
      "failed"
    );

    console.log("Job counts:", counts);

    const jobs = await queue.getJobs(
      ["waiting", "active", "delayed", "completed", "failed"],
      0,
      19,
      true
    );

    for (const job of jobs) {
      const state = await job.getState();

      console.log({
        id: job.id,
        name: job.name,
        email: job.data.email,
        state,
      });
    }
  } catch (error) {
    console.error("Inspection error:", error);
  } finally {
    await queue.close();
  }
}

inspectJobs().catch(console.error);

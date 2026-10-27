
const { Queue } = require("bullmq");

const connection = {
  host: "127.0.0.1",
  port: 6379,
};

async function inspectDuplicates() {
  const queue = new Queue("duplicate-demo-queue", {
    connection,
  });

  try {
    const job = await queue.getJob("email-job-101");

    const counts = await queue.getJobCounts(
      "waiting",
      "active",
      "completed",
      "failed"
    );

    console.log("Job exists:", Boolean(job));
    console.log("Job counts:", counts);

    if (job) {
      console.log("Job ID:", job.id);
      console.log("Email:", job.data.email);
    }
  } finally {
    await queue.close();
  }
}

inspectDuplicates().catch(console.error);

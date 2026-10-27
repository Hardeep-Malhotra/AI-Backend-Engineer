
const { Queue } = require("bullmq");

const queue = new Queue("graceful-demo-queue", {
  connection: { host: "127.0.0.1", port: 6379 },
});

async function main() {
  try {
    await queue.add("demo-job", { message: "Hello BullMQ" });
    console.log("Job added");
  } finally {
    await queue.close();
  }
}

main().catch(console.error);

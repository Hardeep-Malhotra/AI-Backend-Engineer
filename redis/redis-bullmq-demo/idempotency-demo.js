
const { Queue, Worker, QueueEvents } = require("bullmq");

const connection = {
  host: "127.0.0.1",
  port: 6379,
};

const paymentQueue = new Queue("payment-demo-queue", { connection });
const queueEvents = new QueueEvents("payment-demo-queue", { connection });

const processedPayments = new Set();

async function main() {
  const worker = new Worker(
    "payment-demo-queue",
    async (job) => {
      const { paymentId, amount } = job.data;

      if (processedPayments.has(paymentId)) {
        console.log("Duplicate payment skipped:", paymentId);
        return { status: "already-processed", paymentId };
      }

      processedPayments.add(paymentId);

      console.log("Payment processed:", paymentId);
      console.log("Amount:", amount);

      return { status: "success", paymentId, amount };
    },
    { connection }
  );

  worker.on("failed", (job, err) => {
    console.error("Job failed:", job?.id, err.message);
  });

  try {
    await queueEvents.waitUntilReady();

    const job1 = await paymentQueue.add(
      "process-payment",
      { paymentId: "payment-101", amount: 500 },
      { jobId: "payment-request-1" }
    );

    const job2 = await paymentQueue.add(
      "process-payment",
      { paymentId: "payment-101", amount: 500 },
      { jobId: "payment-request-2" }
    );

    console.log("First job added:", job1.id);
    console.log("Second job added:", job2.id);

    const results = await Promise.all([
      job1.waitUntilFinished(queueEvents),
      job2.waitUntilFinished(queueEvents),
    ]);

    console.log("Results:", results);
  } finally {
    await worker.close();
    await queueEvents.close();
    await paymentQueue.close();
  }
}

main().catch(console.error);

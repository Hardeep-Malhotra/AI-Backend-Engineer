
const { createClient } = require("redis");
const client = require("./client");

const publisher = createClient({
  url: "redis://127.0.0.1:6379",
});

const BLOCK_STREAM = "phase1:pending:block";
const STREAM = "phase1:pending:workers";
const GROUP = "phase1:pending:group";

const sleep = (ms) =>
  new Promise((resolve) => setTimeout(resolve, ms));

async function main() {
  try {
    if (!client.isOpen) await client.connect();
    if (!publisher.isOpen) await publisher.connect();

    // 1. XREAD BLOCK
    console.log("\n===== 1. XREAD BLOCK =====");

    await client.del(BLOCK_STREAM);

    const lastId = await client.xAdd(BLOCK_STREAM, "*", {
      event: "initial",
    });

    const publishPromise = (async () => {
      await sleep(1000);

      await publisher.xAdd(BLOCK_STREAM, "*", {
        event: "new_event",
        message: "New event arrived!",
      });

      console.log("Publisher added a new event.");
    })();

    const blockedMessages = await client.xRead(
      [{ key: BLOCK_STREAM, id: lastId }],
      { BLOCK: 5000, COUNT: 5 }
    );

    await publishPromise;
    console.log("Blocking read result:", blockedMessages);

    // 2. MULTIPLE CONSUMERS
    console.log("\n===== 2. MULTIPLE CONSUMERS =====");

    await client.del(STREAM);

    // FIX: MKSTREAM creates the stream if it doesn't exist.
    await client.xGroupCreate(
      STREAM,
      GROUP,
      "0",
      { MKSTREAM: true }
    );

    console.log("Consumer group created:", GROUP);

    for (const filename of [
      "resume.pdf",
      "invoice.pdf",
      "report.pdf",
      "notes.pdf",
    ]) {
      await client.xAdd(STREAM, "*", {
        filename,
        status: "pending",
      });
    }

    // Worker 1 reads two new messages.
    const worker1 = await client.xReadGroup(
      GROUP,
      "worker-1",
      [{ key: STREAM, id: ">" }],
      { COUNT: 2 }
    );

    const worker1Messages = worker1?.[0]?.messages ?? [];

    console.log(
      "Worker 1:",
      worker1Messages.map((m) => m.message.filename)
    );

    // Worker 2 reads the remaining new messages.
    const worker2 = await client.xReadGroup(
      GROUP,
      "worker-2",
      [{ key: STREAM, id: ">" }],
      { COUNT: 2 }
    );

    const worker2Messages = worker2?.[0]?.messages ?? [];

    console.log(
      "Worker 2:",
      worker2Messages.map((m) => m.message.filename)
    );

    // 3. XACK
    console.log("\n===== 3. XACK =====");

    for (const message of [
      ...worker1Messages,
      ...worker2Messages,
    ]) {
      const acknowledged = await client.xAck(
        STREAM,
        GROUP,
        message.id
      );

      console.log(
        "Acknowledged:",
        message.message.filename,
        "| Result:",
        acknowledged
      );
    }

    console.log(
      "Pending after acknowledgements:",
      await client.xPending(STREAM, GROUP)
    );

    // 4. XTRIM
    console.log("\n===== 4. XTRIM =====");

    console.log("Length before trim:", await client.xLen(STREAM));

    const removed = await client.xTrim(
      STREAM,
      "MAXLEN",
      2
    );

    console.log("Entries trimmed:", removed);
    console.log("Length after trim:", await client.xLen(STREAM));

    console.log(
      "Remaining entries:",
      await client.xRange(STREAM, "-", "+")
    );

    console.log("\n===== PHASE 1 PENDING PRACTICAL COMPLETE =====");
  } catch (error) {
    console.error("Phase 1 error:", error);
  } finally {
    if (publisher.isOpen) await publisher.quit();
    if (client.isOpen) await client.quit();
  }
}

main();

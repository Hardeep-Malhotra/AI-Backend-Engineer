const client = require("./client");

async function main() {
  const stream = "documents:events";
  const group = "document-workers";

  try {
    if (!client.isOpen) {
      await client.connect();
    }

    // Clean demo stream
    await client.del(stream);

    // 1. Add messages
    for (const filename of ["resume.pdf", "invoice.pdf"]) {
      await client.xAdd(stream, "*", {
        filename,
        status: "pending",
      });
    }

    // 2. Create consumer group from the beginning
    await client.xGroupCreate(stream, group, "0");

    // 3. worker-1 reads messages but crashes before acknowledging
    const result = await client.xReadGroup(
      group,
      "worker-1",
      [{ key: stream, id: ">" }],
      { COUNT: 10 },
    );

    console.log("worker-1 received:", result[0].messages);

    // Intentionally do NOT call XACK here.
    // This simulates messages left pending.

    // 4. Inspect pending messages
    const pending = await client.xPending(stream, group);
    console.log("Pending summary:", pending);

    const pendingDetails = await client.xPendingRange(
      stream,
      group,
      "-",
      "+",
      10,
    );

    console.log("Pending details:", pendingDetails);

    // 5. worker-2 claims pending messages.
    // Min idle time 0 is for this quick demo only.
    const claimed = await client.xAutoClaim(
      stream,
      group,
      "worker-2",
      0,
      "0-0",
      { COUNT: 10 },
    );

    console.log("Claimed by worker-2:", claimed.messages);

    // 6. Simulate successful processing and acknowledge
    for (const message of claimed.messages) {
      console.log("Processing:", message.message.filename);

      await client.xAck(stream, group, message.id);
      console.log("Acknowledged:", message.id);
    }

    // 7. Check pending messages again
    console.log(
      "Pending after acknowledgement:",
      await client.xPending(stream, group),
    );
  } catch (error) {
    console.error("Application error:", error);
  } finally {
    if (client.isOpen) {
      await client.quit();
    }
  }
}

main();

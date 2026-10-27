const client = require("./client");

async function main() {
  try {
    await client.connect();

    console.log("Redis connected!");

    const stream = "documents:events";
    const group = "document-workers";
    const consumer = "worker-1";

    // Fresh demo data for each run
    await client.del(stream);

    // 1. Add document events
    await client.xAdd(stream, "*", {
      filename: "resume.pdf",
      status: "pending",
    });

    await client.xAdd(stream, "*", {
      filename: "invoice.pdf",
      status: "pending",
    });

    await client.xAdd(stream, "*", {
      filename: "report.pdf",
      status: "pending",
    });

    console.log("Document events added!");

    // 2. Create consumer group.
    // "0" means the group can read existing entries too.
    await client.xGroupCreate(stream, group, "0");

    console.log("Consumer group created!");

    // 3. Read messages as worker-1
    const result = await client.xReadGroup(
      group,
      consumer,
      [{ key: stream, id: ">" }],
      { COUNT: 10 }
    );

    if (!result) {
      console.log("No new messages available.");
      return;
    }

    // 4. Process messages and acknowledge them
    for (const entry of result) {
      for (const message of entry.messages) {
        console.log("\nProcessing:", message.message.filename);

        // Demo processing
        console.log("Status: processed");

        // Acknowledge only after processing
        await client.xAck(stream, group, message.id);

        console.log("Message acknowledged:", message.id);
      }
    }
  } catch (error) {
    console.error("Application Error:", error);
  } finally {
    if (client.isOpen) {
      await client.quit();
    }
  }
}

main();
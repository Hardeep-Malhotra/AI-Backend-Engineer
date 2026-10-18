
const client = require("./client");

async function main() {
  try {
    await client.connect();

    console.log("Redis connected successfully!");

    const stream = "documents:events";

    // Clean previous demo data
    await client.del(stream);

    // 1. XADD - Add events to the stream
    const id1 = await client.xAdd(stream, "*", {
      event: "document_uploaded",
      filename: "resume.pdf",
      status: "pending",
    });

    const id2 = await client.xAdd(stream, "*", {
      event: "document_uploaded",
      filename: "invoice.pdf",
      status: "pending",
    });

    console.log("Event 1 ID:", id1);
    console.log("Event 2 ID:", id2);

    // 2. XLEN - Count stream entries
    const length = await client.xLen(stream);
    console.log("Total events:", length);

    // 3. XRANGE - Read all events
    const events = await client.xRange(stream, "-", "+");
    console.log("All events:", events);

    // 4. XREVRANGE - Read newest events first
    const newest = await client.xRevRange(stream, "+", "-", {
      COUNT: 1,
    });

    console.log("Latest event:", newest);

    // 5. XREAD - Read events starting after the last ID
    const newEvents = await client.xRead(
      [{ key: stream, id: "0-0" }],
      { COUNT: 10 }
    );

    console.log("Events from XREAD:", newEvents);
  } catch (error) {
    console.error("Application Error:", error);
  } finally {
    if (client.isOpen) {
      await client.quit();
    }
  }
}

main();

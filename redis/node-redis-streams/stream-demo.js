
const Redis = require("ioredis");

const redis = new Redis({
  host: "127.0.0.1",
  port: 6379,
});

const STREAM = "lecture-events-demo";

async function main() {
  try {
    console.log("\n--- 1. PRODUCER: Adding events ---");

    // Event 1
    const id1 = await redis.xadd(
      STREAM,
      "*",
      "event", "notes_requested",
      "videoId", "video-101",
      "studentId", "student-201"
    );

    // Event 2
    const id2 = await redis.xadd(
      STREAM,
      "*",
      "event", "notes_requested",
      "videoId", "video-102",
      "studentId", "student-202"
    );

    // Event 3
    const id3 = await redis.xadd(
      STREAM,
      "*",
      "event", "notes_completed",
      "videoId", "video-101",
      "studentId", "student-201"
    );

    console.log("Added event IDs:", id1, id2, id3);

    console.log("\n--- 2. XRANGE: Reading stored events ---");

    const allMessages = await redis.xrange(
      STREAM,
      "-",
      "+"
    );

    console.dir(allMessages, { depth: null });

    console.log("\n--- 3. XREAD: Consuming events ---");

    // Read messages whose IDs are greater than 0-0
    const result = await redis.xread(
      "COUNT", 10,
      "STREAMS", STREAM, "0-0"
    );

    if (result) {
      const [, messages] = result[0];

      for (const [id, fields] of messages) {
        const data = {};

        // Convert [key, value, key, value] into an object
        for (let i = 0; i < fields.length; i += 2) {
          data[fields[i]] = fields[i + 1];
        }

        console.log("\nProcessing event:", id);
        console.log("Event type:", data.event);
        console.log("Video ID:", data.videoId);
        console.log("Student ID:", data.studentId);
      }
    }

    console.log("\nStream demo completed!");
  } catch (error) {
    console.error("Redis Stream error:", error);
  } finally {
    await redis.quit();
  }
}

main();

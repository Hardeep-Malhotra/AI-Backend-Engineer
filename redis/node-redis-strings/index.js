
const client = require("./client");

async function main() {
  try {
    // Connect to Redis
    await client.connect();
    console.log("Redis connected successfully!");

    // SET: Store a string
    await client.set("student:name", "Hardeep");

    // GET: Retrieve a string
    const name = await client.get("student:name");
    console.log("Student Name:", name);

    // INCR: Increment a counter
    await client.set("app:visits", "0");
    await client.incr("app:visits");
    await client.incr("app:visits");

    const visits = await client.get("app:visits");
    console.log("App Visits:", visits);

    // SET with expiry
    await client.set("otp:demo", "123456", {
      EX: 60,
    });

    const ttl = await client.ttl("otp:demo");
    console.log("OTP TTL:", ttl, "seconds");

    // EXISTS: Check key
    const exists = await client.exists("student:name");
    console.log("Student key exists:", exists);

    // DEL: Delete key
    await client.del("student:name");

    const deletedValue = await client.get("student:name");
    console.log("After deletion:", deletedValue);
  } catch (error) {
    console.error("Application Error:", error);
  } finally {
    if (client.isOpen) {
      await client.quit();
    }
  }
}

main();

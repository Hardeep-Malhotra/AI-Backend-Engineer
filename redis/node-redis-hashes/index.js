
const client = require("./client");

async function main() {
  try {
    await client.connect();
    console.log("Redis connected successfully!");

    // Clean previous demo data
    await client.del("user:101");

    // 1. HSET - Create a user profile
    await client.hSet("user:101", {
      name: "Hardeep",
      role: "Backend Developer",
      city: "Yamuna Nagar",
      experience: "1",
    });

    console.log("User profile created!");

    // 2. HGET - Get one field
    const name = await client.hGet("user:101", "name");
    console.log("User name:", name);

    // 3. HGETALL - Get all fields
    const profile = await client.hGetAll("user:101");
    console.log("Complete profile:", profile);

    // 4. HSET - Update one field
    await client.hSet("user:101", "city", "Mohali");

    console.log(
      "Updated city:",
      await client.hGet("user:101", "city")
    );

    // 5. HINCRBY - Increment an integer field
    await client.hIncrBy("user:101", "experience", 1);

    console.log(
      "Updated experience:",
      await client.hGet("user:101", "experience")
    );

    // 6. HDEL - Delete one field
    await client.hDel("user:101", "role");

    console.log(
      "Profile after deleting role:",
      await client.hGetAll("user:101")
    );

    // 7. HEXISTS - Check whether a field exists
    const hasName = await client.hExists("user:101", "name");
    console.log("Name field exists:", hasName);

    // 8. HLEN - Count fields
    const fieldCount = await client.hLen("user:101");
    console.log("Total profile fields:", fieldCount);

  } catch (error) {
    console.error("Application Error:", error);
  } finally {
    if (client.isOpen) {
      await client.quit();
    }
  }
}

main();

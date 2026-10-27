
const { createClient } = require("redis");
const { randomUUID } = require("crypto");

const client = createClient({
  url: "redis://127.0.0.1:6379",
});

client.on("error", (error) => {
  console.error("Redis Error:", error.message);
});

const sleep = (ms) =>
  new Promise((resolve) => setTimeout(resolve, ms));

async function main() {
  try {
    await client.connect();

    const lockKey = "phase2:demo:expiry-lock";
    const expiryMs = 2000;

    // Reset this demo-only key for repeatable testing.
    await client.del(lockKey);

    // Server A tries to acquire the lock.
    const tokenA = randomUUID();

    const resultA = await client.set(lockKey, tokenA, {
      NX: true,
      PX: expiryMs,
    });

    if (resultA !== "OK") {
      console.log("Server A could not acquire the lock.");
      return;
    }

    console.log("Server A acquired the lock.");

    console.log(
      "Initial TTL (ms):",
      await client.pTTL(lockKey)
    );

    // Simulate Server A becoming unavailable long enough
    // for the lock to expire.
    console.log("Waiting for lock expiry...");
    await sleep(2500);

    const currentOwner = await client.get(lockKey);

    console.log("Lock exists after waiting:", currentOwner !== null);

    // Server B attempts to acquire the expired lock.
    const tokenB = randomUUID();

    const resultB = await client.set(lockKey, tokenB, {
      NX: true,
      PX: 10000,
    });

    console.log(
      "Server B acquired the lock:",
      resultB === "OK"
    );

    console.log(
      "Current owner is Server B:",
      (await client.get(lockKey)) === tokenB
    );
  } catch (error) {
    console.error("Application Error:", error);
  } finally {
    if (client.isOpen) {
      await client.quit();
    }
  }
}

main();

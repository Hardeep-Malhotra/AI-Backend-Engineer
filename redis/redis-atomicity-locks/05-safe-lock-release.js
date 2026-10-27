
const { createClient } = require("redis");
const { randomUUID } = require("crypto");

const client = createClient({
  url: "redis://127.0.0.1:6379",
});

client.on("error", (error) => {
  console.error("Redis Error:", error.message);
});

// Release the lock only if the token matches its current owner.
const releaseScript = `
  if redis.call("GET", KEYS[1]) == ARGV[1] then
    return redis.call("DEL", KEYS[1])
  end
  return 0
`;

async function main() {
  try {
    await client.connect();

    const lockKey = "phase2:demo:safe-lock";
    const oldOwnerToken = randomUUID();
    const expiryMs = 10000;

    // Step 1: Original owner acquires the lock.
    const firstResult = await client.set(lockKey, oldOwnerToken, {
      NX: true,
      PX: expiryMs,
    });

    if (firstResult !== "OK") {
      console.log("Could not acquire the original lock.");
      return;
    }

    console.log("Lock acquired by original owner.");

    // Step 2: Original owner safely releases its lock.
    const released = await client.eval(releaseScript, {
      keys: [lockKey],
      arguments: [oldOwnerToken],
    });

    console.log("Original lock released:", released === 1);

    // Step 3: A new owner acquires the same lock with a new token.
    const newOwnerToken = randomUUID();

    const secondResult = await client.set(lockKey, newOwnerToken, {
      NX: true,
      PX: expiryMs,
    });

    console.log("New owner acquired lock:", secondResult === "OK");

    if (secondResult !== "OK") {
      console.log("Could not acquire the lock for the new owner.");
      return;
    }

    // Step 4: Old owner tries to release the new owner's lock.
    const oldOwnerResult = await client.eval(releaseScript, {
      keys: [lockKey],
      arguments: [oldOwnerToken],
    });

    console.log("Old owner release result:", oldOwnerResult);

    // Step 5: Verify the new owner's lock still exists.
    const currentToken = await client.get(lockKey);

    console.log(
      "New owner's lock is still safe:",
      currentToken === newOwnerToken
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

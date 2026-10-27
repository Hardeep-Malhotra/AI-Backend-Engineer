
const { createClient } = require("redis");

const REDIS_URL = "redis://127.0.0.1:6379";
const MAX_ATTEMPTS = 3;

async function buyProduct(customer, stockKey) {
  const txClient = createClient({ url: REDIS_URL });

  txClient.on("error", (error) => {
    console.error(`${customer} Redis error:`, error.message);
  });

  try {
    await txClient.connect();

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      try {
        await txClient.watch(stockKey);

        const stock = Number(await txClient.get(stockKey));

        console.log(
          `${customer} | Attempt ${attempt} | Stock: ${stock}`
        );

        if (stock <= 0) {
          await txClient.unwatch();
          console.log(`${customer}: Out of stock`);
          return "failed";
        }

        // Demo only: allow both requests to read the same stock.
        await new Promise((resolve) => setTimeout(resolve, 100));

        const result = await txClient
          .multi()
          .set(stockKey, String(stock - 1))
          .exec();

        if (result === null) {
          console.log(`${customer}: Conflict; retrying...`);
          continue;
        }

        console.log(`${customer}: Order placed`);
        return "success";
      } catch (error) {
        // node-redis may throw WatchError when EXEC detects a conflict.
        const isWatchConflict =
          error.name === "WatchError" ||
          error.constructor?.name === "WatchError";

        if (isWatchConflict) {
          console.log(`${customer}: Conflict; retrying...`);
          continue;
        }

        throw error;
      }
    }

    console.log(`${customer}: Retry limit reached`);
    return "retry_exhausted";
  } finally {
    if (txClient.isOpen) {
      await txClient.quit();
    }
  }
}

async function main() {
  const setupClient = createClient({ url: REDIS_URL });

  try {
    await setupClient.connect();

    const stockKey = "phase2:demo:stock";

    await setupClient.set(stockKey, "1");

    console.log("Initial stock:", await setupClient.get(stockKey));

    const results = await Promise.all([
      buyProduct("Customer A", stockKey),
      buyProduct("Customer B", stockKey),
    ]);

    console.log("Results:", results);
    console.log("Final stock:", await setupClient.get(stockKey));
  } catch (error) {
    console.error("Application error:", error);
  } finally {
    if (setupClient.isOpen) {
      await setupClient.quit();
    }
  }
}

main();

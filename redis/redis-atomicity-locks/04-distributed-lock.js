
const { createClient } = require("redis");
const { randomUUID } = require("crypto");

const client = createClient({
  url: "redis://127.0.0.1:6379",
});

client.on("error", (error) => {
  console.error("Redis Error:", error.message);
});

async function main() {
  try {
    await client.connect();

    const lockKey = "phase2:demo:payment-lock";
    const token = randomUUID();
    const expiryMs = 10000;

    const result = await client.set(lockKey, token, {
      NX: true,
      PX: expiryMs,
    });

    if (result === "OK") {
      console.log("Lock acquired!");
      console.log("Owner token:", token);
      console.log("Lock expires in:", expiryMs, "ms");
    } else {
      console.log("Lock is already held by another owner.");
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

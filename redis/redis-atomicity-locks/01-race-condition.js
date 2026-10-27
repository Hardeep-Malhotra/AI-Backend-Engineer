
const client = require("./client");

const sleep = (ms) =>
  new Promise((resolve) => setTimeout(resolve, ms));

async function buyProduct(customer, stockKey) {
  const stock = Number(await client.get(stockKey));

  console.log(`${customer} read stock:`, stock);

  // Simulate delay between read and write
  await sleep(100);

  if (stock > 0) {
    await client.set(stockKey, String(stock - 1));
    console.log(`${customer}: Order placed`);
    return "success";
  }

  console.log(`${customer}: Out of stock`);
  return "failed";
}

async function main() {
  try {
    if (!client.isOpen) {
      await client.connect();
    }

    const stockKey = "phase2:demo:stock";

    await client.set(stockKey, "1");

    console.log("Initial stock:", await client.get(stockKey));

    const results = await Promise.all([
      buyProduct("Customer A", stockKey),
      buyProduct("Customer B", stockKey),
    ]);

    console.log("Order results:", results);
    console.log("Final stock:", await client.get(stockKey));
  } catch (error) {
    console.error("Error:", error);
  } finally {
    if (client.isOpen) {
      await client.quit();
    }
  }
}

main();

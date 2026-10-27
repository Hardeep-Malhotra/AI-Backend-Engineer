
const { createClient } = require("redis");

const client = createClient({
  url: "redis://127.0.0.1:6379",
});

client.on("error", (error) => {
  console.error("Redis Error:", error.message);
});

const purchaseScript = `
  local stock = tonumber(redis.call("GET", KEYS[1]) or "0")
  local quantity = tonumber(ARGV[1])

  if not quantity or quantity <= 0 then
    return {-1, stock}
  end

  if stock >= quantity then
    local remaining = redis.call("DECRBY", KEYS[1], quantity)
    return {1, remaining}
  end

  return {0, stock}
`;

async function buyProduct(customer, stockKey, quantity) {
  const result = await client.eval(purchaseScript, {
    keys: [stockKey],
    arguments: [String(quantity)],
  });

  const [status, stock] = result;

  if (status === 1) {
    console.log(
      `${customer}: Purchase successful. Remaining stock: ${stock}`
    );
    return "success";
  }

  if (status === 0) {
    console.log(`${customer}: Out of stock. Current stock: ${stock}`);
    return "failed";
  }

  console.log(`${customer}: Invalid quantity`);
  return "invalid";
}

async function main() {
  try {
    await client.connect();

    const stockKey = "phase2:demo:lua-stock";

    await client.set(stockKey, "1");

    console.log("Initial stock:", await client.get(stockKey));

    const results = await Promise.all([
      buyProduct("Customer A", stockKey, 1),
      buyProduct("Customer B", stockKey, 1),
    ]);

    console.log("Results:", results);
    console.log("Final stock:", await client.get(stockKey));
  } catch (error) {
    console.error("Application Error:", error);
  } finally {
    if (client.isOpen) {
      await client.quit();
    }
  }
}

main();

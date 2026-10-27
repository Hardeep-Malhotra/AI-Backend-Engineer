const { createClient } = require("redis");

async function main() {
  const publisher = createClient({
    url: "redis://localhost:6379",
  });

  publisher.on("error", console.error);

  await publisher.connect();

  const receivers = await publisher.publish(
    "notifications",
    "New user registered!"
  );

  console.log("Message published!");
  console.log("Subscribers receiving message:", receivers);

  await publisher.quit();
}

main().catch(console.error);
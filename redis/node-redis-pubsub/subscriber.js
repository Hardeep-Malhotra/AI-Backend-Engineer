const client = require("./client");

async function main() {
  await client.connect();

  await client.subscribe("notifications", (message) => {
    console.log("Notification received:", message);
  });

  console.log("Subscribed to notifications channel!");
}

main().catch(console.error); 
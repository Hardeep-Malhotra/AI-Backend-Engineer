const client = require("./client");

async function main() {
  try {
    await client.connect();
    console.log("Redis connected successfully!");

    const key = "restaurants";

    // Purana demo data clear karo
    await client.del(key);

    // 1. Restaurant locations store karo
    await client.geoAdd(key, [
      { longitude: 76.2673, latitude: 30.1290, member: "restaurantA" },
      { longitude: 76.2900, latitude: 30.1400, member: "restaurantB" },
      { longitude: 77.0000, latitude: 30.5000, member: "restaurantC" },
    ]);

    console.log("Restaurant locations added!");

    // 2. Restaurant A ki location nikalo
    const position = await client.geoPos(key, "restaurantA");
    console.log("Restaurant A coordinates:", position);

    // 3. Restaurant A aur B ke beech distance (km)
    const distance = await client.geoDist(
      key,
      "restaurantA",
      "restaurantB",
      "km"
    );

    console.log("Distance A to B:", distance, "km");

    // 4. Restaurant A ke 5 km ke radius mein restaurants
    const nearby = await client.geoSearch(
      key,
      {
        longitude: 76.2673,
        latitude: 30.1290,
      },
      {
        radius: 5,
        unit: "km",
      }
    );

    console.log("Nearby restaurants:", nearby);

  } catch (error) {
    console.error("Application Error:", error);
  } finally {
    if (client.isOpen) {
      await client.quit();
    }
  }
}

main();
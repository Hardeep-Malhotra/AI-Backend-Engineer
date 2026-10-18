
const client = require("./client");

async function main() {
  try {
    await client.connect();
    console.log("Redis connected successfully!");

    const leaderboard = "coding:leaderboard";

    // Clean previous demo data
    await client.del(leaderboard);

    // 1. ZADD - Add students with scores
    await client.zAdd(leaderboard, [
      { score: 950, value: "Hardeep" },
      { score: 800, value: "Ankush" },
      { score: 650, value: "Nirmal" },
      { score: 720, value: "Rahul" },
    ]);

    console.log("Leaderboard created!");

    // 2. ZRANGE - Lowest to highest score
    const ascending = await client.zRangeWithScores(
      leaderboard,
      0,
      -1
    );
    console.log("Ascending leaderboard:", ascending);

    // 3. ZREVRANGE equivalent - Highest to lowest
    const descending = await client.zRangeWithScores(
      leaderboard,
      0,
      -1,
      { REV: true }
    );
    console.log("Top leaderboard:", descending);

    // 4. ZSCORE - Get one student's score
    const score = await client.zScore(leaderboard, "Hardeep");
    console.log("Hardeep's score:", score);

    // 5. ZINCRBY - Increase score
    const updatedScore = await client.zIncrBy(
      leaderboard,
      50,
      "Hardeep"
    );
    console.log("Updated Hardeep score:", updatedScore);

    // 6. ZREVRANK - Zero-based rank (0 = highest)
    const rank = await client.zRevRank(leaderboard, "Hardeep");
    console.log("Hardeep's rank:", rank + 1);

    // 7. ZCARD - Total members
    const total = await client.zCard(leaderboard);
    console.log("Total students:", total);

    // 8. ZREM - Remove a member
    const removed = await client.zRem(leaderboard, "Nirmal");
    console.log("Nirmal removed:", removed);

    // 9. Final leaderboard
    console.log(
      "Final leaderboard:",
      await client.zRangeWithScores(leaderboard, 0, -1, {
        REV: true,
      })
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

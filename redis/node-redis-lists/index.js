
// const client = require("./client");

// async function main() {
//   try {
//     await client.connect();

//     console.log("Redis connected successfully!");

//     // Clean previous demo data so reruns are predictable
//     await client.del("tasks");

//     // 1. RPUSH: Add tasks to the right
//     await client.rPush("tasks", [
//       "Learn Redis",
//       "Practice Node.js",
//       "Build API",
//     ]);

//     // 2. LRANGE: Get all tasks
//     let tasks = await client.lRange("tasks", 0, -1);
//     console.log("All tasks:", tasks);

//     // 3. LLEN: Get list length
//     const length = await client.lLen("tasks");
//     console.log("Total tasks:", length);

//     // 4. LPUSH: Add an urgent task to the left
//     await client.lPush("tasks", "Fix critical bug");

//     tasks = await client.lRange("tasks", 0, -1);
//     console.log("After LPUSH:", tasks);

//     // 5. LPOP: Remove the leftmost task
//     const firstTask = await client.lPop("tasks");
//     console.log("Processed from left:", firstTask);

//     // 6. RPOP: Remove the rightmost task
//     const lastTask = await client.rPop("tasks");
//     console.log("Removed from right:", lastTask);

//     // 7. Final list
//     tasks = await client.lRange("tasks", 0, -1);
//     console.log("Remaining tasks:", tasks);
//   } catch (error) {
//     console.error("Application Error:", error);
//   } finally {
//     if (client.isOpen) {
//       await client.quit();
//     }
//   }
// }

// main();



const client = require("./client");

async function main() {
  try {
    await client.connect();
    console.log("Redis connected!");

    // Start with an empty queue
    await client.del("tasks");

    // BLPOP demo: wait for a task
    console.log("Waiting for a task using BLPOP...");

    // Add a task after 2 seconds to demonstrate blocking
    const timer = setTimeout(async () => {
      try {
        await client.rPush("tasks", "Learn Redis Blocking");
        console.log("Task added to queue!");
      } catch (error) {
        console.error("Producer error:", error);
      }
    }, 2000);

    const result = await client.blPop("tasks", 10);
    clearTimeout(timer);

    console.log("BLPOP result:", result);

    // BRPOP demo
    await client.rPush("tasks", [
      "Task A",
      "Task B",
      "Task C",
    ]);

    const rightResult = await client.brPop("tasks", 5);
    console.log("BRPOP result:", rightResult);

  } catch (error) {
    console.error("Error:", error);
  } finally {
    if (client.isOpen) {
      await client.quit();
    }
  }
}

main();

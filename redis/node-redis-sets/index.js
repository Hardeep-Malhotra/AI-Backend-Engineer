
const client = require("./client");

async function main() {
  try {
    await client.connect();
    console.log("Redis connected successfully!");

    // Clean previous demo data
    await client.del(
      "course:students",
      "course:javascript",
      "course:backend"
    );

    // 1. SADD - Add unique students
    await client.sAdd("course:students", [
      "Hardeep",
      "Ankush",
      "Nirmal",
    ]);

    // Adding a duplicate
    const duplicateAdded = await client.sAdd(
      "course:students",
      "Hardeep"
    );

    console.log("Duplicate added:", duplicateAdded);

    // 2. SMEMBERS - Get all students
    const students = await client.sMembers("course:students");
    console.log("All students:", students);

    // 3. SCARD - Count unique students
    const count = await client.sCard("course:students");
    console.log("Total students:", count);

    // 4. SISMEMBER - Check membership
    const isMember = await client.sIsMember(
      "course:students",
      "Hardeep"
    );

    console.log("Is Hardeep a member?", isMember);

    // 5. SREM - Remove a student
    const removed = await client.sRem(
      "course:students",
      "Ankush"
    );

    console.log("Students removed:", removed);
    console.log("Students after removal:", 
      await client.sMembers("course:students")
    );

    // 6. Create two course sets
    await client.sAdd("course:javascript", [
      "Hardeep",
      "Nirmal",
      "Rahul",
    ]);

    await client.sAdd("course:backend", [
      "Hardeep",
      "Nirmal",
      "Priya",
    ]);

    // 7. SINTER - Students in both courses
    const common = await client.sInter([
      "course:javascript",
      "course:backend",
    ]);

    console.log("Students in both courses:", common);

    // 8. SUNION - Students in either course
    const allCourseStudents = await client.sUnion([
      "course:javascript",
      "course:backend",
    ]);

    console.log("Unique students across courses:", allCourseStudents);

    // 9. SDIFF - Students only in JavaScript set
    const onlyJavaScript = await client.sDiff([
      "course:javascript",
      "course:backend",
    ]);

    console.log("Only in JavaScript:", onlyJavaScript);

    // 10. SMISMEMBER - Check multiple students at once
    const membership = await client.smIsMember(
      "course:students",
      ["Hardeep", "Ankush", "Rahul", "Nirmal"]
    );

    console.log("Multiple membership:", membership);
    // Expected: [1, 0, 0, 1] or boolean equivalents,
    // depending on the installed node-redis version.

    // 11. SRANDMEMBER - Get random students without removing
    const randomStudent = await client.sRandMember(
      "course:students"
    );

    console.log("Random student:", randomStudent);

    const randomStudents = await client.sRandMemberCount(
      "course:students",
      2
    );

    console.log("Two random students:", randomStudents);

    // 12. SPOP - Randomly remove a student
    const poppedStudent = await client.sPop("course:students");

    console.log("Randomly removed student:", poppedStudent);
    console.log(
      "Students after SPOP:",
      await client.sMembers("course:students")
    );

    // 13. SUNIONSTORE - Store union in a new Set
    const unionCount = await client.sUnionStore(
      "course:all",
      ["course:javascript", "course:backend"]
    );

    console.log("Stored union member count:", unionCount);
    console.log("All stored students:", await client.sMembers("course:all"));

    // 14. SINTERSTORE - Store common students
    const commonCount = await client.sInterStore(
      "course:common",
      ["course:javascript", "course:backend"]
    );

    console.log("Stored common member count:", commonCount);
    console.log("Common students:", await client.sMembers("course:common"));

    // 15. SDIFFSTORE - Store JavaScript-only students
    const differenceCount = await client.sDiffStore(
      "course:javascript-only",
      ["course:javascript", "course:backend"]
    );

    console.log("Stored difference count:", differenceCount);
    console.log(
      "JavaScript-only students:",
      await client.sMembers("course:javascript-only")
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

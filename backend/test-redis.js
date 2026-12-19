import redis from "./src/config/redis.config.js";

async function testRedis() {
    try {
        console.log("PING:", await redis.ping());

        await redis.set("casegpt:test", "Hello Redis", "EX", 60);

        const value = await redis.get("casegpt:test");

        console.log("Stored value:", value);

        await redis.del("casegpt:test");

        console.log("Redis test successful");

    } catch (error) {
        console.error("Test failed:", error.message);
        process.exitCode = 1;
    } finally {
        redis.disconnect();
    }
}

testRedis();
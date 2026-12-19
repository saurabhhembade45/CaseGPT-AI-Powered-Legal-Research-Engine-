import redis from "../config/redis.config.js";

export async function getCache(key) {
    try {
        const data = await redis.get(key);

        return data ? JSON.parse(data) : null;

    } catch (error) {
        console.error("Cache read failed:", error.message);
        return null;
    }
}

export async function setCache(key, data, ttl = 300) {
    try {
        await redis.set(
            key,
            JSON.stringify(data),
            "EX",
            ttl
        );

    } catch (error) {
        console.error("Cache write failed:", error.message);
    }
}

export async function deleteCache(key) {
    try {
        await redis.del(key);

    } catch (error) {
        console.error("Cache deletion failed:", error.message);
    }
}
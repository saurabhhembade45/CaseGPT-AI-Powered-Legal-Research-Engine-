import Redis from "ioredis";
import dotenv from "dotenv";

dotenv.config();

const redis = new Redis({
    host: process.env.REDIS_HOST,
    port: Number(process.env.REDIS_PORT),
    username: process.env.REDIS_USERNAME,
    password: process.env.REDIS_PASSWORD,
    tls: process.env.REDIS_TLS === "true" ? {} : undefined,
    lazyConnect: true,
    connectTimeout: 10000,
    maxRetriesPerRequest: 1,
    retryStrategy: () => null
});

redis.on("ready", () => {
    console.log("Redis connected successfully");
});

redis.on("error", (error) => {
    console.error("Redis error:", error.message);
});

export default redis;
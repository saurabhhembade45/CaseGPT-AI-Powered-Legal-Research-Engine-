import dotenv from "dotenv";

dotenv.config();

export const queueConnection = {
    host: process.env.REDIS_HOST,

    port: Number(process.env.REDIS_PORT),

    username: process.env.REDIS_USERNAME,

    password: process.env.REDIS_PASSWORD,

    tls: process.env.REDIS_TLS === "true"
        ? {}
        : undefined,

    maxRetriesPerRequest: 1
};

export const workerConnection = {
    ...queueConnection,

    maxRetriesPerRequest: null
};
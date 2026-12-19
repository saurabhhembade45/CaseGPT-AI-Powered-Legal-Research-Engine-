import { Queue } from "bullmq";
import { queueConnection } from "../config/queue.config.js";

export const testQueue = new Queue("casegpt-test", {
    connection: queueConnection
});
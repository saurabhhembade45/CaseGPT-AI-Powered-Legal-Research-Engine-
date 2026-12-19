import { Worker } from "bullmq";
import { workerConnection } from "../config/queue.config.js";

const worker = new Worker(
    "casegpt-test",

    async (job) => {

        console.log("Processing job:", job.id);
        console.log("Job data:", job.data);

        await new Promise(resolve => setTimeout(resolve, 5000));

        return {
            message: "Job completed successfully"
        };
    },

    {
        connection: workerConnection
    }
);

worker.on("completed", (job, result) => {

    console.log(`Job ${job.id} completed`);
    console.log("Result:", result);
});

worker.on("failed", (job, error) => {

    console.error(`Job ${job?.id} failed:`, error.message);
});

worker.on("error", (error) => {

    console.error("Worker error:", error.message);
});

console.log("BullMQ worker started");
import { testQueue } from "./src/jobs/test.queue.js";

async function addJob() {

    try {

        const job = await testQueue.add(
            "test-task",
            {
                message: "Hello CaseGPT"
            }
        );

        console.log("Job added successfully");
        console.log("Job ID:", job.id);

    } catch (error) {

        console.error("Failed to add job:", error.message);
        process.exitCode = 1;

    } finally {

        await testQueue.close();
    }
}

addJob();
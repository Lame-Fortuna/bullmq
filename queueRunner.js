import { Queue } from "bullmq";
import redis from "./redis.js";

const syncQueue = new Queue("sync", {
  connection: redis
});

async function run() {
    await syncQueue.add(
        "tmdb-sync",
        {},
        {
        jobId: "tmdb-sync-repeat",
        repeat: { every: 24 * 60 * 60 * 1000 },
        attempts: 3
        }
    );

    console.log(" Repeat job registered (every 24h)");

    process.exit(0);
}

run().catch((err) => {
  console.error(" Queue init failed:", err);
  process.exit(1);
});

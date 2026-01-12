import pkg from "bullmq";
import redis from "./redis.js";

const { Queue } = pkg;

export const syncQueue = new Queue("sync", {
  connection: redis
});

export async function initQueue() {
  await syncQueue.add(
    "tmdb-sync",
    {},
    {
      repeat: { every: 12 * 60 * 60 * 1000 },
      attempts: 3
    }
  );
}

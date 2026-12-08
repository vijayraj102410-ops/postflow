import "dotenv/config";
import { Worker } from "bullmq";
import IORedis from "ioredis";
import { PUBLISH_QUEUE_NAME } from "../src/lib/queue";
import { executePostPublish } from "../src/lib/publisher";

const redisUrl = process.env.REDIS_URL || "redis://localhost:6379";

const connection = new IORedis(redisUrl, {
  maxRetriesPerRequest: null,
  enableReadyCheck: false
});

console.log(`[PostFlow Worker] Connecting to Redis at ${redisUrl}...`);

const worker = new Worker(
  PUBLISH_QUEUE_NAME,
  async (job) => {
    const { postId } = job.data as { postId: string };
    console.log(
      `[PostFlow Worker] Processing job ${job.id} for post ${postId} (attempt ${job.attemptsMade + 1}/${
        job.opts.attempts || 3
      })`
    );
    const result = await executePostPublish(postId);
    console.log(`[PostFlow Worker] Completed post ${postId}: status=${result.status}`);
    return result;
  },
  {
    connection,
    concurrency: 3,
    limiter: {
      max: 10,
      duration: 60_000
    }
  }
);

worker.on("completed", (job) => {
  console.log(`[PostFlow Worker] Job ${job.id} succeeded.`);
});

worker.on("failed", (job, err) => {
  console.error(`[PostFlow Worker] Job ${job?.id} failed:`, err.message);
});

process.on("SIGINT", async () => {
  await worker.close();
  await connection.quit();
  process.exit(0);
});

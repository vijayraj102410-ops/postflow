import { Queue } from "bullmq";
import IORedis from "ioredis";

export const PUBLISH_QUEUE_NAME = "postflow-publish-queue";

let connection: IORedis | null = null;
let publishQueue: Queue | null = null;

export function getRedisConnection(): IORedis | null {
  if (!process.env.REDIS_URL) return null;
  if (!connection) {
    connection = new IORedis(process.env.REDIS_URL, {
      maxRetriesPerRequest: null,
      enableReadyCheck: false
    });
  }
  return connection;
}

export function getPublishQueue(): Queue | null {
  const conn = getRedisConnection();
  if (!conn) return null;
  if (!publishQueue) {
    publishQueue = new Queue(PUBLISH_QUEUE_NAME, {
      connection: conn,
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: "exponential",
          delay: 30_000 // 30s -> 60s -> 120s
        },
        removeOnComplete: { age: 24 * 3600, count: 500 },
        removeOnFail: { age: 7 * 24 * 3600 }
      }
    });
  }
  return publishQueue;
}

export async function enqueuePostJob(postId: string, scheduledAt?: string | null): Promise<string | null> {
  const queue = getPublishQueue();
  if (!queue) return null;

  const delay = scheduledAt ? Math.max(0, new Date(scheduledAt).getTime() - Date.now()) : 0;
  const job = await queue.add(
    "publish-post",
    { postId },
    {
      jobId: `post-${postId}-${Date.now()}`,
      delay
    }
  );
  return job.id ?? null;
}

export async function cancelScheduledJob(jobId?: string | null) {
  if (!jobId) return;
  const queue = getPublishQueue();
  if (!queue) return;
  const job = await queue.getJob(jobId);
  if (job) {
    await job.remove();
  }
}

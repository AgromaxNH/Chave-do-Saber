import type { LocalBucket, NodeDatabase } from "./db";

declare global {
  type D1Database = NodeDatabase;
  type R2Bucket = LocalBucket;
}

export {};

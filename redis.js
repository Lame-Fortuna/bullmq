import IORedis from 'ioredis';
import "dotenv/config";

const redis = new IORedis(process.env.REDIS_URL, {
  maxRetriesPerRequest: null
});
export default redis;

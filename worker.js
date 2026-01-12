import pkg from "bullmq";
const { Worker } = pkg;

import redis from './redis.js';

import "dotenv/config";

import { MongoClient, ServerApiVersion } from 'mongodb';

const URI = process.env.MONGODB_URL;

const client = new MongoClient(URI, {
    serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
    },
    tls: true,
    tlsAllowInvalidCertificates: true
});

async function connectDB() {
    try{
        await client.connect();
        console.log("Connected to MongoDB");
        return client.db("movie-reviews").collection("homepage");
    }catch(err){
        console.error(err);
    }
}

async function tmdb() {
    try{
        const popular = await fetch(`https://api.themoviedb.org/3/discover/movie?api_key=${process.env.TMDB_KEY}&sort_by=popularity.desc&vote_count.gte=1000&page=1`)
        const trending = await fetch(`https://api.themoviedb.org/3/trending/all/week?api_key=${process.env.TMDB_KEY}`)
        return {popular: await popular.results.json(), trending: await trending.results.json()};
    }catch(err){
        console.error(err);
        return null;
    }
}

new Worker("sync", async () => {
    const data = await tmdb();
    if (!data) throw new Error("TMDB failed");

    const collection = await connectDB();
    await collection.updateOne(
      { _id: "live2" },
      { $set: { popular: data.popular, trending: data.trending } },
      { upsert: true }
    );
  },
  {
    connection: redis,
    concurrency: 1
  }
);

console.log("Worker running");

import pkg from "bullmq";
const { Worker } = pkg;

import redis from "./redis.js";
import "dotenv/config";
import { MongoClient, ServerApiVersion } from "mongodb";

const URI = process.env.MONGODB_URL;

const client = new MongoClient(URI, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
  tls: true,
  tlsAllowInvalidCertificates: true,
});

async function connectDB() {
  await client.connect();
  return client.db("movie-reviews").collection("homepage");
}

function mapMovie(movie) {
  const releaseDate = movie.release_date || movie.first_air_date || null;

  return {
    id: movie.id,
    title: movie.title || movie.original_title,
    year: releaseDate ? Number(releaseDate.split("-")[0]) : null,
    release_date: releaseDate,

    poster_path: movie.poster_path,
    backdrop_path: movie.backdrop_path,

    vote_average: movie.vote_average,
    popularity: movie.popularity,
    vote_count: movie.vote_count,
    genre_ids: movie.genre_ids || [],
    overview: movie.overview,
    original_language: movie.original_language,
    adult: movie.adult ?? false,
  };
}

async function tmdb() {
  try {
    const popularRes = await fetch(
      `https://api.themoviedb.org/3/discover/movie?api_key=${process.env.TMDB_KEY}&sort_by=popularity.desc&vote_count.gte=1000&page=1`,
    );

    const trendingRes = await fetch(
      `https://api.themoviedb.org/3/trending/movie/week?api_key=${process.env.TMDB_KEY}`,
    );

    const popularData = await popularRes.json();
    const trendingData = await trendingRes.json();

    const Popular = popularData.results.map(mapMovie);

    const Trending = trendingData.results
      .slice(0, 10) // homepage needs only 10
      .map(mapMovie);

    if (!Popular.length || !Trending.length) {
      throw new Error("TMDB returned empty results");
    }

    return { Popular, Trending };
  } catch (err) {
    console.error("TMDB fetch failed:", err);
    return null;
  }
}

const worker = new Worker(
  "sync",
  async () => {
    const data = await tmdb();
    if (!data) throw new Error("TMDB failed");

    const collection = await connectDB();

    await collection.updateOne(
      { _id: "homepage_live" },
      { $set: data },
      { upsert: true },
    );
  },
  {
    connection: redis,
    concurrency: 1,
  },
);

worker.on("completed", (job) => {
  console.log(`Job ${job.id} completed successfully`);
});

worker.on("failed", (job, err) => {
  console.error(`Job ${job?.id} failed:`, err);
});

console.log("Worker running");

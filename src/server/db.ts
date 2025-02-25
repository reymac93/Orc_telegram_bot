
import mongoose from 'mongoose';
import { config } from "#root/config.js";

export const connectDB = async () => {
  try {
    const db = await mongoose.connect(config.DB_URL);
    console.log("Successfully connected to MongoDB!");

    return db;
  } catch (error) {
    console.log('error :>> ', error);
    process.exit();
  }
};

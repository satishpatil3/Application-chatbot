import mongoose from "mongoose";

export const connectDB = async (): Promise<void> => {
  try {
    const mongoURI = process.env.MONGODB_URI;

    console.log("URI loaded:", Boolean(mongoURI));

    if (!mongoURI) {
      throw new Error("MONGODB_URI is missing");
    }

    console.log(
      "MongoDB host:",
      mongoURI.split("@")[1]?.split("/")[0]
    );

    await mongoose.connect(mongoURI, {
      serverSelectionTimeoutMS: 15000,
      family: 4,
    });

    console.log("MongoDB connected successfully!");
    console.log("Database:", mongoose.connection.name);
  } catch (error) {
    console.error("MongoDB connection failed:", error);
    throw error;
  }
};

import "dotenv/config";

import { connectDB } from "../config/db.js";
import {
  connectChroma,
  getDocumentCollection,
} from "../config/chroma.js";

import Chunk from "../models/Chunk.js";

const BATCH_SIZE = 100;
const EMBEDDING_DIMENSIONS = 384;

const migrateChunks = async () => {
  try {
    // 1. Connect to MongoDB
    await connectDB();
    console.log("MongoDB connected.");

    // 2. Connect to ChromaDB
    await connectChroma();
    console.log("ChromaDB connected.");

    // 3. Get the ChromaDB collection
    const collection = await getDocumentCollection();

    // 4. Read existing chunks from MongoDB
    const chunks = await Chunk.find({}).lean();

    console.log(`Total MongoDB chunks found: ${chunks.length}`);

    if (chunks.length === 0) {
      console.log("No chunks found in MongoDB.");
      return;
    }

    // 5. Validate existing embeddings
    const validChunks = chunks.filter((chunk) => {
      const isValid =
        typeof chunk.content === "string" &&
        chunk.content.trim().length > 0 &&
        Array.isArray(chunk.embedding) &&
        chunk.embedding.length === EMBEDDING_DIMENSIONS &&
        chunk.embedding.every(
          (value) => Number.isFinite(value)
        );

      if (!isValid) {
        console.warn(`Skipping invalid chunk: ${chunk._id}`);
      }

      return isValid;
    });

    console.log(`Valid chunks to migrate: ${validChunks.length}`);

    // 6. Migrate in batches
    for (let i = 0; i < validChunks.length; i += BATCH_SIZE) {
      const batch = validChunks.slice(i, i + BATCH_SIZE);

      await collection.upsert({
        ids: batch.map((chunk) => chunk._id.toString()),

        documents: batch.map((chunk) => chunk.content),

        embeddings: batch.map((chunk) => chunk.embedding),

        metadatas: batch.map((chunk) => ({
          documentId: chunk.documentId.toString(),
          chunkIndex: chunk.chunkIndex,
        })),
      });

      console.log(
        `Migrated ${Math.min(i + BATCH_SIZE, validChunks.length)} / ${validChunks.length} chunks`
      );
    }

    // 7. Verify ChromaDB record count
    const chromaCount = await collection.count();

    console.log("-----------------------------------");
    console.log("CHROMADB MIGRATION COMPLETED");
    console.log("-----------------------------------");
    console.log("MongoDB total chunks:", chunks.length);
    console.log("Valid chunks:", validChunks.length);
    console.log("ChromaDB total records:", chromaCount);
    console.log("-----------------------------------");

    if (chromaCount >= validChunks.length) {
      console.log("Migration verification passed.");
    } else {
      console.warn("Migration verification needs attention.");
    }
  } catch (error) {
    console.error("Migration failed:", error);
    process.exitCode = 1;
  } finally {
    // Close MongoDB connection after migration
    await import("mongoose").then(({ default: mongoose }) =>
      mongoose.disconnect()
    );
  }
};

migrateChunks();

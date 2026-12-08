
import "dotenv/config";

import { connectChroma } from "../config/chroma.js";
import { searchSimilarChunks } from "../services/vectorSearch.service.js";

const testVectorSearch = async () => {
  try {
    await connectChroma();

    const question = "How can I get information about the company?";

    console.log("-----------------------------------");
    console.log("VECTOR SEARCH TEST");
    console.log("-----------------------------------");
    console.log("Question:", question);

    const results = await searchSimilarChunks(question, 5);

    console.log("\nRetrieved chunks:", results.length);

    results.forEach((result, index) => {
      console.log(`\nResult ${index + 1}`);
      console.log("Chunk ID:", result.id);
      console.log("Document ID:", result.documentId);
      console.log("Chunk Index:", result.chunkIndex);
      console.log("Distance:", result.distance);
      console.log("Content:", result.content);
    });

    console.log("\nVector search completed successfully.");
  } catch (error) {
    console.error("Vector search test failed:", error);
    process.exitCode = 1;
  }
};

testVectorSearch();

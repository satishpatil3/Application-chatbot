
import "dotenv/config";

import { connectChroma } from "../config/chroma.js";
import { generateRagAnswer } from "../services/rag.service.js";

const testRag = async () => {
  try {
    await connectChroma();

    // const question = "How can I reset my password?";
    const question = "What is the salary of the company CEO?";

    console.log("-----------------------------------");
    console.log("RAG CHATBOT TEST");
    console.log("-----------------------------------");
    console.log("Question:", question);

    const result = await generateRagAnswer(question);

    console.log("\nGENERATED ANSWER:");
    console.log(result.answer);

    console.log("\nSOURCES:");

    result.sources.forEach((source) => {
      console.log(`\nSource ${source.sourceNumber}`);
      console.log("Document ID:", source.documentId);
      console.log("Chunk Index:", source.chunkIndex);
      console.log("Content:", source.content);
    });

    console.log("\nRAG test completed successfully.");
  } catch (error) {
    console.error("RAG test failed:", error);
    process.exitCode = 1;
  }
};

testRag();

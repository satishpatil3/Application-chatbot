
import "dotenv/config";

import { connectChroma, getDocumentCollection } from "../config/chroma.js";

const createCollection = async () => {
  try {
    await connectChroma();

    const collection = await getDocumentCollection();

    const count = await collection.count();

    console.log("-----------------------------------");
    console.log("ChromaDB Collection Information");
    console.log("-----------------------------------");
    console.log("Collection: application_documents");
    console.log("Total records:", count);
    console.log("-----------------------------------");
  } catch (error) {
    console.error("Collection initialization failed:", error);
    process.exitCode = 1;
  }
};

createCollection();

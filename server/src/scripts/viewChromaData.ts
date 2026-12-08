import "dotenv/config";
import {
  connectChroma,
  getDocumentCollection,
} from "../config/chroma.js";

const viewChromaData = async () => {
  try {
    await connectChroma();

    const collection = await getDocumentCollection();

    // Total records
    const count = await collection.count();

    console.log("-----------------------------------");
    console.log("CHROMADB DATA");
    console.log("-----------------------------------");
    console.log("Collection:", "application_documents");
    console.log("Total records:", count);

    // Retrieve first 10 records
    const records = await collection.get({
      limit: 10,
      include: ["documents", "metadatas"],
    });

    console.log("\nRECORDS:");

    records.ids.forEach((id, index) => {
      console.log("\n-----------------------------------");
      console.log("Record:", index + 1);
      console.log("ID:", id);
      console.log("Metadata:", records.metadatas?.[index]);
      console.log("Content:", records.documents?.[index]);
    });

  } catch (error) {
    console.error("Failed to view ChromaDB data:", error);
    process.exitCode = 1;
  }
};

viewChromaData();
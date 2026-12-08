
import { ChromaClient } from "chromadb";

const chromaClient = new ChromaClient({
  host: "localhost",
  port: 8000,
  ssl: false,
});

// Collection name
export const COLLECTION_NAME = "application_documents";

// Connect to ChromaDB
export const connectChroma = async (): Promise<void> => {
  try {
    const heartbeat = await chromaClient.heartbeat();

    console.log("ChromaDB connected successfully!");
    console.log("ChromaDB heartbeat:", heartbeat);
  } catch (error) {
    console.error("ChromaDB connection failed:", error);
    throw error;
  }
};

// Get or create collection

export const getDocumentCollection = async () => {
  try {
    const collection = await chromaClient.getOrCreateCollection({
      name: COLLECTION_NAME,
      metadata: {
        description: "Stores application knowledge document chunks",
      },
      embeddingFunction: null as any,
    });

    console.log(`ChromaDB collection ready: ${COLLECTION_NAME}`);

    return collection;
  } catch (error) {
    console.error("Failed to create ChromaDB collection:", error);
    throw error;
  }
};


export const getChromaClient = () => chromaClient;

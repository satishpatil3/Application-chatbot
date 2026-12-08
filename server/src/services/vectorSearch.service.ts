
import { generateEmbedding } from "./embedding.service.js";
import { getDocumentCollection } from "../config/chroma.js";

export interface VectorSearchResult {
  id: string;
  content: string;
  documentId: string | null;
  chunkIndex: number | null;
  distance: number | null;
}

export const searchSimilarChunks = async (
  query: string,
  topK: number = 5
): Promise<VectorSearchResult[]> => {
  try {
    if (!query || !query.trim()) {
      throw new Error("Search query cannot be empty");
    }

    // 1. Generate embedding for the user's question
    const queryEmbedding = await generateEmbedding(query);

    // 2. Get ChromaDB collection
    const collection = await getDocumentCollection();

    // 3. Search for similar vectors
    const results = await collection.query({
      queryEmbeddings: [queryEmbedding],
      nResults: topK,
      include: ["documents", "metadatas", "distances"],
    });

    // 4. Extract search results
    const ids = results.ids[0] ?? [];
    const documents = results.documents?.[0] ?? [];
    const metadatas = results.metadatas?.[0] ?? [];
    const distances = results.distances?.[0] ?? [];

    // 5. Format results
    const formattedResults: VectorSearchResult[] = ids.map(
      (id, index) => {
        const metadata = metadatas[index] as Record<
          string,
          string | number
        > | null;

        return {
          id,
          content: documents[index] ?? "",
          documentId: metadata?.documentId?.toString() ?? null,
          chunkIndex:
            typeof metadata?.chunkIndex === "number"
              ? metadata.chunkIndex
              : null,
          distance: distances[index] ?? null,
        };
      }
    );

    return formattedResults;
  } catch (error) {
    console.error("Vector search error:", error);
    throw error;
  }
};

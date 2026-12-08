
import { pipeline } from "@huggingface/transformers";

// Load the model once and reuse it for future requests.
let extractor: any = null;

const getExtractor = async () => {
  if (!extractor) {
    console.log("Loading all-MiniLM-L6-v2 model locally...");

    extractor = await pipeline(
      "feature-extraction",
      "Xenova/all-MiniLM-L6-v2"
    );

    console.log("Embedding model loaded successfully!");
  }

  return extractor;
};

// Generate a 384-dimensional embedding for one text.
export const generateEmbedding = async (
  text: string
): Promise<number[]> => {
  if (!text || !text.trim()) {
    throw new Error("Cannot generate embedding for empty text");
  }

  const model = await getExtractor();

  const output = await model(text, {
    pooling: "mean",
    normalize: true,
  });

  return output.tolist()[0] as number[];
};

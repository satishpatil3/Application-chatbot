
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";

const splitter = new RecursiveCharacterTextSplitter({
  chunkSize: 1000,
  chunkOverlap: 200,
  separators: ["\n\n", "\n", " ", ""],
});

export const splitDocumentIntoChunks = async (text: string) => {
  if (!text || !text.trim()) {
    throw new Error("Document content is empty");
  }

  const chunks = await splitter.splitText(text);

  return chunks.map((content, index) => ({
    content,
    chunkIndex: index,
  }));
};

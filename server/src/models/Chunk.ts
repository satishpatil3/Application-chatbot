
import mongoose, { Schema, Document } from "mongoose";

export interface IChunk extends Document {
  documentId: mongoose.Types.ObjectId;
  content: string;
  chunkIndex: number;
  embedding: number[];
  createdAt: Date;
}

const chunkSchema = new Schema<IChunk>(
  {
    documentId: {
      type: Schema.Types.ObjectId,
      ref: "Document",
      required: true,
    },

    content: {
      type: String,
      required: true,
    },

    chunkIndex: {
      type: Number,
      required: true,
    },

    embedding: {
      type: [Number],
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Avoid duplicate chunk positions within the same document.
chunkSchema.index(
  { documentId: 1, chunkIndex: 1 },
  { unique: true }
);

const Chunk = mongoose.model<IChunk>("Chunk", chunkSchema);

export default Chunk;

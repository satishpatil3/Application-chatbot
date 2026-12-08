
import mongoose, { Schema, Document } from "mongoose";

export interface IMessage extends Document {
  conversationId: mongoose.Types.ObjectId;
  role: "user" | "assistant";
  content: string;
  sources: {
    documentId: mongoose.Types.ObjectId;
    chunkId: mongoose.Types.ObjectId;
  }[];
  createdAt: Date;
}

const messageSchema = new Schema<IMessage>(
  {
    conversationId: {
      type: Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
    },

    role: {
      type: String,
      enum: ["user", "assistant"],
      required: true,
    },

    content: {
      type: String,
      required: true,
    },

    sources: [
      {
        documentId: {
          type: Schema.Types.ObjectId,
          ref: "Document",
        },

        chunkId: {
          type: Schema.Types.ObjectId,
          ref: "Chunk",
        },
      },
    ],
  },
  {
    timestamps: true,
  }
);

// Retrieve messages in chronological order.
messageSchema.index({ conversationId: 1, createdAt: 1 });

const Message = mongoose.model<IMessage>("Message", messageSchema);

export default Message;

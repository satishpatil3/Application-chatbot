
import mongoose, { Schema, Document } from "mongoose";

export interface IDocument extends Document {
  title: string;
  originalName: string;
  fileType: "txt" | "md" | "docx";
  fileSize: number;
  content: string;
  uploadedBy: mongoose.Types.ObjectId;
  status: "pending" | "processed" | "failed";
  createdAt: Date;
  updatedAt: Date;
}

const documentSchema = new Schema<IDocument>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },

    originalName: {
      type: String,
      required: true,
      trim: true,
    },

    fileType: {
      type: String,
      enum: ["txt", "md", "docx"],
      required: true,
    },

    fileSize: {
      type: Number,
      required: true,
    },

    content: {
      type: String,
      required: true,
    },

    uploadedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    status: {
      type: String,
      enum: ["pending", "processed", "failed"],
      default: "pending",
    },
  },
  {
    timestamps: true,
  }
);

const DocumentModel = mongoose.model<IDocument>(
  "Document",
  documentSchema
);

export default DocumentModel;

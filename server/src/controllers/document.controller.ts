
import { Request, Response } from "express";
import path from "node:path";
import mammoth from "mammoth";

import DocumentModel from "../models/Document.js";
import Chunk from "../models/Chunk.js";

import { splitDocumentIntoChunks } from "../services/chunking.service.js";
import { generateEmbedding } from "../services/embedding.service.js";
import { getDocumentCollection } from "../config/chroma.js";

// ===============================
// UPLOAD DOCUMENT
// ===============================

export const uploadDocument = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const file = req.file;

    if (!file) {
      res.status(400).json({
        success: false,
        message: "Please upload a valid .txt, .md or .docx file",
      });
      return;
    }

    if (!req.authUser) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
      });
      return;
    }

    const extension = path.extname(file.originalname).toLowerCase();

    const fileType = extension.slice(1) as "txt" | "md" | "docx";

    let extractedText = "";

    // Extract text from DOCX
    if (fileType === "docx") {
      const result = await mammoth.extractRawText({
        buffer: file.buffer,
      });

      extractedText = result.value;
    }

    // Extract text from TXT and MD
    else {
      extractedText = file.buffer.toString("utf-8");
    }

    extractedText = extractedText.trim();

    if (!extractedText) {
      res.status(400).json({
        success: false,
        message: "The uploaded document contains no readable text",
      });
      return;
    }

    // Remove directory information from original filename
    const originalName = path.basename(file.originalname);

    // Remove file extension to generate title
    const title = originalName.replace(/\.[^/.]+$/, "");

    // Save document in MongoDB
    const document = await DocumentModel.create({
      title,
      originalName,
      fileType,
      fileSize: file.size,
      content: extractedText,
      uploadedBy: req.authUser.userId,
      status: "pending",
    });

    res.status(201).json({
      success: true,
      message: "Document uploaded and text extracted successfully",
      document: {
        id: document._id,
        title: document.title,
        originalName: document.originalName,
        fileType: document.fileType,
        fileSize: document.fileSize,
        status: document.status,
        contentLength: document.content.length,
        createdAt: document.createdAt,
      },
    });
  } catch (error) {
    console.error("Document upload error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to upload and process document",
    });
  }
};

// ===============================
// GET ALL DOCUMENTS
// ===============================

export const getDocuments = async (
  _req: Request,
  res: Response
): Promise<void> => {
  try {
    const documents = await DocumentModel.find()
      .select("-content")
      .populate("uploadedBy", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: documents.length,
      documents,
    });
  } catch (error) {
    console.error("Get documents error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch documents",
    });
  }
};

// ===============================
// PROCESS DOCUMENT INTO CHUNKS
// ===============================


export const processDocument = async (
  req: Request,
  res: Response
): Promise<void> => {
  const rawId = req.params.id;
  const id = Array.isArray(rawId) ? rawId[0] : rawId;

  try {
    // 1. Find document
    const document = await DocumentModel.findById(id);

    if (!document) {
      res.status(404).json({
        success: false,
        message: "Document not found",
      });
      return;
    }

    // 2. Remove any previous chunks for clean reprocessing
    await Chunk.deleteMany({ documentId: document._id });

    const collection = await getDocumentCollection();
    try {
      await collection.delete({
        where: { documentId: document._id.toString() },
      });
    } catch {
      // Ignore if no prior vectors exist for this document
    }

    // 3. Split document content into chunks
    const splitChunks = await splitDocumentIntoChunks(document.content);

    if (splitChunks.length === 0) {
      res.status(400).json({
        success: false,
        message: "Document produced no chunks to process",
      });
      return;
    }

    // 4. Generate embeddings and save chunks in MongoDB
    const createdChunks = [];
    for (const item of splitChunks) {
      const embedding = await generateEmbedding(item.content);
      const created = await Chunk.create({
        documentId: document._id,
        content: item.content,
        chunkIndex: item.chunkIndex,
        embedding,
      });
      createdChunks.push(created);
    }

    // 5. Index chunks and embeddings in ChromaDB for vector search
    await collection.upsert({
      ids: createdChunks.map((c) => c._id.toString()),
      embeddings: createdChunks.map((c) => c.embedding),
      documents: createdChunks.map((c) => c.content),
      metadatas: createdChunks.map((c) => ({
        documentId: document._id.toString(),
        chunkIndex: c.chunkIndex,
        originalName: document.originalName,
      })),
    });

    // 6. Update document status
    document.status = "processed";
    await document.save();

    // 7. Send response
    res.status(200).json({
      success: true,
      message: "Document chunked, embedded, and indexed successfully",
      documentId: document._id,
      totalChunks: createdChunks.length,
      embeddingDimensions: createdChunks[0].embedding.length,
      status: document.status,
    });
  } catch (error) {
    console.error("Embedding generation error:", error);

    if (id) {
      await DocumentModel.findByIdAndUpdate(id, { status: "failed" }).catch(
        () => {}
      );
    }

    res.status(500).json({
      success: false,
      message: "Failed to process document embeddings",
    });
  }
};


    

import { Request, Response } from "express";
import mongoose from "mongoose";

import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import DocumentModel from "../models/Document.js";
import { generateRagAnswer } from "../services/rag.service.js";

// ===============================
// SEND CHAT MESSAGE (RAG)
// ===============================

export const sendMessage = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.authUser) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
      });
      return;
    }

    const { conversationId, message } = req.body as {
      conversationId?: string | null;
      message?: string;
    };

    const trimmedMessage = typeof message === "string" ? message.trim() : "";

    if (!trimmedMessage) {
      res.status(400).json({
        success: false,
        message: "Message cannot be empty",
      });
      return;
    }

    let conversation = null;

    if (conversationId) {
      if (!mongoose.Types.ObjectId.isValid(conversationId)) {
        res.status(400).json({
          success: false,
          message: "Invalid conversation ID",
        });
        return;
      }

      conversation = await Conversation.findOne({
        _id: conversationId,
        userId: req.authUser.userId,
        isActive: true,
      });

      if (!conversation) {
        res.status(404).json({
          success: false,
          message: "Conversation not found",
        });
        return;
      }
    } else {
      const title =
        trimmedMessage.length > 60
          ? `${trimmedMessage.slice(0, 57)}...`
          : trimmedMessage;

      conversation = await Conversation.create({
        userId: req.authUser.userId,
        title,
      });
    }

    await Message.create({
      conversationId: conversation._id,
      role: "user",
      content: trimmedMessage,
      sources: [],
    });

    const ragResult = await generateRagAnswer(trimmedMessage);

    const validDocIds = Array.from(
      new Set(
        ragResult.sources
          .map((s) => s.documentId)
          .filter(
            (id): id is string =>
              Boolean(id) && mongoose.Types.ObjectId.isValid(id as string)
          )
      )
    );

    const docs = validDocIds.length
      ? await DocumentModel.find({ _id: { $in: validDocIds } }).select(
          "originalName title"
        )
      : [];

    const docMap = new Map(
      docs.map((d) => [d._id.toString(), d.originalName || d.title])
    );

    const formattedSources = ragResult.sources.map((s) => ({
      documentId: s.documentId ?? undefined,
      chunkId: s.chunkId ?? undefined,
      filename:
        (s.documentId && docMap.get(s.documentId)) ||
        (s.documentId ? `Document (${s.documentId.slice(-6)})` : "Document"),
      section:
        typeof s.chunkIndex === "number"
          ? `Chunk ${s.chunkIndex + 1}`
          : undefined,
      excerpt: s.content ? s.content.slice(0, 260) : undefined,
    }));

    const dbSources = ragResult.sources
      .filter(
        (s) =>
          s.documentId &&
          mongoose.Types.ObjectId.isValid(s.documentId) &&
          s.chunkId &&
          mongoose.Types.ObjectId.isValid(s.chunkId)
      )
      .map((s) => ({
        documentId: new mongoose.Types.ObjectId(s.documentId as string),
        chunkId: new mongoose.Types.ObjectId(s.chunkId as string),
      }));

    await Message.create({
      conversationId: conversation._id,
      role: "assistant",
      content: ragResult.answer,
      sources: dbSources,
    });

    conversation.updatedAt = new Date();
    await conversation.save();

    res.status(200).json({
      success: true,
      conversationId: conversation._id.toString(),
      title: conversation.title,
      answer: ragResult.answer,
      sources: formattedSources,
    });
  } catch (error) {
    console.error("Chat error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to generate response",
    });
  }
};

// ===============================
// LIST USER CONVERSATIONS
// ===============================

export const getConversations = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.authUser) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
      });
      return;
    }

    const conversations = await Conversation.find({
      userId: req.authUser.userId,
      isActive: true,
    }).sort({ updatedAt: -1 });

    res.status(200).json({
      success: true,
      conversations,
    });
  } catch (error) {
    console.error("Get conversations error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to fetch conversations",
    });
  }
};

// ===============================
// GET CONVERSATION MESSAGES
// ===============================

export const getConversationMessages = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.authUser) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
      });
      return;
    }

    const rawId = req.params.id;
    const id = Array.isArray(rawId) ? rawId[0] : rawId;

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid conversation ID",
      });
      return;
    }

    const conversation = await Conversation.findOne({
      _id: id,
      userId: req.authUser.userId,
      isActive: true,
    });

    if (!conversation) {
      res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
      return;
    }

    const messages = await Message.find({ conversationId: conversation._id })
      .populate("sources.documentId", "originalName title")
      .sort({ createdAt: 1 });

    const formattedMessages = messages.map((m) => ({
      _id: m._id,
      role: m.role,
      content: m.content,
      createdAt: m.createdAt,
      sources: (m.sources || []).map((s) => {
        const doc = s.documentId as unknown as
          | { _id?: mongoose.Types.ObjectId; originalName?: string; title?: string }
          | undefined;
        return {
          documentId: doc?._id?.toString(),
          chunkId: s.chunkId?.toString(),
          filename: doc?.originalName || doc?.title || "Document",
        };
      }),
    }));

    res.status(200).json({
      success: true,
      messages: formattedMessages,
    });
  } catch (error) {
    console.error("Get conversation messages error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to fetch messages",
    });
  }
};

// ===============================
// DELETE CONVERSATION
// ===============================

export const deleteConversation = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.authUser) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
      });
      return;
    }

    const rawId = req.params.id;
    const id = Array.isArray(rawId) ? rawId[0] : rawId;

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid conversation ID",
      });
      return;
    }

    const conversation = await Conversation.findOne({
      _id: id,
      userId: req.authUser.userId,
      isActive: true,
    });

    if (!conversation) {
      res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
      return;
    }

    await Message.deleteMany({ conversationId: conversation._id });
    await Conversation.deleteOne({ _id: conversation._id });

    res.status(200).json({
      success: true,
      message: "Conversation deleted",
    });
  } catch (error) {
    console.error("Delete conversation error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to delete conversation",
    });
  }
};

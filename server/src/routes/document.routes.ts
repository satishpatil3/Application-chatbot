
import { Router, Request, Response, NextFunction } from "express";
import multer from "multer";

import upload from "../middleware/upload.middleware.js";

import {
  authenticateToken,
  authorizeRoles,
} from "../middleware/auth.middleware.js";

import {
  uploadDocument,
  getDocuments,
  processDocument,
} from "../controllers/document.controller.js";

const router = Router();

// Handle Multer errors with readable API responses
const handleUpload = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  upload.single("file")(req, res, (error) => {
    if (error instanceof multer.MulterError) {
      if (error.code === "LIMIT_FILE_SIZE") {
        res.status(400).json({
          success: false,
          message: "File size cannot exceed 5 MB",
        });
        return;
      }

      res.status(400).json({
        success: false,
        message: error.message,
      });
      return;
    }

    if (error) {
      res.status(400).json({
        success: false,
        message: "File upload failed",
      });
      return;
    }

    next();
  });
};

// Admin upload document
router.post(
  "/upload",
  authenticateToken,
  authorizeRoles("admin"),
  handleUpload,
  uploadDocument
);

// Admin view all documents
router.get(
  "/",
  authenticateToken,
  authorizeRoles("admin"),
  getDocuments
);

// Admin process document into chunks
router.post(
  "/:id/process",
  authenticateToken,
  authorizeRoles("admin"),
  processDocument
);

export default router;

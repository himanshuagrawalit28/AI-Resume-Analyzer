import express from "express";
import {
  uploadResume,
  getUserResumes,
  getResumeById,
  deleteResume,
} from "../controllers/resume.controller.js";
import { protectRoute } from "../middlewares/auth.middleware.js";
import { uploadResumeMiddleware } from "../middlewares/upload.middleware.js";

const router = express.Router();

// All resume routes are protected by JWT authentication
router.use(protectRoute);

router.post("/upload", uploadResumeMiddleware, uploadResume);
router.get("/", getUserResumes);
router.get("/:id", getResumeById);
router.delete("/:id", deleteResume);

export default router;


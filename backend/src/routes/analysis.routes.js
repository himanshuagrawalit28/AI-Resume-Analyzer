import express from "express";
import {
  runAnalysis,
  getAnalysisStats,
  getUserAnalyses,
  getAnalysisById,
  deleteAnalysis,
} from "../controllers/analysis.controller.js";
import { protectRoute } from "../middlewares/auth.middleware.js";

const router = express.Router();

// All AI analysis endpoints require authentication
router.use(protectRoute);

router.post("/match", runAnalysis);
router.get("/stats", getAnalysisStats);
router.get("/", getUserAnalyses);
router.get("/:id", getAnalysisById);
router.delete("/:id", deleteAnalysis);

export default router;

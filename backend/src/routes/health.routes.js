import express from "express";
import { getHealthStatus } from "../controllers/health.controller.js";

const router = express.Router();

/**
 * @route   GET /api/health
 * @desc    Checks if the backend API is alive and reachable
 * @access  Public
 */
router.get("/health", getHealthStatus);

export default router;

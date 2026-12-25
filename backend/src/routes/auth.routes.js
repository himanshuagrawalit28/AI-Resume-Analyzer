import express from "express";
import { register, login, getMe, updateProfile } from "../controllers/auth.controller.js";
import { protectRoute } from "../middlewares/auth.middleware.js";

const router = express.Router();

// Public routes
router.post("/register", register);
router.post("/login", login);

// Protected routes
router.get("/me", protectRoute, getMe);
router.put("/profile", protectRoute, updateProfile);

export default router;


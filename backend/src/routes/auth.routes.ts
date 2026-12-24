import { Router } from "express";
import {
  register,
  login,
  getProfile,
  logout,
} from "../controllers/auth.controller.js";

import { requireAuth } from "../middleware/auth.middleware.js";

const router = Router();

// Public routes
router.post("/register", register);
router.post("/login", login);

// Protected routes
router.get("/profile", requireAuth, getProfile);
router.post("/logout", requireAuth, logout);

export default router;

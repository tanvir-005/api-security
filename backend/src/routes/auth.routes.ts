import { Router } from "express";
import {
  register,
  login,
  logout,
  jwtLogin,
  refreshAccessToken,
} from "../controllers/auth.controller.js";

const router = Router();

router.post("/register", register);
router.post("/login", login);
router.post("/logout", logout);
router.post("/jwt-login", jwtLogin);
router.post("/refresh", refreshAccessToken);

export default router;
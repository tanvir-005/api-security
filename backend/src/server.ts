import express from "express";
import cors from "cors";
import session from "express-session";
import authRoutes from "./routes/auth.routes.js";
import db from "./database/db.js";
import "dotenv/config";
import { requireAuth } from "./middleware/auth.middleware.js";
import { requireJWT } from "./middleware/jwt.middleware.js";
import cookieParser from "cookie-parser";

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(cookieParser());

// Session configuration
app.use(
  session({
    secret: "authlab-session-secret",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: false,
      maxAge: 1000 * 60 * 30, // 30 minutes
    },
  })
);

app.get("/", (req, res) => {
  res.json({ message: "Welcome to AuthLab API" });
});

app.get("/db-test", (req, res) => {
  const result = db.prepare("SELECT 1 AS connected").get();
  res.json({ database: "connected", result });
});

app.use("/api/auth", authRoutes);

app.get("/api/profile", requireAuth, (req, res) => {
  res.json({
    message: "You are authenticated!",
    userId: req.session.userId,
    role: req.session.role,
  });
});

app.get("/api/jwt-profile", requireJWT, (req, res) => {
  res.json({
    message: "JWT authentication successful",
    userId: res.locals.user.userId,
    role: res.locals.user.role,
  });
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});

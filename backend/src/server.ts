import express from "express";
import cors from "cors";
import db from "./database/db.js";
import authRoutes from "./routes/auth.routes.js";


const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Test route
app.get("/", (req, res) => {
    res.json({
        message: "API Security Demo Project",
    });
});

app.use("/api/auth", authRoutes);




app.get("/db-test", (req, res) => {
    const result = db.prepare("SELECT 1 AS connected").get();

    res.json({
    database: "connected",
    result,
  });
});









// Start server
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});

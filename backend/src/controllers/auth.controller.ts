import { Request, Response } from "express";
import bcrypt from "bcrypt";
import db from "../database/db.js";
import jwt from "jsonwebtoken";
import { hashToken } from "../utils/token.utils.js";

export const register = async (req: Request, res: Response) => {
  try {
    const { name, email, password } = req.body;

    // Validate input
    if (!name || !email || !password) {
      return res.status(400).json({
        message: "All fields are required",
      });
    }

    // Check existing user
    const existingUser = db
      .prepare("SELECT id FROM users WHERE email = ?")
      .get(email);

    if (existingUser) {
      return res.status(409).json({
        message: "Email already registered",
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Save user
    const result = db
      .prepare(
        "INSERT INTO users (name, email, password) VALUES (?, ?, ?)"
      )
      .run(name, email, hashedPassword);

    return res.status(201).json({
      message: "Registration successful",
      userId: result.lastInsertRowid,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Something went wrong",
    });
  }
};


export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required",
      });
    }

    // Find user by email
    const user = db
      .prepare("SELECT * FROM users WHERE email = ?")
      .get(email) as
      | {
          id: number;
          name: string;
          email: string;
          password: string;
          role: string;
        }
      | undefined;

    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    // Compare password with stored hash
    const isPasswordValid = await bcrypt.compare(
      password,
      user.password
    );

    if (!isPasswordValid) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    // Create session
    req.session.userId = user.id;
    req.session.role = user.role;

    return res.status(200).json({
      message: "Login successful",
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Something went wrong",
    });
  }
};


export const logout = (req: Request, res: Response) => {
  req.session.destroy((error) => {
    if (error) {
      return res.status(500).json({
        message: "Could not log out",
      });
    }

    res.clearCookie("connect.sid");

    return res.status(200).json({
      message: "Logout successful",
    });
  });
};


export const jwtLogin = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required",
      });
    }

    // Find user
    const user = db
      .prepare("SELECT * FROM users WHERE email = ?")
      .get(email) as
      | {
          id: number;
          name: string;
          email: string;
          password: string;
          role: string;
        }
      | undefined;

    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(
      password,
      user.password
    );

    if (!isPasswordValid) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }


    const secret = process.env.JWT_SECRET;

    if (!secret) {
      throw new Error("JWT_SECRET is not configured");
    }

    const accessToken = jwt.sign(
      {
        userId: user.id,
        role: user.role,
      },
      secret,
      {
        expiresIn: "15m",
      }
    );

    const refreshToken = jwt.sign(
      {
        userId: user.id,
      },
      secret,
      {
        expiresIn: "7d",
      }
    );

    // Hash refresh token before storing
    const tokenHash = hashToken(refreshToken);

    // Calculate expiration
    const expiresAt = Date.now() + 7 * 24 * 60 * 60 * 1000;

    // Store token hash in SQLite
    db.prepare(`
      INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
      VALUES (?, ?, ?)
    `).run(user.id, tokenHash, expiresAt);

    // Send refresh token through HttpOnly cookie
    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/api/auth",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return res.status(200).json({
      message: "JWT login successful",
      accessToken,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Something went wrong",
    });
  }
};



export const refreshAccessToken = (req: Request, res: Response) => {
  try {
    const refreshToken = req.cookies?.refreshToken;

    if (!refreshToken) {
      return res.status(401).json({
        message: "Refresh token required",
      });
    }

    const secret = process.env.JWT_SECRET;

    if (!secret) {
      throw new Error("JWT_SECRET is not configured");
    }

    const decoded = jwt.verify(refreshToken, secret);

    if (typeof decoded === "string") {
      return res.status(401).json({
        message: "Invalid refresh token",
      });
    }

    const tokenHash = hashToken(refreshToken);

    const storedToken = db
      .prepare(`
        SELECT * FROM refresh_tokens
        WHERE token_hash = ?
          AND revoked_at IS NULL
          AND expires_at > ?
      `)
      .get(tokenHash, Date.now()) as
      | {
          id: number;
          user_id: number;
        }
      | undefined;

    if (!storedToken) {
      return res.status(401).json({
        message: "Invalid or expired refresh token",
      });
    }

    const user = db
      .prepare("SELECT id, role FROM users WHERE id = ?")
      .get(storedToken.user_id) as
      | {
          id: number;
          role: string;
        }
      | undefined;

    if (!user || decoded.userId !== user.id) {
      return res.status(401).json({
        message: "Invalid refresh token",
      });
    }

    // Generate new tokens
    const accessToken = jwt.sign(
      {
        userId: user.id,
        role: user.role,
      },
      secret,
      { expiresIn: "15m" }
    );

    const newRefreshToken = jwt.sign(
      {
        userId: user.id,
      },
      secret,
      { expiresIn: "7d" }
    );

    const newTokenHash = hashToken(newRefreshToken);
    const expiresAt = Date.now() + 7 * 24 * 60 * 60 * 1000;

    // Rotate tokens inside a database transaction
    const rotateTokens = db.transaction(() => {
      const result = db
        .prepare(`
          UPDATE refresh_tokens
          SET revoked_at = ?
          WHERE id = ?
            AND revoked_at IS NULL
        `)
        .run(Date.now(), storedToken.id);

      if (result.changes !== 1) {
        throw new Error("Refresh token already used");
      }

      const insertResult = db
        .prepare(`
          INSERT INTO refresh_tokens
            (user_id, token_hash, expires_at)
          VALUES (?, ?, ?)
        `)
        .run(user.id, newTokenHash, expiresAt);

      db.prepare(`
        UPDATE refresh_tokens
        SET replaced_by_id = ?
        WHERE id = ?
      `).run(insertResult.lastInsertRowid, storedToken.id);
    });

    rotateTokens();

    // Replace refresh cookie
    res.cookie("refreshToken", newRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/api/auth",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return res.status(200).json({
      message: "Tokens refreshed successfully",
      accessToken,
    });
  } catch (error) {
    console.error(error);

    return res.status(401).json({
      message: "Invalid or expired refresh token",
    });
  }
};

import { Request, Response } from "express";
import bcrypt from "bcrypt";
import db from "../database/db.js";

// Register user
export const register = async (req: Request, res: Response) => {
  try {
    const { name, email, password } = req.body;

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      !name.trim() ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: "Name, email and password are required",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        message: "Password must be at least 8 characters",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = db
      .prepare("SELECT id FROM users WHERE email = ?")
      .get(normalizedEmail);

    if (existingUser) {
      return res.status(409).json({
        message: "Email already registered",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const result = db
      .prepare(`
        INSERT INTO users (name, email, password)
        VALUES (?, ?, ?)
      `)
      .run(name.trim(), normalizedEmail, hashedPassword);

    return res.status(201).json({
      message: "Registration successful",
      userId: result.lastInsertRowid,
    });
  } catch (error) {
    console.error("Registration error:", error);

    return res.status(500).json({
      message: "Something went wrong",
    });
  }
};

// Session login
export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (
      typeof email !== "string" ||
      typeof password !== "string"
    ) {
      return res.status(400).json({
        message: "Email and password are required",
      });
    }

    const user = db
      .prepare(`
        SELECT id, name, email, password, role
        FROM users
        WHERE email = ?
      `)
      .get(email.trim().toLowerCase()) as
      | {
          id: number;
          name: string;
          email: string;
          password: string | null;
          role: "USER" | "ADMIN";
        }
      | undefined;

    if (!user || !user.password) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    const isPasswordValid = await bcrypt.compare(
      password,
      user.password
    );

    if (!isPasswordValid) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    // Prevent session fixation by regenerating the session
    req.session.regenerate((error) => {
      if (error) {
        console.error("Session regeneration error:", error);

        return res.status(500).json({
          message: "Could not create session",
        });
      }

      req.session.userId = user.id;
      req.session.role = user.role;

      req.session.save((saveError) => {
        if (saveError) {
          return res.status(500).json({
            message: "Could not save session",
          });
        }

        return res.status(200).json({
          message: "Login successful",
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
          },
        });
      });
    });
  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      message: "Something went wrong",
    });
  }
};

// Get current user
export const getProfile = (req: Request, res: Response) => {
  const user = db
    .prepare(`
      SELECT id, name, email, role
      FROM users
      WHERE id = ?
    `)
    .get(req.session.userId) as
    | {
        id: number;
        name: string;
        email: string;
        role: string;
      }
    | undefined;

  if (!user) {
    return res.status(401).json({
      message: "User not found",
    });
  }

  return res.json({ user });
};

// Session logout
export const logout = (req: Request, res: Response) => {
  req.session.destroy((error) => {
    if (error) {
      return res.status(500).json({
        message: "Could not log out",
      });
    }

    res.clearCookie("authlab.sid", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    });

    return res.json({
      message: "Logout successful",
    });
  });
};

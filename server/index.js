const express = require("express");
const cors = require("cors");
const multer = require("multer");
const pdfParse = require("pdf-parse");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const path = require("path");
const fs = require("fs");
require("dotenv").config();

const { pool, initializeDatabase } = require("./db");
const { authenticateToken } = require("./middleware/auth");
const { analyzeResume } = require("./analyzer");

const app = express();
const PORT = process.env.PORT || 5000;

// Allow requests from the frontend (Vercel URL in production, localhost in development)
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    credentials: true,
  })
);
app.use(express.json());

// Create uploads folder if it doesn't exist
const uploadsDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure multer to save uploaded files with a timestamp prefix to avoid name conflicts
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + file.originalname);
  },
});

// Only accept PDF files up to 5MB
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === "application/pdf") {
      cb(null, true);
    } else {
      cb(new Error("Only PDF files are allowed!"));
    }
  },
});

// --- Auth Routes ---

app.post("/api/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: "Name, email, and password are required" });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters" });
    }

    const existingUser = await pool.query(
      "SELECT id FROM users WHERE email = $1",
      [email]
    );

    if (existingUser.rows.length > 0) {
      return res.status(400).json({ error: "Email is already registered" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const result = await pool.query(
      "INSERT INTO users (name, email, password) VALUES ($1, $2, $3) RETURNING id, name, email",
      [name, email, hashedPassword]
    );

    const user = result.rows[0];

    const token = jwt.sign(
      { id: user.id, email: user.email, name: user.name },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.status(201).json({
      message: "Account created successfully!",
      token,
      user: { id: user.id, name: user.name, email: user.email },
    });
  } catch (error) {
    console.error("Register error:", error);
    res.status(500).json({ error: "Server error during registration" });
  }
});

app.post("/api/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const result = await pool.query(
      "SELECT * FROM users WHERE email = $1",
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(400).json({ error: "Invalid email or password" });
    }

    const user = result.rows[0];

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ error: "Invalid email or password" });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, name: user.name },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      message: "Login successful!",
      token,
      user: { id: user.id, name: user.name, email: user.email },
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ error: "Server error during login" });
  }
});

app.get("/api/me", authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT id, name, email, created_at FROM users WHERE id = $1",
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "User not found" });
    }

    res.json({ user: result.rows[0] });
  } catch (error) {
    console.error("Get user error:", error);
    res.status(500).json({ error: "Server error" });
  }
});

// --- Resume Routes (require login) ---

app.post("/api/upload", authenticateToken, upload.single("resume"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "Please upload a PDF file" });
    }

    const filePath = req.file.path;
    const pdfBuffer = fs.readFileSync(filePath);
    const pdfData = await pdfParse(pdfBuffer);
    const extractedText = pdfData.text;

    const result = await pool.query(
      "INSERT INTO resumes (user_id, filename, extracted_text) VALUES ($1, $2, $3) RETURNING id, filename, uploaded_at",
      [req.user.id, req.file.originalname, extractedText]
    );

    // Delete the file after extracting the text — we don't need to store it
    fs.unlinkSync(filePath);

    res.json({
      message: "Resume uploaded and text extracted!",
      resume: result.rows[0],
      extractedText: extractedText.substring(0, 500) + "...",
    });
  } catch (error) {
    console.error("Upload error:", error);
    res.status(500).json({ error: "Failed to process resume" });
  }
});

app.post("/api/analyze", authenticateToken, async (req, res) => {
  try {
    const { resumeId, jobDescription } = req.body;

    if (!resumeId || !jobDescription) {
      return res.status(400).json({ error: "Resume ID and job description are required" });
    }

    const resumeResult = await pool.query(
      "SELECT * FROM resumes WHERE id = $1 AND user_id = $2",
      [resumeId, req.user.id]
    );

    if (resumeResult.rows.length === 0) {
      return res.status(404).json({ error: "Resume not found" });
    }

    const resumeText = resumeResult.rows[0].extracted_text;
    const analysis = analyzeResume(resumeText, jobDescription);

    // Arrays are stored as JSON strings in the database
    const saveResult = await pool.query(
      `INSERT INTO analysis_results 
       (resume_id, user_id, job_description, score, matched_keywords, missing_keywords, suggestions, categories)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) 
       RETURNING id, analyzed_at`,
      [
        resumeId,
        req.user.id,
        jobDescription,
        analysis.score,
        JSON.stringify(analysis.matched),
        JSON.stringify(analysis.missing),
        JSON.stringify(analysis.suggestions),
        JSON.stringify(analysis.categories),
      ]
    );

    res.json({
      message: "Analysis complete!",
      analysisId: saveResult.rows[0].id,
      ...analysis,
    });
  } catch (error) {
    console.error("Analysis error:", error);
    res.status(500).json({ error: "Failed to analyze resume" });
  }
});

app.get("/api/history", authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT ar.*, r.filename 
       FROM analysis_results ar
       JOIN resumes r ON ar.resume_id = r.id
       WHERE ar.user_id = $1
       ORDER BY ar.analyzed_at DESC
       LIMIT 20`,
      [req.user.id]
    );

    // Parse the JSON strings back into arrays before sending to the client
    const history = result.rows.map((row) => ({
      ...row,
      matched_keywords: JSON.parse(row.matched_keywords || "[]"),
      missing_keywords: JSON.parse(row.missing_keywords || "[]"),
      suggestions: JSON.parse(row.suggestions || "[]"),
      categories: JSON.parse(row.categories || "{}"),
    }));

    res.json({ history });
  } catch (error) {
    console.error("History error:", error);
    res.status(500).json({ error: "Failed to fetch history" });
  }
});

app.get("/api/resumes", authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT id, filename, uploaded_at FROM resumes WHERE user_id = $1 ORDER BY uploaded_at DESC",
      [req.user.id]
    );
    res.json({ resumes: result.rows });
  } catch (error) {
    console.error("Get resumes error:", error);
    res.status(500).json({ error: "Failed to fetch resumes" });
  }
});

// Handle file upload errors from multer
app.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({ error: "File is too large. Maximum size is 5MB." });
    }
    return res.status(400).json({ error: error.message });
  }
  if (error.message === "Only PDF files are allowed!") {
    return res.status(400).json({ error: error.message });
  }
  next(error);
});

async function startServer() {
  await initializeDatabase();
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();

const jwt = require("jsonwebtoken");
require("dotenv").config();

// Middleware that checks if the user is logged in before allowing access to a route.
// It reads the JWT from the Authorization header and verifies it.
function authenticateToken(req, res, next) {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1]; // Format: "Bearer <token>"

  if (!token) {
    return res.status(401).json({ error: "Access denied. Please log in." });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // Attach user info (id, email, name) to the request
    next();
  } catch (error) {
    return res.status(403).json({ error: "Invalid or expired token. Please log in again." });
  }
}

module.exports = { authenticateToken };

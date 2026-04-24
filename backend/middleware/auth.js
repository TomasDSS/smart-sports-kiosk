// import jwt so we can verify tokens
const jwt = require("jsonwebtoken");

// this middleware checks if user is logged in
const auth = (req, res, next) => {
  try {
    const authHeader = req.header("Authorization");

    // if no token → block access immediately
    if (!authHeader) {
      return res.status(401).json({ message: "Access denied. Login required." });
    }

    // extract token (format: Bearer TOKEN)
    const token = authHeader.split(" ")[1];

    // verify token using secret
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // attach user info to request
    req.user = decoded;

    next(); // continue

  } catch (error) {
    res.status(401).json({ message: "Invalid or expired login token." });
  }
};

// 🔥 NEW — ROLE CHECKER (this is the upgrade)
const authorize = (roles = []) => {
  return (req, res, next) => {
    try {
      // check if user role is allowed
      if (!roles.includes(req.user.role)) {
        return res.status(403).json({
          message: "Access denied. Insufficient permissions."
        });
      }

      next();

    } catch (error) {
      res.status(500).json({ message: "Authorization error", error });
    }
  };
};

module.exports = { auth, authorize };
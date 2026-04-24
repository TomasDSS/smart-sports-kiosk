const jwt = require("jsonwebtoken"); // I use JWTs so logged-in users can prove who they are.

function protect(req, res, next) {
  const authHeader = req.headers.authorization; // I read the Authorization header from the request.

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Access denied. Login required." }); // No token means no protected access.
  }

  const token = authHeader.split(" ")[1]; // I remove the word Bearer and keep only the token.

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET); // I check the token is real and not tampered with.
    req.user = decoded; // I attach the logged-in user info to the request.
    next(); // I allow the request to continue.
  } catch {
    return res.status(401).json({ message: "Invalid or expired login token." }); // Bad token gets blocked.
  }
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ message: "You do not have permission for this action." }); // Wrong role gets blocked.
    }

    next(); // Correct role can continue.
  };
}

module.exports = { protect, requireRole }; // I export both security helpers.
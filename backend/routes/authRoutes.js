const express = require("express"); // I use express to create login/register routes.
const bcrypt = require("bcryptjs"); // I use bcrypt to hash and compare passwords.
const jwt = require("jsonwebtoken"); // I use JWT to create login tokens.
const User = require("../models/User"); // I load the user account model.
const AuditLog = require("../models/AuditLog"); // I load audit logs so login actions are traceable.

const router = express.Router(); // I create a mini router for authentication.

async function createAuditLog(logData) {
  try {
    await AuditLog.create(logData); // I save audit logs quietly so the main route can keep working.
  } catch (error) {
    console.log("Audit log failed:", error.message); // I log audit problems without crashing login.
  }
}

router.post("/register", async (req, res) => {
  try {
    const { name, email, password, role } = req.body; // I collect new account details.

    if (!name || !email || !password) {
      return res.status(400).json({ message: "Name, email and password are required." }); // I block incomplete accounts.
    }

    const existingUser = await User.findOne({ email }); // I check if the email already exists.

    if (existingUser) {
      await createAuditLog({
        action: "REGISTER_BLOCKED",
        actorName: name,
        actorRole: role || "staff",
        outcome: "Blocked",
        message: "Registration blocked because email already exists.",
        metadata: { email },
      }); // I log the blocked registration attempt.

      return res.status(400).json({ message: "An account with this email already exists." }); // I return a clear message.
    }

    const hashedPassword = await bcrypt.hash(password, 10); // I hash the password before saving it.

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      role: role || "staff",
    }); // I create the user account.

    await createAuditLog({
      action: "REGISTER_SUCCESS",
      actorName: user.name,
      actorRole: user.role,
      actorId: String(user._id),
      outcome: "Success",
      message: "User account created successfully.",
      metadata: { email: user.email },
    }); // I log the new account creation.

    res.status(201).json({
      message: "User account created successfully.",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    }); // I return safe user data, never the password.
  } catch (error) {
    await createAuditLog({
      action: "REGISTER_FAILED",
      outcome: "Failed",
      message: "Registration failed due to a server error.",
      metadata: { error: error.message },
    }); // I log failed registration.

    res.status(500).json({
      message: "Failed to create user account.",
      error: error.message,
    }); // I return a clear server error.
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body; // I collect login details.

    if (!email || !password) {
      await createAuditLog({
        action: "LOGIN_BLOCKED",
        outcome: "Blocked",
        message: "Login blocked because email or password was missing.",
        metadata: { email: email || "missing" },
      }); // I log missing login fields.

      return res.status(400).json({ message: "Email and password are required." }); // I block incomplete login.
    }

    const user = await User.findOne({ email }); // I find the user by email.

    if (!user || !user.isActive) {
      await createAuditLog({
        action: "LOGIN_FAILED",
        actorName: email,
        outcome: "Failed",
        message: "Login failed because account was not found or inactive.",
        metadata: { email },
      }); // I log failed login without revealing too much.

      return res.status(401).json({ message: "Invalid login details." }); // I keep login errors vague for security.
    }

    const passwordMatches = await bcrypt.compare(password, user.password); // I compare typed password with stored hash.

    if (!passwordMatches) {
      await createAuditLog({
        action: "LOGIN_FAILED",
        actorName: user.name,
        actorRole: user.role,
        actorId: String(user._id),
        outcome: "Failed",
        message: "Login failed because password was incorrect.",
        metadata: { email },
      }); // I log wrong password attempts.

      return res.status(401).json({ message: "Invalid login details." }); // I keep the error safe and simple.
    }

    const token = jwt.sign(
      {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: "2h" }
    ); // I create a secure login token for 2 hours.

    await createAuditLog({
      action: "LOGIN_SUCCESS",
      actorName: user.name,
      actorRole: user.role,
      actorId: String(user._id),
      outcome: "Success",
      message: "User logged in successfully.",
      metadata: { email: user.email },
    }); // I log successful login.

    res.json({
      message: "Login successful.",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    }); // I return the token and safe user info.
  } catch (error) {
    await createAuditLog({
      action: "LOGIN_FAILED",
      outcome: "Failed",
      message: "Login failed due to a server error.",
      metadata: { error: error.message },
    }); // I log server-side login failure.

    res.status(500).json({
      message: "Login failed.",
      error: error.message,
    }); // I return server error.
  }
});

module.exports = router; // I export the auth routes so server.js can use them.
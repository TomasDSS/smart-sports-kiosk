const mongoose = require("mongoose"); // I use mongoose so MongoDB knows the shape of each audit log.

const auditLogSchema = new mongoose.Schema(
  {
    action: {
      type: String,
      required: true,
      trim: true,
    }, // I store what happened, like "LOGIN_SUCCESS" or "NFC_CHECK_IN".

    actorName: {
      type: String,
      default: "Public Kiosk",
      trim: true,
    }, // I store who did it; kiosk actions still get a name instead of being invisible.

    actorRole: {
      type: String,
      default: "kiosk",
      trim: true,
    }, // I store the role so staff/admin actions are separated clearly.

    actorId: {
      type: String,
      default: "",
    }, // I store the user ID when a logged-in staff/admin member performs the action.

    targetPlayerId: {
      type: String,
      default: "",
    }, // I store which player was affected, if the action involved a player.

    targetPlayerName: {
      type: String,
      default: "",
      trim: true,
    }, // I store the player name too, because reading only IDs is painful.

    method: {
      type: String,
      default: "",
      trim: true,
    }, // I store the check-in method or route method when useful.

    outcome: {
      type: String,
      enum: ["Success", "Blocked", "Failed"],
      default: "Success",
    }, // I show if the action worked, was blocked, or failed.

    message: {
      type: String,
      default: "",
      trim: true,
    }, // I store a readable explanation of what happened.

    metadata: {
      type: Object,
      default: {},
    }, // I keep extra detail here without making the schema massive.
  },
  { timestamps: true } // I automatically store createdAt and updatedAt.
);

module.exports = mongoose.model("AuditLog", auditLogSchema); // I export this so routes can create audit records.
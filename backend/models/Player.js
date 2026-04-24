const mongoose = require("mongoose"); // I use mongoose so MongoDB knows the shape of my data.

const attendanceSchema = new mongoose.Schema(
  {
    checkInTime: {
      type: Date,
      default: Date.now,
    }, // I save the exact time of check-in.

    method: {
      type: String,
      default: "Manual",
    }, // I save how the player checked in.

    notes: {
      type: String,
      default: "",
    }, // I save a small note for context.
  },
  { _id: true } // I let each attendance item have its own ID.
);

const paymentSchema = new mongoose.Schema(
  {
    amount: {
      type: Number,
      required: true,
    }, // Positive means top-up, negative means charge.

    type: {
      type: String,
      default: "Adjustment",
    }, // I store what kind of money action happened.

    note: {
      type: String,
      default: "",
    }, // I store a simple payment note.

    createdAt: {
      type: Date,
      default: Date.now,
    }, // I save when the payment happened.
  },
  { _id: true } // Each payment gets its own ID.
);

const smartAlertSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      default: "General",
    }, // Alert category, like Payment or Safeguarding.

    level: {
      type: String,
      default: "Low",
    }, // Alert seriousness.

    message: {
      type: String,
      default: "No major alerts at this time.",
    }, // The actual alert text.

    createdAt: {
      type: Date,
      default: Date.now,
    }, // When the alert was made.
  },
  { _id: true } // Each alert gets its own ID.
);

const playerSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true,
      trim: true,
    }, // Player name is required.

    dateOfBirth: {
      type: String,
      required: true,
    }, // DOB helps with identity fallback.

    phoneNumber: {
      type: String,
      default: "",
      trim: true,
    }, // Family lookup phone number.

    parentName: {
      type: String,
      default: "",
      trim: true,
    }, // Parent/guardian name.

    parentPhone: {
      type: String,
      default: "",
      trim: true,
    }, // Extra parent phone number.

    emergencyContact: {
      type: String,
      default: "",
      trim: true,
    }, // Emergency contact number.

    nfcId: {
      type: String,
      default: "",
      trim: true,
    }, // NFC tag/card ID.

    qrCodeId: {
      type: String,
      default: "",
      trim: true,
    }, // Unique QR code ID.

    faceProfileId: {
      type: String,
      default: "",
      trim: true,
    }, // Face prototype profile reference.

    balance: {
      type: Number,
      default: 0,
    }, // Player account balance.

    safeguardingNotes: {
      type: String,
      default: "",
    }, // Private safeguarding notes.

    safeguardingFlag: {
      type: Boolean,
      default: false,
    }, // Quick safeguarding warning flag.

    dataConsent: {
      type: Boolean,
      default: false,
    }, // Parent consent for storing data.

    nfcConsent: {
      type: Boolean,
      default: false,
    }, // Parent consent for NFC use.

    faceConsent: {
      type: Boolean,
      default: false,
    }, // Parent consent for Face ID prototype.

    consentTimestamp: {
      type: Date,
      default: null,
    }, // When consent was recorded.

    attendanceHistory: {
      type: [attendanceSchema],
      default: [],
    }, // All check-ins live here.

    paymentHistory: {
      type: [paymentSchema],
      default: [],
    }, // All payment actions live here.

    engagementStatus: {
      type: String,
      default: "Stable",
    }, // High, Stable, or At Risk.

    engagementScore: {
      type: Number,
      default: 50,
    }, // 0 to 100 engagement score.

    lastSmartSummary: {
      type: String,
      default: "No engagement summary generated yet.",
    }, // Human-readable smart summary.

    smartAlerts: {
      type: [smartAlertSchema],
      default: [],
    }, // Important: alerts are objects, not strings.
  },
  { timestamps: true } // MongoDB adds createdAt and updatedAt.
);

module.exports = mongoose.model("Player", playerSchema); // I export the Player model.
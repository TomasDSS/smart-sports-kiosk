const mongoose = require("mongoose"); // I use mongoose so MongoDB understands what a user account looks like.

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    }, // I store the user’s name so audit logs make sense later.

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    }, // I use email as the login ID because it is simple and standard.

    password: {
      type: String,
      required: true,
    }, // I store the hashed password here, never the plain one. no silly business.

    role: {
      type: String,
      enum: ["kiosk", "staff", "admin"],
      default: "staff",
    }, // I use roles so each user only gets the access they actually need.

    isActive: {
      type: Boolean,
      default: true,
    }, // I can disable accounts later without deleting history.
  },
  { timestamps: true } // I let MongoDB track when accounts were created or updated.
);

module.exports = mongoose.model("User", userSchema); // I export the model so auth routes can use it.
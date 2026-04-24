const express = require("express"); // I use express to create API routes.
const crypto = require("crypto"); // I use crypto for proper unique IDs.
const Player = require("../models/Player"); // I load the Player model.
const AuditLog = require("../models/AuditLog"); // I load the AuditLog model for traceability.
const { auth, authorize } = require("../middleware/auth"); // I use login and role protection.

const router = express.Router(); // I create a mini router for player routes.

function getActor(req) {
  return {
    actorName: req.user?.name || "Public Kiosk",
    actorRole: req.user?.role || "kiosk",
    actorId: req.user?.id ? String(req.user.id) : "",
  }; // I work out who triggered the route, even when it is just the kiosk.
}

async function createAuditLog(req, logData) {
  try {
    await AuditLog.create({
      ...getActor(req),
      ...logData,
    }); // I save a trace of the action with actor details.
  } catch (error) {
    console.log("Audit log failed:", error.message); // I do not crash the whole route if the log fails.
  }
}

function refreshSmartPlayerData(player) {
  const attendanceCount = player.attendanceHistory?.length || 0; // I count check-ins for a simple engagement baseline.
  const balance = Number(player.balance || 0); // I keep balance numeric so alerts behave properly.
  const alerts = []; // I build fresh alerts each time.

  let score = 50 + Math.min(attendanceCount * 8, 35); // I reward attendance but cap it so it stays realistic.
  if (balance < 0) score -= 10; // Negative balance adds some concern.
  if (player.safeguardingFlag) score -= 15; // Safeguarding flag adds extra caution.
  score = Math.max(0, Math.min(100, score)); // I keep score from 0 to 100.

  if (score >= 75) player.engagementStatus = "High"; // Strong score means high engagement.
  else if (score < 45) player.engagementStatus = "At Risk"; // Low score means follow-up may be needed.
  else player.engagementStatus = "Stable"; // Middle scores stay stable.

  player.engagementScore = score; // I save the score for dashboard/report use.

  if (player.engagementStatus === "High") {
    player.lastSmartSummary = "Player is showing strong engagement based on attendance and account indicators.";
  } else if (player.engagementStatus === "At Risk") {
    player.lastSmartSummary = "Player may need follow-up due to attendance, payment or safeguarding indicators.";
  } else {
    player.lastSmartSummary = "Player engagement is currently stable.";
  } // I store a readable explanation, not just a number.

  if (player.engagementStatus === "At Risk") {
    alerts.push({ type: "Attendance", level: "High", message: "Engagement score suggests follow-up may be needed." });
  } // I add attendance/engagement alert.

  if (balance < 0) {
    alerts.push({ type: "Payment", level: balance <= -5 ? "High" : "Medium", message: `Balance is negative (£${balance}).` });
  } // I add payment alert.

  if (player.safeguardingFlag) {
    alerts.push({ type: "Safeguarding", level: "High", message: "Safeguarding flag is active. Admin review may be required." });
  } // I add safeguarding alert.

  if (alerts.length === 0) {
    alerts.push({ type: "General", level: "Low", message: "No major alerts at this time." });
  } // I keep alerts useful even when nothing is wrong.

  player.smartAlerts = alerts; // I save the generated alerts.
}

async function checkInPlayer(req, player, method, notes) {
  player.attendanceHistory.push({
    method,
    notes,
    checkInTime: new Date(),
  }); // I add a new attendance record.

  refreshSmartPlayerData(player); // I refresh smart score and alerts after attendance changes.
  const updatedPlayer = await player.save(); // I save the updated player.

  await createAuditLog(req, {
    action: `${method.toUpperCase().replaceAll(" ", "_")}_CHECK_IN`,
    targetPlayerId: String(player._id),
    targetPlayerName: player.fullName,
    method,
    outcome: "Success",
    message: `${method} check-in completed.`,
  }); // I log the successful check-in.

  return updatedPlayer; // I return the saved player.
}

router.post("/", auth, authorize(["admin"]), async (req, res) => {
  try {
    const player = new Player({
      ...req.body,
      qrCodeId: req.body.qrCodeId || crypto.randomUUID(),
      faceProfileId: req.body.faceProfileId || crypto.randomUUID(),
      dataConsent: req.body.dataConsent || false,
      nfcConsent: req.body.nfcConsent || false,
      faceConsent: req.body.faceConsent || false,
      consentTimestamp: req.body.dataConsent ? new Date() : null,
    }); // I create a player with generated IDs and explicit consent fields.

    refreshSmartPlayerData(player); // I create initial engagement data.
    const savedPlayer = await player.save(); // I save the player.

    await createAuditLog(req, {
      action: "PLAYER_CREATED",
      targetPlayerId: String(savedPlayer._id),
      targetPlayerName: savedPlayer.fullName,
      outcome: "Success",
      message: "Player profile created by admin.",
      metadata: {
        dataConsent: savedPlayer.dataConsent,
        nfcConsent: savedPlayer.nfcConsent,
        faceConsent: savedPlayer.faceConsent,
      },
    }); // I log player creation and consent state.

    res.status(201).json(savedPlayer); // I return the new player.
  } catch (error) {
    await createAuditLog(req, {
      action: "PLAYER_CREATE_FAILED",
      outcome: "Failed",
      message: "Player creation failed.",
      metadata: { error: error.message },
    }); // I log failed creation.

    res.status(500).json({ message: "Error creating player", error: error.message }); // I return the error.
  }
});

router.get("/", auth, authorize(["admin", "staff"]), async (req, res) => {
  try {
    const players = await Player.find().sort({ createdAt: -1 }); // I load players for protected staff/admin screens.
    res.json(players); // I return player records.
  } catch (error) {
    res.status(500).json({ message: "Error fetching players", error: error.message }); // I return clear error.
  }
});

router.post("/check-in/nfc", async (req, res) => {
  try {
    const { nfcId } = req.body; // I collect NFC ID from tap/simulation.
    const player = await Player.findOne({ nfcId }); // I find the player linked to the NFC tag.

    if (!player) {
      await createAuditLog(req, {
        action: "NFC_CHECK_IN_FAILED",
        method: "NFC",
        outcome: "Failed",
        message: "No player found with this NFC ID.",
        metadata: { nfcId },
      }); // I log failed NFC lookup.

      return res.status(404).json({ message: "No player found with this NFC ID" }); // I return no-match error.
    }

    if (!player.nfcConsent) {
      await createAuditLog(req, {
        action: "NFC_CHECK_IN_BLOCKED",
        targetPlayerId: String(player._id),
        targetPlayerName: player.fullName,
        method: "NFC",
        outcome: "Blocked",
        message: "NFC check-in blocked because parental consent was not given.",
      }); // I log consent block.

      return res.status(403).json({ message: "NFC check-in blocked: parental consent not given" }); // I enforce consent.
    }

    const updatedPlayer = await checkInPlayer(req, player, "NFC", "Checked in using NFC tap"); // I perform NFC check-in.

    res.json({
      message: "NFC check-in successful",
      player: {
        fullName: updatedPlayer.fullName,
        engagementStatus: updatedPlayer.engagementStatus,
      },
    }); // I return safe public response.
  } catch (error) {
    await createAuditLog(req, {
      action: "NFC_CHECK_IN_FAILED",
      method: "NFC",
      outcome: "Failed",
      message: "NFC check-in failed due to server error.",
      metadata: { error: error.message },
    }); // I log server failure.

    res.status(500).json({ message: "NFC check-in failed", error: error.message }); // I return error.
  }
});

router.post("/check-in/face", async (req, res) => {
  try {
    const { playerId } = req.body; // I collect confirmed player ID from assisted Face ID.
    const player = await Player.findById(playerId); // I find the player.

    if (!player) {
      await createAuditLog(req, {
        action: "FACE_CHECK_IN_FAILED",
        method: "Face ID",
        outcome: "Failed",
        message: "Face ID failed because player was not found.",
        metadata: { playerId },
      }); // I log player-not-found.

      return res.status(404).json({ message: "Player not found" }); // I return error.
    }

    if (!player.faceConsent) {
      await createAuditLog(req, {
        action: "FACE_CHECK_IN_BLOCKED",
        targetPlayerId: String(player._id),
        targetPlayerName: player.fullName,
        method: "Face ID",
        outcome: "Blocked",
        message: "Face ID check-in blocked because parental consent was not given.",
      }); // I log consent block.

      return res.status(403).json({ message: "Face ID check-in blocked: parental consent not given" }); // I enforce consent.
    }

    const updatedPlayer = await checkInPlayer(req, player, "Face ID", "Checked in using assisted Face ID prototype"); // I perform Face ID check-in.

    res.json({
      message: "Face ID check-in successful",
      player: {
        fullName: updatedPlayer.fullName,
        engagementStatus: updatedPlayer.engagementStatus,
      },
    }); // I return safe response.
  } catch (error) {
    await createAuditLog(req, {
      action: "FACE_CHECK_IN_FAILED",
      method: "Face ID",
      outcome: "Failed",
      message: "Face ID check-in failed due to server error.",
      metadata: { error: error.message },
    }); // I log server failure.

    res.status(500).json({ message: "Face ID check-in failed", error: error.message }); // I return error.
  }
});

router.post("/check-in/qr", async (req, res) => {
  try {
    const { qrCodeId } = req.body; // I collect QR code ID.
    const player = await Player.findOne({ qrCodeId }); // I find matching player.

    if (!player) {
      await createAuditLog(req, {
        action: "QR_CHECK_IN_FAILED",
        method: "QR",
        outcome: "Failed",
        message: "No player found for this QR code.",
        metadata: { qrCodeId },
      }); // I log failed QR lookup.

      return res.status(404).json({ message: "No player found for this QR code" }); // I return error.
    }

    const updatedPlayer = await checkInPlayer(req, player, "QR", "Checked in using QR code"); // I perform QR check-in.

    res.json({
      message: "QR check-in successful",
      player: {
        fullName: updatedPlayer.fullName,
        engagementStatus: updatedPlayer.engagementStatus,
      },
    }); // I return safe response.
  } catch (error) {
    await createAuditLog(req, {
      action: "QR_CHECK_IN_FAILED",
      method: "QR",
      outcome: "Failed",
      message: "QR check-in failed due to server error.",
      metadata: { error: error.message },
    }); // I log server failure.

    res.status(500).json({ message: "QR check-in failed", error: error.message }); // I return error.
  }
});

router.put("/:id/consent", auth, authorize(["admin"]), async (req, res) => {
  try {
    const { dataConsent, nfcConsent, faceConsent } = req.body; // I collect consent updates.
    const player = await Player.findById(req.params.id); // I find the player.

    if (!player) {
      return res.status(404).json({ message: "Player not found" }); // I stop if no player exists.
    }

    const before = {
      dataConsent: player.dataConsent,
      nfcConsent: player.nfcConsent,
      faceConsent: player.faceConsent,
    }; // I save old consent values for audit evidence.

    if (typeof dataConsent === "boolean") player.dataConsent = dataConsent; // I update data consent only if sent.
    if (typeof nfcConsent === "boolean") player.nfcConsent = nfcConsent; // I update NFC consent only if sent.
    if (typeof faceConsent === "boolean") player.faceConsent = faceConsent; // I update face consent only if sent.
    player.consentTimestamp = new Date(); // I timestamp the latest consent decision.

    refreshSmartPlayerData(player); // I refresh alerts after consent updates.
    const updatedPlayer = await player.save(); // I save the player.

    await createAuditLog(req, {
      action: "CONSENT_UPDATED",
      targetPlayerId: String(player._id),
      targetPlayerName: player.fullName,
      outcome: "Success",
      message: "Consent settings updated by admin.",
      metadata: {
        before,
        after: {
          dataConsent: updatedPlayer.dataConsent,
          nfcConsent: updatedPlayer.nfcConsent,
          faceConsent: updatedPlayer.faceConsent,
        },
      },
    }); // I log consent changes with before/after values.

    res.json({ message: "Consent updated successfully", player: updatedPlayer }); // I return updated record.
  } catch (error) {
    await createAuditLog(req, {
      action: "CONSENT_UPDATE_FAILED",
      outcome: "Failed",
      message: "Consent update failed.",
      metadata: { error: error.message },
    }); // I log failed consent update.

    res.status(500).json({ message: "Consent update failed", error: error.message }); // I return error.
  }
});

router.get("/audit/logs", auth, authorize(["admin"]), async (req, res) => {
  try {
    const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(100); // I load the latest 100 audit logs for admin review.
    res.json(logs); // I return the logs.
  } catch (error) {
    res.status(500).json({ message: "Failed to load audit logs", error: error.message }); // I return audit load error.
  }
});

module.exports = router; // I export the router so server.js can use it.
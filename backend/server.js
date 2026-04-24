const express = require("express"); // I use express to build the API server.
const mongoose = require("mongoose"); // I use mongoose to connect to MongoDB.
const cors = require("cors"); // I use cors so the React frontend can talk to this backend.
require("dotenv").config(); // I load secret settings from the .env file.

const playerRoutes = require("./routes/playerRoutes"); // I load all player-related routes.
const authRoutes = require("./routes/authRoutes"); // I load login/register routes.

const app = express(); // I create the express app.

app.use(cors()); // I allow frontend requests during development.
app.use(express.json()); // I let the server read JSON request bodies.

app.get("/", (req, res) => {
  res.send("Smart Kiosk API is running"); // I keep a simple test route to prove the backend is alive.
});

app.use("/api/auth", authRoutes); // I mount auth routes under /api/auth.
app.use("/api/players", playerRoutes); // I mount player routes under /api/players.

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB connected")) // I confirm the database connection worked.
  .catch((error) => console.log("MongoDB error:", error.message)); // I show database errors clearly.

const PORT = process.env.PORT || 5000; // I use the env port or fallback to 5000.

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`); // I confirm the server is running.
});
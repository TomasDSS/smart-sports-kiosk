Setup and Install Section
This system is designed to be demonstrated locally using two terminals (frontend and backend).

Download the project or clone from GitHub
Open two terminals preferably in command prompt


Terminal 1 Backend
copy and paste this :
cd backend
npm install
npm run dev

Terminal 2 Frontend
copy and paste this :
cd frontend
npm install
npm run dev

AND THEN OPEN IN BROWSER:
http://localhost:5173

Login Details
Email: admin@test.com
Password: Admin123!

⚠️ Note
MongoDB must be running (local or Atlas)
All data is demo/test data
NFC and Face ID are simulated

COMPLETE







Smart Sports Kiosk System
Overview

This project is a tablet-first kiosk system designed for grassroots sports clubs. It enables fast, secure player check-in while supporting safeguarding, consent management, and operational tracking.

The system is built as a full-stack web application with a React frontend and Node.js + Express backend connected to MongoDB.

Key Features
Authentication & Security
JWT-based login system
Role-based access control (Admin / Staff / Public Kiosk)
Protected API routes
Token expiration for security


Player Management

Create and manage player profiles
Store key fields:
Name
Date of Birth
Parent details
Emergency contact
NFC ID
Consent tracking:
Data consent
NFC consent
Face ID consent


Check-in System


QR Check-in
Public kiosk input
Fast and simple

NFC Check-in
Simulated NFC input
Blocks check-in if consent not given

Face ID (Prototype)
Camera-assisted identification
Staff confirms identity manually
Designed for safeguarding, not autonomous recognition

Smart System (AI-style logic)
Engagement score (0–100)
Engagement status:
High
Stable
At Risk
Smart alerts:
Attendance issues
Payment concerns
Safeguarding flags



Audit Logging (High-value feature)

Tracks:

Login events
Player creation
Check-ins
Blocked actions (e.g. consent violations)

Each log includes:

Action
Actor (user or kiosk)
Outcome (Success / Blocked / Failed)
Timestamp


Accessibility
Standard theme
High contrast mode (WCAG-style)
Low light mode
Keyboard focus visibility
Avoids colour-only information


Tech Stack

Frontend:

React (Vite)
CSS (custom styling)

Backend:

Node.js
Express.js
MongoDB (Mongoose)

Other:

JWT authentication
REST API architecture
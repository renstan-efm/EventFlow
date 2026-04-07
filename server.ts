import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize Firebase Admin
const adminApp = initializeApp();
const adminDb = getFirestore(adminApp);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  // Mock SMS PIN verification for now
  app.post("/api/verify-pin", (req, res) => {
    const { mobile, pin } = req.body;
    // In a real app, we'd check against a DB or SMS provider
    if (pin === "1234") {
      res.json({ success: true, message: "PIN verified successfully" });
    } else {
      res.status(400).json({ success: false, message: "Invalid PIN" });
    }
  });

  // Attendee login PIN verification
  app.post("/api/verify-attendee-pin", async (req, res) => {
    try {
      const { attendeeId, pin } = req.body;
      if (!attendeeId || !pin) {
        return res.status(400).json({ success: false, message: "Missing attendeeId or pin" });
      }

      const attendeeDoc = await adminDb.collection("attendees").doc(attendeeId).get();
      if (!attendeeDoc.exists) {
        return res.status(404).json({ success: false, message: "Attendee not found" });
      }

      const attendeeData = attendeeDoc.data();
      const storedPin = attendeeData?.loginPin;
      const pinExpiry = attendeeData?.pinExpiry;

      // Check if PIN matches and hasn't expired
      if (storedPin !== pin || !pinExpiry || pinExpiry < Date.now()) {
        return res.status(400).json({ success: false, message: "Invalid or expired PIN" });
      }

      // Clear the PIN after successful verification
      await adminDb.collection("attendees").doc(attendeeId).update({
        loginPin: null,
        pinExpiry: null
      });

      res.json({ success: true, message: "PIN verified successfully" });
    } catch (error) {
      console.error("PIN verification error:", error);
      res.status(500).json({ success: false, message: "Server error" });
    }
  });

  // CSV Export for event registrations
  app.get("/api/export-registrations/:eventId", (req, res) => {
    const { eventId } = req.params;
    // This would fetch from Firestore and generate a CSV
    // For now, returning a mock CSV
    const csvContent = "Name,Surname,Mobile,Church,Capacity,Status\nJohn,Doe,0123456789,Grace Church,Leader,checked-in";
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", `attachment; filename=registrations-${eventId}.csv`);
    res.send(csvContent);
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();

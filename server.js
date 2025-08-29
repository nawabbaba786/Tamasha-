// server.js
const express = require("express");
const fetch = require("node-fetch");
const bodyParser = require("body-parser");

const app = express();
app.use(bodyParser.json());
app.use(express.static(".")); // index.html serve karega

// Session store (simple memory)
let sessions = {};

// ✅ OTP bhejne ka endpoint
app.post("/send-otp", async (req, res) => {
  const { msisdn } = req.body; // user ka number
  try {
    const response = await fetch("https://selfcare-msa-prod.jazz.com.pk/onboarding/loginbyotp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ msisdn })
    });

    const data = await response.json();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: "OTP bhejne mein masla aa gaya", details: err.message });
  }
});

// ✅ OTP verify + token save
app.post("/verify-otp", async (req, res) => {
  const { msisdn, otp } = req.body;
  try {
    const response = await fetch("https://selfcare-msa-prod.jazz.com.pk/onboarding/authenticateuser", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ msisdn, otp })
    });

    const data = await response.json();

    if (data && data.token) {
      sessions[msisdn] = data.token; // token save kar diya
    }

    res.json(data);
  } catch (err) {
    res.status(500).json({ error: "OTP verify karte waqt masla", details: err.message });
  }
});

// ✅ Offer (package) activate
app.post("/activate-offer", async (req, res) => {
  const { msisdn, offerId } = req.body;
  const token = sessions[msisdn];

  if (!token) {
    return res.status(401).json({ error: "Pehle login karo (OTP verify karo)" });
  }

  try {
    const response = await fetch("https://selfcare-msa-prod.jazz.com.pk/offers_service/subunsuboffer", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify({ offerId })
    });

    const data = await response.json();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: "Offer activate karte waqt masla", details: err.message });
  }
});

// ✅ Server start
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server chal raha hai port ${PORT} par`);
});
const axios = require("axios");

// ─── Serverless handler for Monday.com webhooks ──────────────────
module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { event, challenge } = req.body || {};

  // Monday sends a challenge on webhook creation — echo it back
  if (challenge) {
    console.log("Received challenge:", challenge);
    return res.json({ challenge });
  }

  if (!event) {
    return res.status(400).json({ error: "No event payload" });
  }

  console.log("Received event:", JSON.stringify(event, null, 2));

  try {
    const message = buildDiscordMessage(event);
    if (message) {
      await postToDiscord(message);
      console.log("Posted to Discord successfully");
    }
    res.status(200).json({ ok: true });
  } catch (err) {
    console.error("Error processing webhook:", err.message);
    res.status(500).json({ error: "Internal error" });
  }
};

// ─── Build Discord embed from Monday event ───────────────────────
function buildDiscordMessage(event) {
  const { type, pulseId, pulseName, boardId, columnTitle, value, previousValue, userId } = event;

  // Status change event
  if (type === "update_column_value" || columnTitle) {
    return {
      embeds: [
        {
          title: "Status Changed",
          color: 0xf59e0b,
          fields: [
            { name: "Item", value: pulseName || `#${pulseId}`, inline: true },
            { name: "Column", value: columnTitle || "Unknown", inline: true },
            { name: "Board ID", value: String(boardId), inline: true },
            { name: "Previous", value: formatValue(previousValue) || "\u2014", inline: true },
            { name: "New", value: formatValue(value) || "\u2014", inline: true },
          ],
          timestamp: new Date().toISOString(),
          footer: { text: `User ID: ${userId || "unknown"}` },
        },
      ],
    };
  }

  // New item created event
  if (type === "create_pulse") {
    return {
      embeds: [
        {
          title: "New Item Created",
          color: 0x10b981,
          fields: [
            { name: "Item", value: pulseName || `#${pulseId}`, inline: true },
            { name: "Board ID", value: String(boardId), inline: true },
          ],
          timestamp: new Date().toISOString(),
          footer: { text: `Created by User ID: ${userId || "unknown"}` },
        },
      ],
    };
  }

  // Fallback
  return {
    embeds: [
      {
        title: `Monday Event: ${type || "unknown"}`,
        color: 0x6366f1,
        description: `Item: ${pulseName || pulseId || "unknown"}\nBoard: ${boardId || "unknown"}`,
        timestamp: new Date().toISOString(),
      },
    ],
  };
}

// ─── Helpers ─────────────────────────────────────────────────────
function formatValue(val) {
  if (!val) return null;
  if (typeof val === "string") return val;
  if (val.label) return typeof val.label === "string" ? val.label : val.label.text;
  if (val.text) return val.text;
  return JSON.stringify(val);
}

async function postToDiscord(payload) {
  const url = process.env.DISCORD_WEBHOOK_URL;
  if (!url) {
    console.warn("DISCORD_WEBHOOK_URL not set — skipping post");
    return;
  }
  await axios.post(url, payload, {
    headers: { "Content-Type": "application/json" },
  });
}

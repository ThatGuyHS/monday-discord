// Local server that runs the same handlers Vercel does.
const http = require("http");

const routes = {
  "/": require("./index"),
  "/api": require("./api/index"),
  "/api/webhook": require("./api/webhook"),
};

const server = http.createServer(async (req, res) => {
  // The two response helpers the handlers use on Vercel
  res.status = (code) => {
    res.statusCode = code;
    return res;
  };
  res.json = (body) => {
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify(body));
  };

  const handler = routes[new URL(req.url, "http://localhost").pathname];
  if (!handler) return res.status(404).json({ error: "Not found" });

  let raw = "";
  for await (const chunk of req) raw += chunk;
  try {
    req.body = raw ? JSON.parse(raw) : {};
  } catch {
    return res.status(400).json({ error: "Invalid JSON" });
  }
  return handler(req, res);
});

if (require.main === module) {
  const port = process.env.PORT || 3000;
  server.listen(port, () => {
    console.log(`Listening on http://localhost:${port}`);
    console.log(`Discord webhook: ${process.env.DISCORD_WEBHOOK_URL ? "configured" : "NOT SET"}`);
  });
}

module.exports = server;

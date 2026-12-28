const test = require("node:test");
const assert = require("node:assert");
const http = require("node:http");
const app = require("../local-dev");

const listen = (server) =>
  new Promise((done) => server.listen(0, "127.0.0.1", () => done(`http://127.0.0.1:${server.address().port}`)));

let base, discord, sent = [], discordStatus = 204;

test.before(async () => {
  discord = http.createServer(async (req, res) => {
    let raw = "";
    for await (const chunk of req) raw += chunk;
    sent.push(JSON.parse(raw));
    res.statusCode = discordStatus;
    res.end();
  });
  process.env.DISCORD_WEBHOOK_URL = await listen(discord);
  base = await listen(app);
});
test.beforeEach(() => { sent = []; discordStatus = 204; });
test.after(() => { app.close(); discord.close(); });

const post = (body) =>
  fetch(`${base}/api/webhook`, { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) });
const fields = () => Object.fromEntries(sent[0].embeds[0].fields.map((f) => [f.name, f.value]));

// Payload shapes follow https://developer.monday.com/api-reference/reference/webhooks
const status = (text) => ({ label: { index: 3, text, style: { color: "#0086c0" } }, post_id: null });

test("echoes the challenge Monday sends when a webhook is created", async () => {
  const res = await post({ challenge: "abc" });
  assert.deepEqual(await res.json(), { challenge: "abc" });
  assert.equal(sent.length, 0);
});

test("posts a status change with the label text", async () => {
  const res = await post({
    event: {
      type: "update_column_value", boardId: 1, pulseId: 2, pulseName: "Fix login",
      columnTitle: "Status", value: status("Done"), previousValue: status("Working on it"), userId: 3,
    },
  });
  assert.equal(res.status, 200);
  assert.deepEqual(fields(), {
    Item: "Fix login", Column: "Status", "Board ID": "1", Previous: "Working on it", New: "Done",
  });
});

test("shows a dash when there was no previous value", async () => {
  await post({ event: { type: "update_column_value", boardId: 1, columnTitle: "Status", value: status("Done"), previousValue: null } });
  assert.equal(fields().Previous, "\u2014");
});

test("posts a new item", async () => {
  await post({ event: { type: "create_pulse", boardId: 1, pulseId: 2, pulseName: "New task" } });
  assert.equal(sent[0].embeds[0].title, "New Item Created");
  assert.equal(fields().Item, "New task");
});

test("rejects requests that are not webhook events", async () => {
  assert.equal((await fetch(`${base}/api/webhook`)).status, 405);
  assert.equal((await post({})).status, 400);
  assert.equal((await post("not json")).status, 400);
  assert.equal((await fetch(`${base}/nope`)).status, 404);
});

test("answers 500 when Discord refuses the message", async () => {
  discordStatus = 400;
  const res = await post({ event: { type: "create_pulse", boardId: 1, pulseName: "New task" } });
  assert.equal(res.status, 500);
});

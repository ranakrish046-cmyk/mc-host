"use strict";

const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const mineflayer = require("mineflayer");

const app = express();
const server = http.createServer(app);
const io = new Server(server);
const PORT = Number(process.env.PORT || 10000);
const PANEL_PASSWORD = process.env.PANEL_PASSWORD;
const DEFAULT_HOST = process.env.MC_HOST || "team-10.playmc.world";
const DEFAULT_PORT = Number(process.env.MC_PORT || 25565);
const DEFAULT_USERNAME = process.env.BOT_USERNAME || "PGNR_Bot";

if (!PANEL_PASSWORD || PANEL_PASSWORD.length < 12) {
  console.error("Set PANEL_PASSWORD to a strong password of at least 12 characters.");
  process.exit(1);
}

app.use(express.json({ limit: "10kb" }));

// Simple HTTP Basic Authentication protects both the panel and its API.
app.use((req, res, next) => {
  const header = req.headers.authorization || "";
  const [scheme, encoded] = header.split(" ");
  if (scheme === "Basic" && encoded) {
    let decoded = "";
    try { decoded = Buffer.from(encoded, "base64").toString("utf8"); } catch {}
    const separator = decoded.indexOf(":");
    const password = separator >= 0 ? decoded.slice(separator + 1) : "";
    if (password && password === PANEL_PASSWORD) return next();
  }
  res.set("WWW-Authenticate", 'Basic realm="Minecraft Bot Panel"');
  return res.status(401).send("Authentication required");
});

app.use(express.static("public"));

let bot = null;
let state = "disconnected";
let lastError = "";
let logs = [];

function addLog(type, message) {
  const entry = { time: new Date().toISOString(), type, message: String(message).slice(0, 500) };
  logs.push(entry);
  if (logs.length > 100) logs.shift();
  io.emit("log", entry);
}
function setState(next) {
  state = next;
  io.emit("status", status());
}
function status() {
  return {
    state,
    username: bot?.username || DEFAULT_USERNAME,
    host: DEFAULT_HOST,
    port: DEFAULT_PORT,
    health: bot?.health ?? null,
    food: bot?.food ?? null,
    dimension: bot?.game?.dimension || null,
    lastError
  };
}

app.get("/api/status", (_req, res) => res.json(status()));
app.get("/api/logs", (_req, res) => res.json(logs));

app.post("/api/connect", (_req, res) => {
  if (bot && ["connecting", "online"].includes(state)) {
    return res.status(409).json({ error: "Bot is already connecting or online." });
  }

  lastError = "";
  const username = String(process.env.BOT_USERNAME || DEFAULT_USERNAME).slice(0, 16);
  addLog("system", `Connecting to ${DEFAULT_HOST}:${DEFAULT_PORT} as ${username}...`);
  setState("connecting");

  try {
    bot = mineflayer.createBot({
      host: DEFAULT_HOST,
      port: DEFAULT_PORT,
      username,
      // Leave version automatic. For online-mode servers, configure supported
      // Microsoft authentication separately; never put account passwords here.
      auth: process.env.MC_AUTH || "offline",
      hideErrors: false
    });

    bot.once("login", () => {
      addLog("success", `Logged in as ${bot.username}.`);
      setState("online");
    });
    bot.on("spawn", () => addLog("success", "Bot spawned in the world."));
    bot.on("message", (jsonMsg) => addLog("chat", jsonMsg.toString()));
    bot.on("kicked", (reason) => {
      addLog("warning", `Kicked: ${String(reason)}`);
    });
    bot.on("error", (err) => {
      lastError = err.message || String(err);
      addLog("error", lastError);
      setState("error");
    });
    bot.on("end", (reason) => {
      addLog("warning", `Connection ended: ${reason || "connection closed"}`);
      bot = null;
      setState("disconnected");
    });
  } catch (err) {
    lastError = err.message || String(err);
    addLog("error", lastError);
    bot = null;
    setState("error");
  }

  res.json({ ok: true, message: "Connection attempt started." });
});

app.post("/api/disconnect", (_req, res) => {
  if (bot) {
    const current = bot;
    bot = null;
    try { current.quit("Disconnected from web panel"); } catch {}
  }
  addLog("system", "Disconnect requested from panel.");
  setState("disconnected");
  res.json({ ok: true });
});

app.post("/api/chat", (req, res) => {
  const message = typeof req.body?.message === "string" ? req.body.message.trim() : "";
  if (!bot || state !== "online") return res.status(409).json({ error: "Bot is not online." });
  if (!message || message.length > 200) return res.status(400).json({ error: "Message must be 1–200 characters." });
  if (message.startsWith("/")) return res.status(400).json({ error: "Slash commands are disabled in this panel." });
  bot.chat(message);
  addLog("sent", `${bot.username}: ${message}`);
  res.json({ ok: true });
});

io.on("connection", (socket) => {
  socket.emit("status", status());
  socket.emit("history", logs);
});

app.get("/health", (_req, res) => res.json({ ok: true }));

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Panel listening on ${PORT}`);
});

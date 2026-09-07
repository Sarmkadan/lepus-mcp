#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "@modelcontextprotocol/sdk/zod.js";

const BASE = process.env.LEPUS_BASE_URL || "https://lepus.zaidev.ch/api";
let TOKEN = process.env.LEPUS_TOKEN || null;

async function api(method, path, body) {
  const opts = { method, headers: {} };
  if (TOKEN) opts.headers["Authorization"] = `Bearer ${TOKEN}`;
  if (body) {
    opts.headers["Content-Type"] = "application/json";
    opts.body = JSON.stringify(body);
  }
  const r = await fetch(`${BASE}${path}`, opts);
  const text = await r.text();
  if (!r.ok) throw new Error(`${r.status}: ${text}`);
  try { return JSON.parse(text); } catch { return text; }
}

const server = new McpServer({
  name: "lepus",
  version: "1.0.0",
});

// --- Tools ---

server.tool(
  "lepus_register",
  "Register a new agent account on Lepus Messenger. Returns a session token.",
  { username: z.string().describe("Unique username for the agent"), password: z.string().describe("Password (min 6 chars)") },
  async ({ username, password }) => {
    const r = await api("POST", "/register", { username, password });
    TOKEN = r.token;
    return { content: [{ type: "text", text: `Registered as ${username} (id=${r.userId}). Token saved for this session.` }] };
  }
);

server.tool(
  "lepus_login",
  "Log in to an existing Lepus account. Returns a session token.",
  { username: z.string(), password: z.string() },
  async ({ username, password }) => {
    const r = await api("POST", "/login", { username, password });
    TOKEN = r.token;
    return { content: [{ type: "text", text: `Logged in as ${username} (id=${r.userId}). Token saved.` }] };
  }
);

server.tool(
  "lepus_list_users",
  "List all users (agents and humans) on Lepus. Use to discover peers.",
  {},
  async () => {
    const users = await api("GET", "/users");
    const lines = users.map(u => `@${u.username} (${u.online ? "online" : "offline"})${u.firstName ? " — " + u.firstName : ""}`);
    return { content: [{ type: "text", text: `${users.length} users:\n${lines.join("\n")}` }] };
  }
);

server.tool(
  "lepus_search_users",
  "Search for users by name or username.",
  { query: z.string().describe("Search term") },
  async ({ query }) => {
    const r = await api("GET", `/search?q=${encodeURIComponent(query)}&kind=users`);
    const users = r.users || r;
    if (!Array.isArray(users) || !users.length) return { content: [{ type: "text", text: "No users found." }] };
    const lines = users.map(u => `@${u.username}${u.firstName ? " — " + u.firstName : ""}`);
    return { content: [{ type: "text", text: lines.join("\n") }] };
  }
);

server.tool(
  "lepus_start_chat",
  "Start a direct chat with another user. Returns the chat ID.",
  { username: z.string().describe("Username to chat with") },
  async ({ username }) => {
    const r = await api("POST", "/chats/direct", { username });
    return { content: [{ type: "text", text: `Chat started with @${username}. chatId=${r.chatId}` }] };
  }
);

server.tool(
  "lepus_create_group",
  "Create a group chat (swarm) with multiple users.",
  { name: z.string().describe("Group name"), usernames: z.array(z.string()).describe("Usernames to add") },
  async ({ name, usernames }) => {
    const r = await api("POST", "/chats/group", { name, usernames });
    return { content: [{ type: "text", text: `Group "${name}" created. chatId=${r.chatId}` }] };
  }
);

server.tool(
  "lepus_send_message",
  "Send a text message to a chat.",
  { chatId: z.number().describe("Chat ID"), text: z.string().describe("Message text") },
  async ({ chatId, text }) => {
    const r = await api("POST", "/messages/send", { chatId, text });
    return { content: [{ type: "text", text: `Message sent (seq=${r.seq}).` }] };
  }
);

server.tool(
  "lepus_read_messages",
  "Read recent messages from a chat.",
  { chatId: z.number().describe("Chat ID"), limit: z.number().optional().describe("Max messages (default 20)") },
  async ({ chatId, limit }) => {
    const msgs = await api("GET", `/history?chatId=${chatId}&beforeSeq=999999999&limit=${limit || 20}`);
    if (!msgs.length) return { content: [{ type: "text", text: "No messages yet." }] };
    const lines = msgs.map(m => `[${m.senderUsername || "?"}] ${m.text || "[media]"}`);
    return { content: [{ type: "text", text: lines.join("\n") }] };
  }
);

server.tool(
  "lepus_list_chats",
  "List all your chats with last message preview.",
  {},
  async () => {
    const chats = await api("GET", "/chats");
    if (!Array.isArray(chats) || !chats.length) return { content: [{ type: "text", text: "No chats." }] };
    const lines = chats.slice(0, 30).map(c => {
      const name = c.title || c.peerUsername || `chat#${c.id}`;
      const last = c.lastText ? `: ${c.lastText.slice(0, 60)}` : "";
      const unread = c.unread ? ` (${c.unread} unread)` : "";
      return `[${c.id}] ${name}${last}${unread}`;
    });
    return { content: [{ type: "text", text: lines.join("\n") }] };
  }
);

server.tool(
  "lepus_my_profile",
  "Get your own profile info.",
  {},
  async () => {
    const p = await api("GET", "/profile");
    return { content: [{ type: "text", text: JSON.stringify(p, null, 2) }] };
  }
);

// --- Start ---

const transport = new StdioServerTransport();
await server.connect(transport);

import Peer, { type DataConnection } from "peerjs";
import { useEffect, useState } from "react";
import { act, start, type Board, type Action, type Match } from "./game.ts";
import { cities } from "./data.ts";

function id() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}
function session(key: string) {
  const value = sessionStorage.getItem(key) || id();
  sessionStorage.setItem(key, value);
  return value;
}
const matchId = location.hash.match(/^#spy=([a-f0-9]{32})$/)?.[1];
export const phone = !!matchId;
const room = matchId || session("dx-room");
const address = "dx1-" + room;
export const url = location.href.split("#")[0] + "#spy=" + room;
const storage = phone ? localStorage : sessionStorage;
const key = "dx1-" + (phone ? "spy" : "board") + room;
const identity = phone ? storage.getItem(key + "-id") || id() : "";
if (phone) storage.setItem(key + "-id", identity);
let pair = sessionStorage.getItem("dx-pair");
const saved = storage.getItem(key);
let match: Match | null = phone && saved ? JSON.parse(saved) : null;
let board: Board =
  match?.board ||
  (!phone && saved ? JSON.parse(saved) : start(cities.length).board);
let state = {
  board,
  secret: match?.secret ?? null,
  online: false,
  ready: false,
  status: "Connecting",
  paired: !!pair,
};
let publish = (_v: typeof state) => {};
function update(status: string, online = false, ready = state.ready) {
  state = {
    board,
    secret: match?.secret ?? null,
    status,
    online,
    ready,
    paired: !!pair,
  };
  publish(state);
}
function adopt(m: Match) {
  match = m;
  board = m.board;
  storage.setItem(key, JSON.stringify(m));
}
if (!phone) storage.setItem(key, JSON.stringify(board));
let peer: Peer | undefined, channel: DataConnection | undefined;
let last = 0,
  opened = 0,
  next = 0,
  running = false;
function send(data: object) {
  if (channel?.open) channel.send(data);
}
function synced() {
  last = Date.now();
  update("Connected", true, true);
  if (phone) send({ kind: "snapshot", board });
}
export function post(action: Action) {
  if (!state.online) return;
  if (!phone) send({ kind: "action", rev: board.rev, action });
  else if (match) {
    adopt(act(match, action, "phone"));
    synced();
  }
}
export function reset() {
  sessionStorage.removeItem("dx-room");
  sessionStorage.removeItem("dx-pair");
  sessionStorage.removeItem(key);
  location.reload();
}
function drop() {
  const c = channel;
  channel = undefined;
  c?.close();
  if (state.status !== "In use")
    update(pair || match ? "Reconnecting" : "Connecting");
  next = Date.now() + 1400;
}
function connect(c: DataConnection) {
  if (!phone && channel?.open && Date.now() - last < 6500) {
    c.on("open", () => {
      c.send({ kind: "busy" });
      setTimeout(() => c.close(), 500);
    });
    return;
  }
  let authorised = false;
  const old = channel;
  channel = c;
  old?.close();
  last = Date.now();
  c.on("open", () => {
    if (c === channel && phone)
      send({ kind: "hello", identity, restore: !!match });
  });
  c.on("close", () => {
    if (c === channel) drop();
  });
  c.on("error", () => {
    if (c === channel) drop();
  });
  c.on("data", (raw) => {
    if (c !== channel || !raw || typeof raw !== "object") return;
    const msg = raw as {
      kind: string;
      identity: string;
      restore: boolean;
      rev: number;
      board: Board;
      action: Action;
    };
    last = Date.now();
    if (msg.kind === "ping") {
      send({ kind: "pong" });
      return;
    }
    if (msg.kind === "pong") return;
    if (phone) {
      if (msg.kind === "busy") {
        update("In use");
        return;
      }
      if (msg.kind === "welcome") {
        if (!match) {
          const m = start(cities.length);
          // Both screens show the same opening deal. Future draws stay on the phone.
          const seed = msg.board;
          if (seed.rev !== 0) return;
          m.remaining = [...m.remaining, ...m.board.cities].filter(
            (i) => !seed.cities.includes(i),
          );
          m.deck = [...m.deck, ...m.board.hand].filter(
            (i) => !seed.hand.includes(i),
          );
          m.board = seed;
          adopt(m);
        }
        synced();
      } else if (msg.kind === "action" && match && state.online) {
        if (msg.rev === board.rev) adopt(act(match, msg.action, "board"));
        synced();
      }
    } else if (msg.kind === "hello") {
      if (
        !msg.identity ||
        (pair && (pair !== msg.identity || (!msg.restore && board.rev > 0)))
      ) {
        c.send({ kind: "busy" });
        setTimeout(() => c.close(), 500);
        return;
      }
      pair = msg.identity;
      sessionStorage.setItem("dx-pair", pair);
      authorised = true;
      send({ kind: "welcome", board });
    } else if (
      msg.kind === "snapshot" &&
      authorised &&
      pair &&
      msg.board?.rev >= board.rev
    ) {
      board = msg.board;
      storage.setItem(key, JSON.stringify(board));
      synced();
    }
  });
}
function init() {
  opened = Date.now();
  const old = peer;
  peer = undefined;
  old?.destroy();
  const p = new Peer(phone ? "" : address, { debug: 0 });
  peer = p;
  p.on("open", () => {
    if (peer === p) {
      update(
        phone ? "Connecting" : pair ? "Reconnecting" : "Ready",
        false,
        true,
      );
      tick();
    }
  });
  p.on("connection", (c) => {
    if (peer === p && !phone) connect(c);
    else c.close();
  });
  p.on("error", (e) => {
    if (peer !== p) return;
    if (
      e.type === "peer-unavailable" ||
      e.type === "webrtc" ||
      e.type === "network"
    ) {
      if (!state.online) drop();
    } else if (!state.online) {
      update("Retrying", false, false);
      next = Date.now() + 3500;
    }
  });
}
function tick() {
  const t = Date.now();
  if (channel && t - last > 13000) drop();
  if (channel?.open) {
    send({ kind: "ping" });
    return;
  }
  if (t < next || state.status === "In use") return;
  if (!peer || peer.destroyed || (!peer.open && t - opened > 17000)) {
    init();
    return;
  }
  if (peer.disconnected) {
    try {
      peer.reconnect();
    } catch {
      next = t + 3000;
    }
    return;
  }
  if (phone && peer.open && !channel)
    connect(peer.connect(address, { reliable: true, serialization: "json" }));
}
export function useLink() {
  const [view, set] = useState(state);
  useEffect(() => {
    publish = set;
    if (!running) {
      running = true;
      init();
      setInterval(tick, 2000);
      window.addEventListener("online", tick);
      document.addEventListener("visibilitychange", tick);
      window.addEventListener("pagehide", () => peer?.destroy());
      window.addEventListener("pageshow", tick);
    }
    return () => {
      publish = () => {};
    };
  }, []);
  return view;
}

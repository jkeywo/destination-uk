import Peer, { type DataConnection } from "peerjs";
import { useEffect, useState } from "react";
import {
  act,
  start,
  automate,
  fromDeal,
  type Board,
  type Action,
  type Match,
} from "./game.ts";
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
const autoKey = key + "-auto";
let auto = !phone && !!storage.getItem(autoKey);
const saved = storage.getItem(auto ? autoKey : key);
let match: Match | null = (phone || auto) && saved ? JSON.parse(saved) : null;
let board: Board =
  match?.board ||
  (!phone && saved ? JSON.parse(saved) : start(cities.length).board);
let state = {
  board,
  secret: match?.secret ?? null,
  auto,
  online: auto,
  ready: false,
  status: "Connecting",
  paired: !!pair,
};
let publish = (_v: typeof state) => {};
function update(status: string, online = false, ready = state.ready) {
  state = {
    auto,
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
  storage.setItem(auto ? autoKey : key, JSON.stringify(m));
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
export function startAuto() {
  if (phone || auto || pair || board.rev !== 0) return;
  auto = true;
  const old = peer;
  peer = undefined;
  channel = undefined;
  old?.destroy();
  adopt(automate(fromDeal(cities.length, board)));
  synced();
}
export function post(action: Action) {
  if (!state.online) return;
  if (auto && match) {
    adopt(automate(act(match, action, "board")));
    synced();
    return;
  }
  if (!phone) send({ kind: "action", rev: board.rev, action });
  else if (match) {
    adopt(act(match, action, "phone"));
    synced();
  }
}
export function reset() {
  sessionStorage.removeItem(autoKey);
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
function activate(c: DataConnection) {
  const old = channel;
  channel = c;
  if (old?.open && !phone) {
    old.send({ kind: "busy" });
    setTimeout(() => old.close(), 500);
  } else old?.close();
  last = Date.now();
}
function connect(c: DataConnection) {
  const owner = peer;
  let pending = !phone;
  // An incoming connection must prove its identity before replacing a live spy.
  if (phone) activate(c);
  const timeout = setTimeout(() => {
    pending = false;
    if (channel === c) drop();
    else c.close();
    if (owner === peer && !channel) init();
  }, 15000);
  c.on("open", () => {
    if (c === channel && phone)
      send({ kind: "hello", identity, restore: !!match });
  });
  c.on("close", () => {
    pending = false;
    clearTimeout(timeout);
    if (c === channel) drop();
  });
  c.on("error", () => {
    pending = false;
    clearTimeout(timeout);
    if (c === channel) drop();
    else c.close();
  });
  c.on("data", (raw) => {
    if (owner !== peer || !raw || typeof raw !== "object") return;
    const msg = raw as {
      kind: string;
      identity: string;
      restore: boolean;
      rev: number;
      board: Board;
      action: Action;
    };
    if (c !== channel) {
      if (!pending || msg.kind !== "hello" || !c.open) return;
      pending = false;
      if (
        !msg.identity ||
        (pair && pair !== msg.identity) ||
        (!msg.restore && board.rev > 0)
      ) {
        c.send({ kind: "busy" });
        setTimeout(() => c.close(), 500);
        return;
      }
      pair = msg.identity;
      sessionStorage.setItem("dx-pair", pair);
      activate(c);
      update("Reconnecting");
      send({ kind: "welcome", board });
      return;
    }
    last = Date.now();
    if (msg.kind === "ping") {
      send({ kind: "pong" });
      return;
    }
    if (msg.kind === "pong") return;
    if (phone) {
      if (msg.kind === "busy") {
        clearTimeout(timeout);
        update("In use");
        drop();
        return;
      }
      if (msg.kind === "welcome") {
        const latest = storage.getItem(key);
        if (latest) {
          match = JSON.parse(latest) as Match;
          board = match.board;
        }
        if (board.rev < msg.board.rev) {
          drop();
          return;
        }
        if (!match) {
          // Both screens show the same opening deal. Future draws stay on the phone.
          const seed = msg.board;
          if (seed.rev !== 0) return;
          adopt(fromDeal(cities.length, seed));
        }
        clearTimeout(timeout);
        synced();
      } else if (msg.kind === "action" && match && state.online) {
        if (msg.rev === board.rev) adopt(act(match, msg.action, "board"));
        synced();
      }
    } else if (msg.kind === "snapshot" && pair && msg.board?.rev >= board.rev) {
      clearTimeout(timeout);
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
  const p = new Peer(phone ? "spy-" + id() : address, { debug: 0 });
  peer = p;
  p.on("open", () => {
    if (peer === p) {
      if (state.online) return;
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
    if (peer !== p || state.status === "In use") return;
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
  if (auto || state.status === "In use") return;
  const t = Date.now();
  if (channel?.open && t - last > 13000) {
    drop();
    init();
    return;
  }
  if (channel?.open) send({ kind: "ping" });
  if (t < next) return;
  if (
    !peer ||
    peer.destroyed ||
    (!channel && !peer.open && t - opened > 15000)
  ) {
    init();
    return;
  }
  if (peer.disconnected) {
    try {
      opened = t;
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
    if (!running && !auto) {
      running = true;
      init();
      setInterval(tick, 2000);
      window.addEventListener("online", tick);
      document.addEventListener("visibilitychange", tick);
      window.addEventListener("pagehide", () => {
        if (auto) return;
        if (channel) drop();
        peer?.destroy();
      });
      window.addEventListener("pageshow", tick);
    }
    return () => {
      publish = () => {};
    };
  }, []);
  return view;
}

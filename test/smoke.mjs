import { chromium } from "@playwright/test";
import { PNG } from "pngjs";
import jsQR from "jsqr";
import { strict as assert } from "node:assert";
import { mkdir } from "node:fs/promises";
import { preview } from "vite";
const server = process.env.GAME_URL
  ? null
  : await preview({ preview: { host: "127.0.0.1", port: 4180 } });
const base = process.env.GAME_URL || server.resolvedUrls.local[0];
await mkdir(".scratch", { recursive: true });
const browser = await chromium.launch({
  channel: process.env.CHANNEL || "msedge",
  headless: true,
});
let phone;
const board = await browser.newPage({ viewport: { width: 1366, height: 768 } });
// Optional in-process signalling. PeerJS still negotiates real WebRTC channels.
const sockets = new Map();
async function signalling(page) {
  if (!process.env.LOCAL_SIGNAL) return;
  await page.routeWebSocket(/wss:\/\/0\.peerjs\.com\//, (socket) => {
    const id = new URL(socket.url()).searchParams.get("id");
    sockets.set(id, socket);
    socket.onClose(() => {
      if (sockets.get(id) === socket) sockets.delete(id);
    });
    socket.onMessage((data) => {
      const msg = JSON.parse(data);
      if (msg.type === "HEARTBEAT") return;
      const remote = sockets.get(msg.dst);
      if (remote) remote.send(JSON.stringify({ ...msg, src: id }));
      else socket.send(JSON.stringify({ type: "EXPIRE", src: msg.dst }));
    });
    socket.send(JSON.stringify({ type: "OPEN" }));
  });
}
await signalling(board);
function watch(p) {
  p.setDefaultTimeout(45000);
  p.on("pageerror", (e) => console.error(e.message));
  p.on("console", (m) => {
    if (["error", "warning"].includes(m.type()))
      console.log(
        m
          .text()
          .replace(/\?.*?'/, "?…'")
          .slice(0, 240),
      );
  });
}
watch(board);
const shot = (p, n) =>
  p.screenshot({ path: ".scratch/" + n + ".png", fullPage: true });
async function button(p, name) {
  await p.getByRole("button", { name, exact: true }).click();
}
const layout = async (p) =>
  p.evaluate(() => [
    innerWidth,
    innerHeight,
    document.documentElement.scrollWidth,
    document.documentElement.scrollHeight,
  ]);
try {
  await board.goto(base);
  assert.equal(await board.title(), "Destination UK");
  await board.locator(".city-photo").first().waitFor();
  const photos = board.locator(".city-photo");
  assert.equal(await photos.count(), 6);
  await photos.evaluateAll((images) =>
    Promise.all(images.map((img) => img.decode())),
  );
  await board.locator(".qr").waitFor();
  await board.evaluate(() => document.fonts.ready);
  await board.waitForTimeout(600);
  console.log("board", await layout(board));
  await shot(board, "board");
  await button(board, "Automated spy");
  await board.getByText("16 remaining").waitFor();
  assert.equal(await board.locator(".clue:enabled").count(), 4);
  const firstPack = await board.locator(".clue strong").allTextContents();
  const scaled = board.locator(".clue:enabled:has(.scale)");
  const card = (await scaled.count())
    ? scaled.first()
    : board.locator(".clue:enabled").first();
  const marks = await card.locator(".scale").allTextContents();
  await card.click();
  assert.deepEqual(
    await board.locator("dialog .scale").allTextContents(),
    marks,
  );
  if (await board.locator(".options").count())
    await board.locator(".options button").first().click();
  await button(board, "Play card");
  await board.locator(".reply").waitFor();
  assert.deepEqual(
    await board.locator(".turn .scale").allTextContents(),
    marks,
  );
  const citation = await board.locator(".turn .source").getAttribute("href");
  assert.ok(citation.startsWith("https://"));
  await board.getByRole("button", { name: /Played/ }).click();
  assert.deepEqual(await board.locator(".log .scale").allTextContents(), marks);
  assert.equal(
    await board.locator(".log .source").getAttribute("href"),
    citation,
  );
  await button(board, "Close");
  const reply = await board.locator(".reply").innerText();
  assert.ok(reply.length);
  await board.reload();
  assert.equal(await board.locator(".reply").innerText(), reply);
  await board.getByText("15 remaining").waitFor();
  async function checkCityPrompt(mode) {
    const actionBox = board.locator(".city-action");
    await actionBox.waitFor();
    assert.equal(await actionBox.locator("h2").textContent(), "Eliminate or Arrest");
    assert.equal(await actionBox.locator("span").textContent(), "Select a city");
    const played = await board.getByRole("button", { name: /Played/ }).boundingBox();
    assert.ok((await actionBox.boundingBox()).y >= played.y + played.height);
    await board.locator(".live").screenshot({ path: `.scratch/prompt-${mode}.png` });
    assert.equal(await board.locator(".clue:visible").count(), 0);
  }
  await checkCityPrompt("auto");
  await board.locator(".place").first().click();
  await button(board, "Eliminate");
  const nextRound = board.getByRole("button", { name: "Next round" });
  await nextRound.or(board.locator(".clue:enabled").first()).waitFor();
  if (await nextRound.isVisible()) await nextRound.click();
  await board.locator(".clue:enabled").nth(3).waitFor();
  const secondPack = await board.locator(".clue:enabled strong").allTextContents();
  assert.equal(secondPack.length, 4);
  await board.getByText("15 remaining").waitFor();
  assert.ok(secondPack.every((q) => !firstPack.includes(q)));
  await board.locator(".clue:enabled").first().click();
  await board.locator("dialog").waitFor();
  await button(board, "Close");
  await button(board, "New game");
  await button(board, "Back to setup");
  await board.locator(".qr").waitFor();
  console.log(
    "Automated spy, public answer, reload, next round and reset passed",
  );
  const img = PNG.sync.read(
    Buffer.from(
      (await board.locator(".qr").getAttribute("src")).split(",")[1],
      "base64",
    ),
  );
  const link = jsQR(
    new Uint8ClampedArray(img.data),
    img.width,
    img.height,
  ).data;
  assert.ok(link.startsWith(base + "#spy="));
  const mobile = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  phone = await mobile.newPage();
  watch(phone);
  await signalling(phone);
  await phone.goto(link);
  await phone.locator(".place").first().waitFor();
  await phone.waitForTimeout(600);
  await shot(phone, "phone");
  const city = await phone.locator(".placename").first().textContent();
  assert.deepEqual(
    await board.locator(".placename").allTextContents(),
    await phone.locator(".placename").allTextContents(),
  );
  await phone.locator(".place").first().click();
  await button(phone, "Lock in");
  await board.locator(".clue:enabled").first().click();
  if (await board.locator(".options").count())
    await board.locator(".options button").first().click();
  await button(board, "Play card");
  await phone.getByText("Answered", { exact: true }).waitFor();
  await phone.locator(".source").waitFor();
  assert.deepEqual(
    await phone.locator(".scale").allTextContents(),
    await board.locator(".turn .scale").allTextContents(),
  );
  await shot(phone, "answer");
  await button(phone, "Answered");
  await checkCityPrompt("paired");
  await board.locator(".place").nth(2).click();
  await button(board, "Eliminate");
  await board.locator(".clue:enabled").nth(3).waitFor();
  await board.getByText("15 remaining").waitFor();
  if (process.env.LOCAL_SIGNAL) {
    const id = "dx1-" + link.split("#spy=")[1];
    const original = sockets.get(id);
    await original.close();
    for (
      let i = 0;
      i < 50 && (!sockets.has(id) || sockets.get(id) === original);
      i++
    )
      await board.waitForTimeout(100);
    assert.ok(sockets.has(id) && sockets.get(id) !== original);
    await board.getByText("Spy connected").waitFor();
  }
  // A rescan can open a fresh tab before the previous connection closes.
  const stranger = await browser.newPage();
  await signalling(stranger);
  await stranger.goto(link);
  await stranger.getByText("In use", { exact: true }).waitFor();
  await stranger.close();
  await board.getByText("Spy connected").waitFor();
  const previous = phone;
  phone = await previous.context().newPage();
  watch(phone);
  await signalling(phone);
  await phone.goto(link);
  await phone.locator(".secret").waitFor({ timeout: 15000 });
  assert.equal(await phone.locator(".secret").textContent(), city);
  await previous.close();
  await board.getByText("Spy connected").waitFor();
  await phone.reload();
  await phone.locator(".secret").waitFor();
  assert.equal(await phone.locator(".secret").textContent(), city);
  await board.reload();
  await board.getByText("Spy connected").waitFor();
  assert.equal(await board.locator(".out").count(), 1);
  await board.getByText("15 remaining").waitFor();
  await board.locator(".place").first().click();
  await button(board, "Arrest");
  await board.getByText("Next round").waitFor();
  await shot(board, "result");
  await button(board, "Next round");
  await phone.getByText("Round 02").waitFor();
  console.log(
    "QR, WebRTC, card, elimination, both reloads, arrest and next round passed",
  );
} catch (e) {
  console.log("board:", await board.locator("body").innerText());
  if (phone) {
    console.log("phone:", await phone.locator("body").innerText());
    await shot(phone, "fail");
  }
  throw e;
} finally {
  await browser.close();
  await server?.close();
}

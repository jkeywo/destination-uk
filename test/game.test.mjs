import { existsSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import { start, act, questions, automate, fromDeal } from "../src/game.ts";
import { cities, answer, source, quartiles, scales } from "../src/data.ts";
const phone = (m, type, city) => act(m, { type, city }, "phone");
const doBoard = (m, type, city) => act(m, { type, city }, "board");
test("automated spy keeps the opening deal, answers, and chooses each new round", () => {
  const original = start(76).board;
  let m = automate(fromDeal(76, original));
  assert.deepEqual(m.board.hand, original.hand);
  assert.deepEqual(m.board.cities, original.cities);
  const seen = new Set();
  for (let i = 0; i < 3; i++) {
    assert.ok(m.board.cities.includes(m.secret));
    assert.ok(!seen.has(m.secret));
    seen.add(m.secret);
    const target = m.secret;
    m = automate(ask(m));
    assert.equal(m.board.phase, "eliminate");
    assert.equal(m.secret, target);
    m = automate(doBoard(m, "arrest", target));
    if (i < 2) m = automate(doBoard(m, "next"));
  }
  assert.equal(m.board.result.champion, "Detectives");
  m = automate(doBoard(m, "again"));
  assert.ok(m.board.cities.includes(m.secret));
  assert.equal(m.board.phase, "question");
});
function ask(m) {
  const card = m.board.hand[0];
  return act(
    m,
    { type: "ask", card, option: questions[card].options?.[0] || "" },
    "board",
  );
}
test("76 distinct destinations and complete answers", () => {
  assert.equal(cities.length, 76);
  for (const k of ["code", "name"])
    assert.equal(new Set(cities.map((c) => c[k])).size, 76);
  for (const c of cities) {
    assert.ok(existsSync("public/cities/" + c.photo), c.name);
    questions.forEach((_, i) =>
      assert.ok(new URL(source(c, i)).protocol === "https:"),
    );
    for (const key of [
      "home",
      "rainfallMm",
      "higherQualificationsPct",
      "population",
      "history",
      "status",
      "university",
      "photo",
      "code",
    ])
      assert.ok(c[key]);
    questions.forEach((q, id) =>
      (q.options || [""]).forEach((opt) => {
        const val = answer(c, id, opt);
        assert.ok(
          typeof val === "string" && val.length && !/NaN|undefined/.test(val),
        );
      }),
    );
  }
  const york = cities.find((c) => c.name === "York");
  assert.equal(answer(york, 0), "142,000");
  assert.equal(answer(york, 5), "Edinburgh");
  assert.match(questions[6].q, /30 miles/);
  assert.equal(answer(york, 6), "4");
  assert.equal(answer(york, 10), "175 miles");
  const b = cities.find((c) => c.name === "Birmingham");
  assert.equal(answer(b, 4, "Marylebone"), "Yes");
  assert.equal(answer(b, 4, "Euston"), "Yes");
  assert.equal(answer(b, 4, "Victoria"), "No");
});
test("rainfall and higher qualifications have rounded answers and sources", () => {
  for (const city of cities) {
    assert.match(answer(city, 2), /^[\d,]+[05]0 mm$/);
    assert.match(answer(city, 3), /^\d{1,2}%$/);
    assert.match(source(city, 2), /worldclim/);
    assert.match(source(city, 3), /ons.gov.uk|nomisweb|scotlandscensus|nisra/);
  }
  const cambridge = cities.find((c) => c.name === "Cambridge");
  assert.equal(answer(cambridge, 2), "550 mm");
  assert.equal(answer(cambridge, 3), "56%");
});
test("nearest city reveals only its initial across the full deck", () => {
  assert.equal(scales[8], undefined);
  for (const city of cities) assert.match(answer(city, 8), /^[A-Z]$/);
  for (const [name, initial] of [
    ["York", "R"],
    ["Bristol", "B"],
    ["Belfast", "L"],
    ["Glasgow", "S"],
    ["Greater London", "C"],
    ["City of London", "G"],
  ]) {
    const city = cities.find((c) => c.name === name);
    assert.equal(answer({ ...city }, 8), initial, name);
    assert.match(source(city, 8), /#geography$/);
  }
});
test("rotate after a question but keep the pack after a direct arrest", () => {
  let m = start(76),
    [secret, other] = m.board.cities;
  assert.equal(m.board.hand.length, 4);
  assert.equal(m.deck.length, 12);
  const opening = m.board.hand;
  const stock = m.deck;
  assert.equal(doBoard(m, "choose", secret), m);
  assert.equal(ask(m), m);
  m = phone(m, "choose", secret);
  assert.equal("secret" in m.board, false);
  assert.equal(doBoard(m, "eliminate", other), m);
  assert.equal(
    act(m, { type: "ask", card: m.board.hand[0], option: "invalid" }, "board"),
    m,
  );
  m = ask(m);
  assert.deepEqual(m.board.hand, opening.slice(1));
  assert.equal(ask(m), m);
  assert.equal(doBoard(m, "answered"), m);
  m = phone(m, "answered");
  assert.deepEqual(m.board.hand, opening.slice(1));
  m = doBoard(m, "eliminate", other);
  assert.deepEqual(m.board.hand, stock.slice(0, 4));
  assert.deepEqual(m.deck.slice(-3), opening.slice(1));
  assert.equal(m.board.stock, 11);
  assert.equal(doBoard(m, "arrest", other), m);
  m = doBoard(m, "arrest", secret);
  assert.equal(m.board.score.Detectives, 1);
  assert.equal(doBoard(m, "arrest", secret), m);
  const next = doBoard(m, "next");
  assert.deepEqual(next.board.hand, stock.slice(0, 4));
  assert.ok(!next.board.cities.some((c) => m.board.cities.includes(c)));
  assert.equal(next.secret, null);
});
test("spy wins via elimination, wrong arrest and mid-question arrest", () => {
  let m = start(76);
  for (let i = 0; i < 3; i++) {
    const [a, b] = m.board.cities;
    m = phone(m, "choose", a);
    if (!i) m = doBoard(phone(ask(m), "answered"), "eliminate", a);
    else m = doBoard(i === 1 ? ask(m) : m, "arrest", b);
    assert.equal(m.board.score.Spy, i + 1);
    if (i !== 2) m = doBoard(m, "next");
  }
  assert.equal(m.board.result.champion, "Spy");
  assert.equal(doBoard(m, "next"), m);
  m = doBoard(m, "again");
  assert.equal(m.board.stock, 12);
  assert.equal(m.remaining.length, 70);
});
for (const earlier of [1, 2])
  test("last card with " + earlier + " previous detective wins", () => {
    let m = start(76);
    const seen = new Set();
    const packs = [m.board.hand, m.deck.slice(0, 4), m.deck.slice(4, 8), m.deck.slice(8)];
    for (let i = 0; i < 4; i++) {
      const [target, ...rest] = m.board.cities;
      m = phone(m, "choose", target);
      for (let k = 0; k < 4; k++) {
        assert.equal(m.board.hand.length, 4 - i);
        assert.deepEqual(m.board.hand, packs[k].slice(i));
        assert.equal(m.board.stock + m.board.hand.length, 16 - seen.size);
        assert.ok(m.board.hand.every((card) => !seen.has(card)));
        seen.add(m.board.hand[0]);
        m = phone(ask(m), "answered");
        if (i === 3 && k === 3) {
          assert.equal(m.board.phase, "arrest");
          assert.equal(doBoard(m, "eliminate", rest[k]), m);
        } else if (k !== 3) m = doBoard(m, "eliminate", rest[k]);
      }
      m = doBoard(m, "arrest", i < earlier || i === 3 ? target : rest[4]);
      if (i !== 3) m = doBoard(m, "next");
    }
    assert.equal(seen.size, 16);
    assert.equal(m.board.result.champion, earlier === 2 ? "Detectives" : "Spy");
  });
test("scales separate nearby city counts and use recorded university years", () => {
  for (const c of cities) assert.match(c.university, /^(?:None|\d{4})$/);
  assert.deepEqual(
    quartiles([30, 10, 20, 0]).map((t) => t.value),
    [7.5, 15, 22.5],
  );
  assert.deepEqual(
    scales[2].map((t) => t.label),
    ["650 mm", "750 mm", "850 mm"],
  );
  assert.deepEqual(
    scales[3].map((t) => t.label),
    ["29%", "34%", "39%"],
  );
  assert.deepEqual(
    scales[6].map((t) => t.label),
    ["1", "2", "3"],
  );
  assert.deepEqual(
    scales[13].map((t) => t.label),
    ["1907", "1965", "1992"],
  );
  assert.equal(
    answer(
      cities.find((c) => c.name === "Oxford"),
      13,
    ),
    "1096",
  );
  assert.equal(
    answer(
      cities.find((c) => c.name === "Cambridge"),
      13,
    ),
    "1209",
  );
});

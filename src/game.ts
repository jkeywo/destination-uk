export type Phase =
  "choose" | "question" | "answer" | "eliminate" | "arrest" | "result";
export type Side = "Spy" | "Detectives";
export type Board = {
  rev: number;
  round: number;
  phase: Phase;
  cities: number[];
  out: number[];
  hand: number[];
  stock: number;
  score: Record<Side, number>;
  played: { card: number; option: string }[];
  result?: {
    city: number;
    target: number;
    action: "eliminate" | "arrest";
    winner: Side;
    champion?: Side;
  };
};
export type Match = {
  board: Board;
  secret: number | null;
  deck: number[];
  remaining: number[];
};
export type Action =
  | { type: "choose" | "eliminate" | "arrest"; city: number }
  | { type: "ask"; card: number; option: string }
  | { type: "next" | "answered" | "again" };
export const stations = [
  "Euston",
  "King’s Cross",
  "St Pancras",
  "Paddington",
  "Waterloo",
  "Victoria",
  "Liverpool Street",
  "Marylebone",
  "Charing Cross",
  "Fenchurch Street",
];
export const directions = ["North", "South", "East", "West"];
export const cityRadiusMiles = 30;
export const questions = [
  { q: "What is the population?" },
  { q: "What is the most common type of home?" },
  { q: "How much rain falls here in an average year?" },
  { q: "What percentage of residents aged 16 and over have higher qualifications?" },
  {
    q: "Is there a direct train from a chosen London station?",
    options: stations,
  },
  { q: "Which UK capital is closest?" },
  { q: `How many other cities are within ${cityRadiusMiles} miles?` },
  { q: "Is the coast within 10 miles?" },
  {
    q: "What is the first letter of the nearest other UK city?",
  },
  { q: "Is it north, south, east or west of Birmingham?", options: directions },
  { q: "How far is it from London?" },
  { q: "When did it gain city status?" },
  { q: "Has a Premier League match been played within 5 miles?" },
  {
    q: "When did its oldest university gain university status?",
  },
  { q: "Was there a Roman settlement or fort within 3 miles?" },
  { q: "What happened here in the past?" },
];
export function wording(id: number, option = "") {
  if (id === 4 && option)
    return "Is there a direct train from London " + option + "?";
  if (id === 9 && option)
    return "Is it " + option.toLowerCase() + " of Birmingham?";
  return questions[id].q;
}
function shuffled(size: number) {
  const list = Array.from({ length: size }, (_, i) => i);
  for (let i = size - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}
const packCount = 4;
export const handSize = questions.length / packCount;
export function start(size: number, rev = 0): Match {
  const remaining = shuffled(size),
    deck = shuffled(questions.length);
  const board: Board = {
    rev,
    round: 1,
    phase: "choose",
    cities: remaining.splice(0, 6),
    out: [],
    hand: deck.splice(0, handSize),
    stock: deck.length,
    score: { Spy: 0, Detectives: 0 },
    played: [],
  };
  return { board, secret: null, deck, remaining };
}
export function fromDeal(size: number, board: Board): Match {
  return {
    board,
    secret: null,
    remaining: shuffled(size).filter((i) => !board.cities.includes(i)),
    deck: shuffled(questions.length).filter((i) => !board.hand.includes(i)),
  };
}

export function automate(m: Match): Match {
  const b = m.board;
  if (b.phase === "choose")
    return act(
      m,
      {
        type: "choose",
        city: b.cities[Math.floor(Math.random() * b.cities.length)],
      },
      "phone",
    );
  if (b.phase === "answer") return act(m, { type: "answered" }, "phone");
  return m;
}
// Rejected commands leave even the revision unchanged.
export function act(prev: Match, a: Action, source: "phone" | "board"): Match {
  if (
    !a ||
    typeof a !== "object" ||
    (source === "phone") !== (a.type === "choose" || a.type === "answered")
  )
    return prev;
  const m = structuredClone(prev),
    b = m.board;
  function rotatePacks() {
    // Keep the other packs in order. The next pack is always one of
    // the largest, since each visit removes exactly one card.
    m.deck.push(...b.hand);
    b.hand = m.deck.splice(0, Math.ceil(m.deck.length / packCount));
    b.stock = m.deck.length;
  }
  if (a.type === "again" && b.result?.champion)
    return start(m.remaining.length + 6 * b.round, b.rev + 1);
  if (a.type === "next" && b.result && !b.result.champion) {
    b.round++;
    b.cities = m.remaining.splice(0, 6);
    b.out = [];
    b.played = [];
    delete b.result;
    m.secret = null;
    b.phase = "choose";
  } else if (
    a.type === "choose" &&
    b.phase === "choose" &&
    b.cities.includes(a.city)
  ) {
    m.secret = a.city;
    b.phase = "question";
  } else if (
    a.type === "ask" &&
    b.phase === "question" &&
    b.hand.includes(a.card)
  ) {
    const opts = questions[a.card].options;
    if (opts ? !opts.includes(a.option) : a.option !== "") return prev;
    b.hand.splice(b.hand.indexOf(a.card), 1);
    b.played.push({ card: a.card, option: a.option });
    b.phase = "answer";
  } else if (a.type === "answered" && b.phase === "answer") {
    b.phase = b.hand.length + b.stock === 0 ? "arrest" : "eliminate";
  } else if (
    (a.type === "arrest" || a.type === "eliminate") &&
    m.secret !== null &&
    !b.result &&
    b.cities.includes(a.city) &&
    !b.out.includes(a.city)
  ) {
    if (a.type === "eliminate" && b.phase !== "eliminate") return prev;
    if (a.type === "eliminate" && a.city !== m.secret) {
      b.out.push(a.city);
      b.phase = b.out.length === 5 ? "arrest" : "question";
      if (b.phase === "question") rotatePacks();
    } else {
      // Arresting without playing a card leaves the current pack intact.
      if (b.phase !== "question") rotatePacks();
      const winner: Side =
        a.type === "arrest" && a.city === m.secret ? "Detectives" : "Spy";
      b.score[winner]++;
      const champion =
        b.score[winner] === 3
          ? winner
          : b.hand.length + b.stock === 0
            ? "Spy"
            : undefined;
      b.result = {
        city: m.secret,
        target: a.city,
        action: a.type,
        winner,
        champion,
      };
      b.phase = "result";
    }
  } else return prev;
  b.rev++;
  return m;
}

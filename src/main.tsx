import { useState, useEffect, useRef, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import QRCode from "qrcode";
import {
  Users,
  House,
  Factory,
  Cake,
  TrainFront,
  Landmark,
  MapPinned,
  Waves,
  LetterText,
  Compass,
  Milestone,
  Crown,
  Goal,
  GraduationCap,
  Columns3,
  ScrollText,
  Maximize,
  Minimize,
  RotateCcw,
  X,
  ArrowRight,
  ScanLine,
  Check,
  ChevronRight,
  Ticket,
  EyeOff,
  Eye,
  LockKeyhole,
  Copy,
  Radio,
  Shield,
  Target,
  Smartphone,
  Layers,
  Camera,
  MapPin,
  ZoomIn,
  WifiOff,
  History,
} from "lucide-react";
import { handSize, questions, wording, type Board, type Side } from "./game.ts";
import { phone, post, url, reset, useLink, startAuto } from "./link.ts";
import { cities, answer, scales, source } from "./data.ts";

import "@fontsource/barlow-condensed/latin-700.css";
import "@fontsource/barlow-condensed/latin-800.css";
import "@fontsource/ibm-plex-mono/latin-500.css";
import "@fontsource/dm-sans/latin-500.css";
import "@fontsource/dm-sans/latin-700.css";
import "./style.css";

const icons = [
  Users,
  House,
  Factory,
  Cake,
  TrainFront,
  Landmark,
  MapPinned,
  Waves,
  LetterText,
  Compass,
  Milestone,
  Crown,
  Goal,
  GraduationCap,
  Columns3,
  ScrollText,
];
const num = (n: number) => String(n).padStart(2, "0");
type Link = ReturnType<typeof useLink>;
type Mode =
  { type: "card" | "city"; id: number } | { type: "reset" | "qr" | "log" };
function Brand() {
  return (
    <div className="brand">
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <circle
          cx="32"
          cy="32"
          r="30"
          stroke="currentColor"
          strokeWidth="2"
          fill="none"
        />
        <path
          d="M7 32l12-4 6-16 8 3 7-3 6 16 11 4q-25 6-50 0M13 44l10 1 9 11 9-11 10-1-6 10-13 5-13-5z"
          fill="currentColor"
        />
        <path
          d="M19 36l12 1q-3 11-12 1zm14 1l12-1q-1 10-12 3z"
          fill="currentColor"
        />
      </svg>
      <div>
        <h1>
          Destination <em>UK</em>
        </h1>
      </div>
    </div>
  );
}
function Score({ b }: { b: Board }) {
  return (
    <div className="scores">
      {(["Detectives", "Spy"] as Side[]).map((side) => (
        <div
          key={side}
          className="team"
          aria-label={side + " " + b.score[side]}
        >
          {side === "Spy" ? <EyeOff /> : <Shield />}
          {side}
          <span>
            {[1, 2, 3].map((i) => (
              <i key={i} className={b.score[side] >= i ? "lit" : ""} />
            ))}
          </span>
        </div>
      ))}
    </div>
  );
}
function QR({ big = false }: { big?: boolean }) {
  const [src, set] = useState(""),
    [copied, copy] = useState(false);
  useEffect(() => {
    QRCode.toDataURL(url, {
      width: 640,
      margin: 3,
      color: { dark: "#0b2828", light: "#ffffff" },
    }).then(set);
  }, []);
  return (
    <>
      {src && <img className="qr" alt="Spy pairing QR code" src={src} />}
      {big && (
        <button
          className="primary"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(url);
              copy(true);
            } catch {
              window.prompt("Link", url);
            }
          }}
        >
          {copied ? <Check /> : <Copy />}
          {copied ? "Copied" : "Copy link"}
        </button>
      )}
    </>
  );
}
function Dialog({
  children,
  close,
}: {
  children: ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="dialog-inner">
        <button className="close square" aria-label="Close" onClick={close}>
          <X />
        </button>
        {children}
      </div>
    </dialog>
  );
}
function Citation({ city, id }: { city: number; id: number }) {
  return (
    <a
      className="source"
      href={source(cities[city], id)}
      target="_blank"
      rel="noopener noreferrer"
    >
      Source{phone ? "" : " · spoiler"} ↗
    </a>
  );
}
function Scale({ id }: { id: number }) {
  const ticks = scales[id];
  return ticks ? (
    <span className="scale">
      {ticks.map(({ percentile, label }) => (
        <span key={percentile}>
          <b>{percentile}th</b>
          {label}
        </span>
      ))}
    </span>
  ) : null;
}
function Prompt({ id, close }: { id: number; close: () => void }) {
  const q = questions[id],
    Icon = icons[id];
  const [choice, choose] = useState("");
  return (
    <>
      <Icon className="big" />
      <h2>{wording(id, choice)}</h2>
      {q.options ? (
        <div className="options">
          {q.options.map((o) => (
            <button
              key={o}
              aria-pressed={choice === o}
              onClick={() => choose(o)}
            >
              {o}
            </button>
          ))}
        </div>
      ) : (
        <Scale id={id} />
      )}
      <button
        className="primary"
        disabled={!!q.options && !choice}
        onClick={() => {
          post({ type: "ask", card: id, option: choice });
          close();
        }}
      >
        Play card <ArrowRight />
      </button>
    </>
  );
}
function CityCard({
  index,
  b,
  onClick,
  disabled = false,
}: {
  index: number;
  b: Board;
  onClick?: () => void;
  disabled?: boolean;
}) {
  const city = cities[index],
    found = b.result?.city === index,
    out = b.out.includes(index),
    wrong = b.result?.target === index && !found;
  return (
    <button
      aria-label={city.name}
      className={
        "place" + (out || wrong ? " out" : "") + (found ? " found" : "")
      }
      disabled={disabled || out || !onClick}
      onClick={onClick}
    >
      <img
        className="city-photo"
        alt=""
        src={`./cities/${city.photo}`}
        style={{ objectPosition: `50% ${city.focus}%` }}
      />
      <div className="placename" data-long={city.name.length > 14}>
        {city.name}
      </div>
      {(out || wrong || found) && (
        <div className="stamp">
          {found ? "Located" : wrong ? "Missed" : "Eliminated"}
        </div>
      )}
    </button>
  );
}
function Title({
  children,
  trailing,
}: {
  children: ReactNode;
  trailing: ReactNode;
}) {
  return (
    <div className="sectiontitle">
      <h2>{children}</h2>
      <div className="rule" />
      {trailing}
    </div>
  );
}
function Log({ b, secret }: { b: Board; secret: number | null }) {
  return (
    <div className="log">
      {b.played.map(({ card, option }, i) => (
        <div key={i}>
          <small>{num(i + 1)}</small>
          <span>
            {wording(card, option)}
            <Scale id={card} />
            {secret !== null && (
              <>
                <strong className="reply">
                  {answer(cities[secret], card, option)}
                </strong>
                <Citation city={secret} id={card} />
              </>
            )}
          </span>
        </div>
      ))}
    </div>
  );
}
function Sidebar({ link, show }: { link: Link; show: (m: Mode) => void }) {
  const { board: b, online, status, paired } = link;
  const last = b.played.at(-1),
    result = b.result;
  if (!online)
    return (
      <aside className="panel pairing">
        <h2>
          <Smartphone />
          Spy phone
        </h2>
        <button
          className="qrbutton"
          onClick={() => show({ type: "qr" })}
          aria-label="Enlarge QR code"
        >
          <QR />
          <ZoomIn className="zoom" />
        </button>
        <div className="connection">
          <i />
          {paired
            ? "Reconnecting"
            : status === "Ready"
              ? "Awaiting spy"
              : status}
        </div>
        {!paired && (
          <button className="primary auto" onClick={startAuto}>
            Automated spy <ArrowRight />
          </button>
        )}
      </aside>
    );
  return (
    <aside
      className={
        "panel live" + (link.auto && last && !result ? " automated" : "")
      }
    >
      <div className="connection connected">
        <i />
        {link.auto ? "Automated spy" : "Spy connected"}
      </div>
      {result ? (
        <>
          <Crown className="big" />
          <h2>
            {result.champion || result.winner}{" "}
            {result.champion ? "· Match" : "· Round"}
          </h2>
          <p>{cities[result.city].name}</p>
          {result.champion && result.winner !== result.champion && (
            <small>Final arrest · {result.winner}</small>
          )}
          <button
            className="primary"
            onClick={() => post({ type: result.champion ? "again" : "next" })}
          >
            {result.champion ? "Play again" : "Next round"}
            <ArrowRight />
          </button>
        </>
      ) : (
        <>
          <div className="turn">
            {b.phase === "choose" ? (
              <>
                <ScanLine className="big" />
                <h2>Spy choosing</h2>
              </>
            ) : b.phase === "answer" ? (
              <>
                <Radio className="big" />
                <h2>Spy answering</h2>
              </>
            ) : b.phase === "eliminate" ? link.auto ? null : (
              <>
                <MapPin className="big" />
                <h2>Eliminate or arrest</h2>
              </>
            ) : b.phase === "arrest" ? (
              <>
                <Target className="big" />
                <h2>Final arrest</h2>
              </>
            ) : (
              <>
                <Ticket className="big" />
                <h2>Detectives’ turn</h2>
              </>
            )}
            {last && <p>{wording(last.card, last.option)}</p>}
            {last && <Scale id={last.card} />}
            {last && link.auto && link.secret !== null && (
              <>
                <strong className={"reply" + (last.card === 15 ? " long" : "")}>
                  {answer(cities[link.secret], last.card, last.option)}
                </strong>
                <Citation city={link.secret} id={last.card} />
              </>
            )}
          </div>
          {link.auto && b.phase === "eliminate" && (
            <h2 className="city-action">
              <MapPin /> Eliminate or Arrest
            </h2>
          )}
          {last && (
            <button className="secondary" onClick={() => show({ type: "log" })}>
              <History />
              Played · {b.played.length}
            </button>
          )}
        </>
      )}
    </aside>
  );
}
function Main({ link }: { link: Link }) {
  const { board: b, online } = link;
  const [modal, show] = useState<Mode | null>(null),
    [full, setFull] = useState(false);
  useEffect(() => {
    const handle = () => setFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", handle);
    return () => document.removeEventListener("fullscreenchange", handle);
  }, []);
  useEffect(() => show(null), [b.rev, online]);
  const close = () => show(null);
  return (
    <main className="shell">
      <header>
        <Brand />
        <Score b={b} />
        <div className="tools">
          <a
            aria-label="Photo credits"
            title="Photo credits"
            className="square"
            target="_blank"
            rel="noopener noreferrer"
            href="./photos.html"
          >
            <Camera />
          </a>
          <button
            aria-label="New game"
            title="New game"
            className="square"
            onClick={() => show({ type: "reset" })}
          >
            <RotateCcw />
          </button>
          {document.fullscreenEnabled && (
            <button
              className="square"
              title="Fullscreen"
              aria-label="Fullscreen"
              onClick={() =>
                full
                  ? document.exitFullscreen()
                  : document.documentElement.requestFullscreen()
              }
            >
              {full ? <Minimize /> : <Maximize />}
            </button>
          )}
        </div>
      </header>
      <section>
        <Title trailing={<small className="round">Round {num(b.round)}</small>}>
          Destinations
        </Title>
        <div className="layout">
          <div className="places">
            {b.cities.map((index) => (
              <CityCard
                key={index}
                index={index}
                b={b}

                disabled={!online || b.phase === "choose" || !!b.result}
                onClick={() => show({ type: "city", id: index })}
              />
            ))}
          </div>
          <Sidebar link={link} show={show} />
        </div>
      </section>
      <section>
        <Title
          trailing={
            <small className="stock">
              <Layers />
              {b.stock + b.hand.length} remaining
            </small>
          }
        >
          Informant cards
        </Title>
        <div className="hand">
          {(b.phase === "choose" || b.phase === "question") && Array.from({ length: handSize }, (_, slot) => {
            const id = b.hand[slot];
            if (id === undefined)
              return (
                <div key={slot} className="empty">
                  <Ticket />
                </div>
              );
            const Icon = icons[id];
            return (
              <button
                className="clue"
                key={slot}
                disabled={!online || b.phase !== "question"}
                onClick={() => show({ type: "card", id })}
              >
                <div className="cardtop">
                  <Icon />
                  <div />
                  <small>{num(id + 1)}</small>
                </div>
                <strong>{questions[id].q}</strong>
                <Scale id={id} />
              </button>
            );
          })}
        </div>
      </section>
      {modal && (
        <Dialog close={close}>
          {modal.type === "reset" && (
            <>
              <RotateCcw className="big" />
              <h2>New game?</h2>
              <button className="danger" onClick={reset}>
                {link.auto ? "Back to setup" : "Reset & pair again"}
              </button>
              <button className="secondary" onClick={close}>
                Cancel
              </button>
            </>
          )}
          {modal.type === "qr" && (
            <>
              <h2>Spy phone</h2>
              <QR big />
            </>
          )}
          {modal.type === "log" && (
            <>
              <h2>Played cards</h2>
              <Log b={b} secret={link.auto ? link.secret : null} />
            </>
          )}
          {modal.type === "card" && <Prompt id={modal.id} close={close} />}
          {modal.type === "city" && (
            <>
              <MapPin className="big" />
              <h2>{cities[modal.id].name}</h2>
              {b.phase === "eliminate" && (
                <button
                  className="secondary"
                  onClick={() => {
                    post({ type: "eliminate", city: modal.id });
                    close();
                  }}
                >
                  <X />
                  Eliminate
                </button>
              )}
              <button
                className="danger"
                onClick={() => {
                  post({ type: "arrest", city: modal.id });
                  close();
                }}
              >
                <Target />
                Arrest
              </button>
            </>
          )}
        </Dialog>
      )}
    </main>
  );
}
function Spy({ link }: { link: Link }) {
  const { board: b, online, status, secret } = link;
  const [selected, select] = useState<number | null>(null),
    [hidden, hide] = useState(false);
  const last = b.played.at(-1);
  useEffect(() => {
    select(null);
    hide(false);
  }, [b.rev]);
  return (
    <main className="spy">
      <header>
        <Brand />
        <small className="round">Spy</small>
      </header>
      {!online ? (
        <div className="panel offline">
          <WifiOff className="big" />
          <h2>{status}</h2>
          <button className="secondary" onClick={() => location.reload()}>
            Retry
          </button>
        </div>
      ) : (
        <>
          <Title
            trailing={<small className="round">Round {num(b.round)}</small>}
          >
            {b.result ? "Result" : "Secret destination"}
          </Title>
          {secret === null ? (
            <div className="places">
              {b.cities.map((index) => (
                <CityCard
                  key={index}
                  index={index}
                  b={b}

                  onClick={() => select(index)}
                />
              ))}
            </div>
          ) : (
            <>
              <button className="secret" onClick={() => hide(!hidden)}>
                <LockKeyhole />
                {hidden ? "Hidden" : cities[secret].name}
                {hidden ? <Eye /> : <EyeOff />}
              </button>
              {b.result ? (
                <div className="panel phonepanel">
                  <Crown className="big" />
                  <h2>
                    {b.result.champion || b.result.winner} ·{" "}
                    {b.result.champion ? "Match" : "Round"}
                  </h2>
                  <Score b={b} />
                </div>
              ) : last ? (
                <div className="panel phonepanel">
                  <small>
                    {b.phase === "answer" ? "Question" : "Last question"}
                  </small>
                  <p>{wording(last.card, last.option)}</p>
                  <Scale id={last.card} />
                  <strong className={last.card === 15 ? "fact" : ""}>
                    {hidden
                      ? "••••"
                      : answer(cities[secret], last.card, last.option)}
                  </strong>
                  {!hidden && <Citation city={secret} id={last.card} />}
                  {b.phase === "answer" ? (
                    <button
                      className="primary"
                      disabled={hidden}
                      onClick={() => post({ type: "answered" })}
                    >
                      <Check />
                      Answered
                    </button>
                  ) : (
                    <small>
                      {b.phase === "arrest"
                        ? "Final arrest"
                        : "Detectives’ turn"}
                    </small>
                  )}
                </div>
              ) : (
                <div className="panel phonepanel">
                  <Radio className="big" />
                  <h2>Detectives’ turn</h2>
                </div>
              )}
            </>
          )}
          <div className="connection connected">
            <i />
            Connected
          </div>
          {selected !== null && secret === null && (
            <Dialog close={() => select(null)}>
              <LockKeyhole className="big" />
              <h2>{cities[selected].name}</h2>
              <button
                className="primary"
                onClick={() => post({ type: "choose", city: selected })}
              >
                Lock in <ChevronRight />
              </button>
            </Dialog>
          )}
        </>
      )}
    </main>
  );
}
function App() {
  const link = useLink();
  useEffect(() => {
    let lock: WakeLockSentinel | undefined;
    let disposed = false;
    const hold = async () => {
      if (
        document.visibilityState !== "visible" ||
        !navigator.wakeLock ||
        (lock && !lock.released)
      )
        return;
      try {
        const fresh = await navigator.wakeLock.request("screen");
        if (disposed) await fresh.release();
        else lock = fresh;
      } catch {
        /* Screen lock is optional, connection recovery still works without it. */
      }
    };
    void hold();
    document.addEventListener("visibilitychange", hold);
    return () => {
      disposed = true;
      document.removeEventListener("visibilitychange", hold);
      void lock?.release();
    };
  }, []);
  return phone ? <Spy link={link} /> : <Main link={link} />;
}
createRoot(document.getElementById("root")!).render(<App />);

import type { City } from "./data.ts";
const palettes = [
  ["#6ebfc4", "#ffe0a0", "#498e99", "#235d6a", "#123b4a"],
  ["#f6a069", "#fff1bf", "#dd7650", "#a94f3e", "#502e39"],
  ["#e8bd67", "#fff2bd", "#ab985b", "#657347", "#253f38"],
  ["#9daac9", "#ffe2b1", "#777fa8", "#4e567c", "#283450"],
  ["#68bbac", "#fff1b5", "#449483", "#226961", "#123d40"],
  ["#e99478", "#ffe4a9", "#c76a5e", "#914553", "#492e43"],
];
const row = (n: number, fn: (i: number) => React.ReactNode) =>
  Array.from({ length: n }, (_, i) => <g key={i}>{fn(i)}</g>);
function Tower({
  x,
  y,
  w = 22,
  roof = "flat",
}: {
  x: number;
  y: number;
  w?: number;
  roof?: string;
}) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width={w} height="88" />
      <path d={`M-1 1V-3H${w + 1}V1Z M0 0v-10l3 10M${w} 0v-10l-3 10`} />
      {roof === "spire" && <path d={`M0 -2L${w / 2} -44L${w} -2Z`} />}
      {roof === "castle" &&
        row(4, (i) => (
          <rect x={((w - 4) * i) / 3} y="-7" width="4" height="6" />
        ))}
      {roof === "dome" && (
        <>
          <ellipse cx={w / 2} cy="-3" rx={w / 2} ry={w / 2} />
          <rect x={w / 2 - 2} y={-w / 2 - 10} width="4" height="10" />
        </>
      )}
      <rect
        x={w * 0.67}
        y="1"
        height="80"
        width={w * 0.33}
        fill="#00121c"
        opacity=".3"
      />
      {row(3, (i) => (
        <path
          fill="var(--light)"
          opacity=".76"
          d={`M${w * (0.15 + i * 0.26)} 15v-8l1.4 -3 1.4 3v8z`}
        />
      ))}
      <path d={`M0 18h${w}M0 20h${w}`} stroke="var(--light)" opacity=".45" />
    </g>
  );
}
function Landmark({ kind }: { kind: string }) {
  switch (kind) {
    case "pier":
      return (
        <>
          <path d="M-115 76H111v5h-226Z" />
          {row(16, (i) => (
            <path
              d={`M${i * 14 - 108} 79v16l14-16`}
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            />
          ))}
          <Tower x={-45} y={52} roof="dome" />
          <path d="M-30 72V59l12-8h38l12 8v13Z" />
          <Tower x={25} y={52} roof="dome" />
        </>
      );
    case "bridge":
    case "arch":
      return (
        <>
          <path d="M-160 74H170v6h-330Z" />
          {kind === "bridge" ? (
            <>
              {[-60, 50].map((x) => (
                <g key={x}>
                  <path d={`M${x} 99v-66h12v66h-3V42h-6v57Z`} />
                  <path d={`M${x - 2} 33h16v4h-16Z`} />
                </g>
              ))}
              <path
                d="M-150 74Q-92 65-54 33Q0 97 56 33Q94 63 154 74"
                strokeWidth="3"
                stroke="currentColor"
                fill="none"
              />
              {row(13, (i) => (
                <path
                  stroke="currentColor"
                  d={`M${i * 8 - 47} 75V${65 - Math.pow(i - 6, 2) * 0.68}`}
                />
              ))}
            </>
          ) : (
            <>
              <path
                d="M-96 93Q0 -37 96 93M-101 94Q0 -50 101 94"
                stroke="currentColor"
                strokeWidth="4"
                fill="none"
              />
              {row(23, (i) => (
                <path
                  d={`M${(i - 11) * 7} 75V${23 + 0.37 * (i - 11) ** 2}`}
                  stroke="currentColor"
                  strokeWidth="1.7"
                />
              ))}
            </>
          )}
        </>
      );
    case "wheel":
      return (
        <g stroke="currentColor" fill="none">
          <circle cy="50" r="39" strokeWidth="2" />
          {row(24, (i) => (
            <g transform={`rotate(${i * 15} 0 50)`}>
              <circle cy="10" r="2.3" fill="currentColor" />
              <path d="M0 11V50" strokeWidth=".7" />
            </g>
          ))}
          <path d="M-16 100L0 50L16 100" strokeWidth="4" />
        </g>
      );
    case "port":
    case "cranes":
      return (
        <>
          {[-50, 20].map((x) => (
            <g key={x} transform={`translate(${x} ${x === 20 ? -9 : 4})`}>
              <path d="M-12 95L0 43L6 43L16 95H10L3 60L-6 95ZM-22 44V37H52V42ZM0 37V24H4V37Z" />
              <path
                d="M-20 37L3 24L50 38V56M-4 72H11"
                stroke="currentColor"
                fill="none"
                strokeWidth="1.5"
              />
            </g>
          ))}
          <path d="M-110 76L45 80L99 71L76 95H-88ZM-65 76V64H-27V76Z" />
        </>
      );
    case "sail":
    case "modern":
      return (
        <>
          {row(4, (i) => (
            <g transform={`translate(${(i - 2) * 31} ${[51, 34, 19, 44][i]})`}>
              <path d="M0 80V5L25 0V80Z" />
              {row(10, (j) => (
                <rect
                  x="3"
                  y={9 + 6 * j}
                  width="16"
                  height="2"
                  fill="var(--light)"
                  opacity=".45"
                />
              ))}
            </g>
          ))}
          {kind === "sail" && (
            <path d="M44 96L60 8L59 30Q98 75 54 96L56 39Q74 75 54 96Z" />
          )}
        </>
      );
    case "light":
      return (
        <>
          <path d="M-21 99L-12 36H12L21 99ZM-16 36V32H16V36ZM-10 32V21L0 14L10 21V32Z" />
          <path
            d="M-6 24h12v7H-6ZM-14 50h28l2 12h-32ZM-17 73h34l2 12h-38Z"
            fill="var(--light)"
          />
        </>
      );
    case "mill":
    case "kilns":
      return (
        <>
          <path d="M-80 98V61L-56 49V61L-32 49V61L-8 49V61L16 49V61L40 49V98ZM-64 49L-61 18H-54L-52 49ZM-26 55L-24 28H-18L-16 55Z" />
          {row(13, (i) => (
            <rect
              x={i * 9 - 76}
              y="67"
              width="4"
              height="6"
              fill="var(--light)"
              opacity=".7"
            />
          ))}
          {kind === "kilns" ? (
            row(3, (i) => (
              <path
                transform={`translate(${12 + i * 25} ${(i % 2) * 13})`}
                d="M0 88Q-4 71 4 56L8 34H18L22 56Q30 73 26 88Z"
              />
            ))
          ) : (
            <Tower x={38} y={36} roof="castle" w={29} />
          )}
        </>
      );
    case "crescent":
      return (
        <>
          <path d="M-90 90V49Q0 71 90 49V90Z" />
          {row(29, (i) => (
            <path
              d={`M${i * 6 - 85} ${64 - (i - 14) ** 2 / 17}V90`}
              stroke="var(--light)"
              opacity=".67"
              strokeWidth="2.6"
            />
          ))}
        </>
      );
    case "castle":
      return (
        <>
          <path d="M-94 90L-48 68L47 58L106 96ZM-65 81V54H57V84Z" />
          <Tower x={-42} y={41} roof="castle" />
          <Tower x={-17} y={30} w={36} roof="castle" />
          <Tower x={33} y={43} roof="castle" />
          <path d="M2 25V8L22 13L4 18V25Z" />
        </>
      );
    default: {
      const dome = ["college", "dome", "pavilion"].includes(kind);
      return (
        <>
          <path d="M-68 86V60L-48 43H39L65 60V99Z" />
          <Tower x={-59} y={51} w={17} roof={dome ? "dome" : "flat"} />
          <Tower
            x={36}
            y={47}
            w={17}
            roof={kind === "pavilion" ? "dome" : "flat"}
          />
          <Tower
            x={dome ? -22 : -13}
            y={kind === "spire" ? 53 : dome ? 43 : 29}
            w={dome ? 44 : 26}
            roof={dome ? "dome" : kind === "spire" ? "spire" : "flat"}
          />
          {kind === "college" && <Tower x={65} y={59} roof="spire" w={12} />}
          {row(5, (i) => (
            <rect
              fill="var(--light)"
              opacity=".67"
              x={i * 9 - 23}
              y="68"
              width="4"
              height="10"
            />
          ))}
        </>
      );
    }
  }
}
export default function Poster({ city, slot }: { city: City; slot: number }) {
  const [sky, light, far, mid, ink] = palettes[slot];
  const seed = Math.abs(Math.round(city.lon * 500));
  const water = [
    "port",
    "sail",
    "pier",
    "light",
    "cranes",
    "bridge",
    "arch",
    "wheel",
  ].includes(city.art);
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 300 103"
      preserveAspectRatio="xMidYMid slice"
      style={{ "--light": light } as React.CSSProperties}
    >
      <rect width="300" height="103" fill={sky} />
      <circle cx={slot % 2 ? 84 : 216} cy="43" r="29" fill={light} />
      {row(4, (i) => (
        <path
          transform={`translate(${((seed + 83 * i) % 315) - 30} ${13 + ((i * 29 + seed) % 36)}) scale(${i % 2 ? 0.8 : 0.57})`}
          d="M-50 0h18q7-10 19-7 17-17 32 0 13-3 20 4L69 0Z"
          fill={light}
          opacity=".55"
        />
      ))}
      <path
        fill={far}
        d="M0 47L24 53L44 50L80 65L101 57L154 64L218 46L246 53L300 36V104H0Z"
      />
      <g fill={mid}>
        {row(30, (i) => (
          <path
            transform={`translate(${i * 11 - 5} ${49 + ((i * 23 + seed) % 19) + Math.sin(i * 0.12) * 9})`}
            d="M0 30V6l6-6 6 6v24Z"
          />
        ))}
      </g>
      <g
        fill={ink}
        color={ink}
        transform={`translate(${slot % 2 ? 176 : 133} 0)`}
      >
        <Landmark kind={city.art} />
      </g>
      {water ? (
        <>
          <rect y="89" width="300" height="20" fill={mid} />
          {row(25, (i) => (
            <path
              stroke={light}
              opacity=".7"
              d={`M${(i * 59 + seed) % 299} ${90 + ((i * 17) % 14)}h${8 + (i % 6) * 3}`}
            />
          ))}
        </>
      ) : (
        <g fill={ink}>
          {row(18, (i) => (
            <g
              transform={`translate(${i * 18 - 8} ${69 + ((seed + i * 13) % 12)})`}
            >
              <path d="M0 37V7l8-7 9 7v-4h2v34Z" />
              <rect
                x="6"
                y="12"
                width="3"
                height="4"
                opacity=".53"
                fill={light}
              />
            </g>
          ))}
          <path d="M0 100Q99 79 300 97V104H0Z" />
        </g>
      )}
      <g
        stroke={ink}
        fill="none"
        strokeWidth="1.7"
        transform={`translate(${slot % 2 ? 243 : 62} 30)`}
      >
        <path d="M-9 0q6 0 9 5 4-6 10-6M6-8q4 0 6 3 2-4 7-4M-19 10q4 0 6 3 2-4 7-4" />
      </g>
    </svg>
  );
}

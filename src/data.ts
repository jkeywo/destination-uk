import entries from "./cities.json" with { type: "json" };
import { stations } from "./game.ts";
export const cities = entries;
export type City = (typeof cities)[number];
const named = (n: string) => cities.find((c) => c.name === n)!;
const capitalNames = ["Greater London", "Cardiff", "Belfast", "Edinburgh"];
const capitalCities = capitalNames.map(named);
const brum = named("Birmingham");
const rad = Math.PI / 180;
function miles(a: City, b: City) {
  const dLat = (a.lat - b.lat) * rad,
    dLon = (a.lon - b.lon) * rad;
  return (
    7917.5 *
    Math.asin(
      Math.sqrt(
        Math.sin(dLat / 2) ** 2 +
          Math.cos(a.lat * rad) *
            Math.cos(b.lat * rad) *
            Math.sin(dLon / 2) ** 2,
      ),
    )
  );
}
const yes = (v: boolean) => (v ? "Yes" : "No");
function round(n: number, step: number) {
  return (Math.round(n / step) * step).toLocaleString("en-GB");
}
export function answer(a: City, id: number, option = ""): string {
  switch (id) {
    case 0:
      return round(a.population, a.population < 10000 ? 100 : 1000);
    case 1:
      return a.home;
    case 2:
      return a.industry;
    case 3:
      return a.age + " years";
    case 4:
      return yes(
        stations.includes(option) &&
          a.rail.includes("EKSPWVLMCF"[stations.indexOf(option)]),
      );
    case 5:
      return [...capitalCities]
        .sort((x, y) => miles(a, x) - miles(a, y))[0]
        .name.replace("Greater ", "");
    case 6:
      return String(cities.filter((b) => a !== b && miles(a, b) <= 25).length);
    case 7:
      return yes(a.coast <= 10);
    case 8:
      return round(a.elevation, 5) + " m";
    case 9:
      return yes(
        (
          {
            North: a.lat > brum.lat,
            South: a.lat < brum.lat,
            East: a.lon > brum.lon,
            West: a.lon < brum.lon,
          } as Record<string, boolean>
        )[option],
      );
    case 10: {
      const d = miles(a, capitalCities[0]);
      return d > 0 && d < 2.5 ? "< 5 miles" : round(d, 5) + " miles";
    }
    case 11:
      return a.status;
    case 12:
      return yes(a.footballMiles <= 5);
    case 13:
      return a.university;
    case 14:
      return yes(!!a.roman);
    case 15:
      return a.history;
    default:
      throw new Error("Unknown card");
  }
}

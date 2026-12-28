import entries from "./cities.json" with { type: "json" };
import historySources from "./historySources.json" with { type: "json" };
import { cityRadiusMiles, stations } from "./game.ts";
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
const nearby = (a: City) =>
  cities.filter((b) => a !== b && miles(a, b) <= cityRadiusMiles).length;
const fromLondon = (a: City) => miles(a, capitalCities[0]);

// Inclusive percentiles with linear interpolation, before display rounding.
export function quartiles(values: number[]) {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);
  if (!sorted.length) throw new Error("No numeric answers");
  return [25, 50, 75].map((percentile) => {
    const rank = ((sorted.length - 1) * percentile) / 100;
    const low = Math.floor(rank);
    return {
      percentile,
      value:
        sorted[low] + (rank - low) * (sorted[Math.ceil(rank)] - sorted[low]),
    };
  });
}
function scale(
  measure: (city: City) => number,
  format: (value: number) => string = (n) => String(Math.round(n)),
) {
  return quartiles(cities.map(measure)).map(({ percentile, value }) => ({
    percentile,
    label: format(value),
  }));
}
const rainfall = (n: number) => round(n, 50) + " mm";
const percentage = (n: number) => Math.round(n) + "%";
export const scales: Partial<Record<number, ReturnType<typeof scale>>> = {
  0: scale(
    (c) => c.population,
    (n) => Math.round(n / 1000) + "k",
  ),
  2: scale((c) => c.rainfallMm, rainfall),
  3: scale((c) => c.higherQualificationsPct, percentage),
  6: scale(nearby),
  10: scale(fromLondon, (n) => Math.round(n) + " mi"),
  13: scale((c) => Number(c.university)),
};
const notes = "https://github.com/jkeywo/destination-uk/blob/main/DATA.md";
export function source(c: City, id: number): string {
  switch (id) {
    case 2:
      return "https://www.worldclim.org/data/worldclim21.html";
    case 0:
    case 1:
    case 3:
      if (id === 3 && c.nation === "NIR")
        return "https://www.nisra.gov.uk/publications/census-2021-main-statistics-qualifications-tables";
      if (c.nation === "SCT")
        return id === 0
          ? "https://www.nrscotland.gov.uk/publications/2022-census-geography-products/"
          : "https://www.scotlandscensus.gov.uk/documents/2022-output-area-data/";
      if (c.nation === "NIR")
        return "https://www.nisra.gov.uk/publications/census-2021-main-statistics-settlements-and-wards-northern-ireland";
      if (c.code === "E12000007" || c.code === "E09000001")
        return "https://www.nomisweb.co.uk/sources/census_2021_bulk";
      return "https://www.ons.gov.uk/peoplepopulationandcommunity/housing/datasets/townsandcitiescharacteristicsofbuiltupareasenglandandwalescensus2021";
    case 4:
      return notes + "#rail";
    case 5:
    case 6:
    case 8:
    case 9:
    case 10:
      return notes + "#geography";
    case 7:
      return "https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-coastline/";
    case 11:
      return c.name === "Greater London"
        ? "https://en.wikipedia.org/wiki/Greater_London"
        : "https://en.wikipedia.org/wiki/List_of_cities_in_the_United_Kingdom";
    case 12:
      return "https://en.wikipedia.org/wiki/List_of_Premier_League_stadiums";
    case 13:
      if (c.name === "Oxford") return "https://www.ox.ac.uk/about/the-university/history";
      return c.university === "None"
        ? "https://www.universitiesuk.ac.uk/about-us/our-members"
        : "https://en.wikipedia.org/wiki/List_of_universities_in_the_United_Kingdom_by_date_of_foundation";
    case 14:
      return c.roman
        ? "https://pleiades.stoa.org/places/" + c.roman
        : "https://pleiades.stoa.org/downloads";
    case 15:
      return historySources[c.code as keyof typeof historySources];
    default:
      throw new Error("Unknown source");
  }
}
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
      return rainfall(a.rainfallMm);
    case 3:
      return percentage(a.higherQualificationsPct);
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
      return String(nearby(a));
    case 7:
      return yes(a.coast <= 10);
    case 8:
      return cities
        .filter((other) => other.code !== a.code)
        .reduce((best, other) =>
          miles(a, other) < miles(a, best) ? other : best,
        ).name[0];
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
      const d = fromLondon(a);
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

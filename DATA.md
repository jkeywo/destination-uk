# City handbook

The [76 records](src/cities.json) contain the values used for play. [The answer functions](src/data.ts) calculate distances, comparisons and display rounding. Each city has one historical clue. Changes to railway service, academic institutions and archaeological evidence are not reflected automatically.

## Coverage

The [Cabinet Office list](https://www.gov.uk/government/publications/list-of-cities/list-of-cities-html) is the starting point. This edition uses Greater London and the City of London instead of separately listing Westminster. Greater London is an administrative area formed in 1965, includes the Square Mile and has no city-status grant of its own. Both count as distinct cards when counting neighbours. The two Bangors have separate records.

## Census

Contains public sector information licensed under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/). Source data © Crown copyright, Office for National Statistics, National Records of Scotland and Northern Ireland Statistics and Research Agency. The statistics have been processed for this game. This is not an official publication.

- England and Wales outside London, 60 built-up areas. [ONS Census 2021 towns and cities](https://www.ons.gov.uk/peoplepopulationandcommunity/housing/datasets/townsandcitiescharacteristicsofbuiltupareasenglandandwalescensus2021), tables 1, 5 and 7, sheets c and d. Cambridge, Preston and Newport are disambiguated by their parent areas.
- [Nomis Census 2021](https://www.nomisweb.co.uk/sources/census_2021_bulk) TS001, TS044 and TS067. Greater London uses the region and City of London uses the local authority.
- Scotland, eight localities. [NRS Census 2022 Index](https://www.nrscotland.gov.uk/publications/2022-census-geography-products/) links output areas to census localities via CLOC2022. Sum output area resident totals and [2022 output area tables](https://www.scotlandscensus.gov.uk/documents/2022-output-area-data/) UV402 and UV501 for housing and qualifications. A dash in count cells indicates zero.
- Northern Ireland, six settlements. [NISRA Census 2021 settlement tables](https://www.nisra.gov.uk/publications/census-2021-main-statistics-settlements-and-wards-northern-ireland), MS-A01, MS-E06 and MS-G01. Combine the flat subtypes.

The code field identifies the statistical area. These are different national geographies and census years. Housing compares households. Population rounds to the nearest 1,000 or nearest 100 below 10,000.

Higher qualifications are shown as a whole percentage of residents aged 16 and over. England, Wales and Northern Ireland use Level 4 and above, including HNCs, HNDs and degrees. For Scotland, add the UV501 categories for further education and sub-degree higher education, and degree level or above. [Scottish qualification categories](https://www.scotlandscensus.gov.uk/metadata/highest-level-of-qualification/) differ, so comparisons are approximate.

## Rainfall

Annual precipitation estimates use [WorldClim 2.1](https://www.worldclim.org/data/worldclim21.html) (Fick and Hijmans, 2017, [doi:10.1002/joc.5086](https://doi.org/10.1002/joc.5086)). Sum the twelve monthly means for 1970–2000 from the 2.5 arc-minute precipitation grids at the city centre coordinates. The values include snow as water equivalent. Round answers and quartile labels to the nearest 50 mm.

## Geography

[City measurements](src/cities.json) · [Distance calculations](src/data.ts)

Coordinates and representative point elevations adapted from [GeoNames](https://www.geonames.org/export/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Brighton represents Brighton & Hove, central London represents Greater London. Capital and neighbour calculations use straight-line great-circle distances, with the same reference point for every question. The nearest city is the closest of the other 75 destinations, measured before rounding. The answer is the first letter of its name as printed on the card. Birmingham is neither north, south, east nor west of itself. London distance rounds to five miles. Scale marks show the 25th, 50th and 75th percentiles of the unrounded data across the deck, using linear interpolation. The university scale uses all recorded years and excludes None. [Oxford](https://www.ox.ac.uk/about/the-university/history) uses 1096, the earliest documented teaching date. Repeated quartile values are possible.

Coast is the approximate shortest distance in miles from the centre to a [Natural Earth 1:10m coastline](https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-coastline/) segment. This includes mapped estuaries. City centres, coastline generalisation and elevation samples can produce borderline results.

## History, culture and transport

- [City dates](https://en.wikipedia.org/wiki/List_of_cities_in_the_United_Kingdom) use conventional dates of grant, recognition or restoration. [Parliament's briefing](https://commonslibrary.parliament.uk/research-briefings/cbp-11240/) describes the historical ambiguities. Ancient means there is no single useful grant date. Photographs are credited in [the photo register](public/photos.html).
- [University chronology](https://en.wikipedia.org/wiki/List_of_universities_in_the_United_Kingdom_by_date_of_foundation), [Universities UK](https://www.universitiesuk.ac.uk/about-us/our-members) and [Discover Uni](https://discoveruni.gov.uk/). Use university status at a main institutional base, not the earliest teaching date or a satellite campus. Recognised predecessors count through mergers. Examples include Warwick in Coventry, the federal University of Wales in Cardiff, and the Open University in Milton Keynes. These are curated judgments.
- Football distances are calculated using historic [Premier League ground locations](https://en.wikipedia.org/wiki/List_of_Premier_League_stadiums) and include former venues. A match within five miles counts regardless of the club's address.
- Roman site identifiers refer to [Pleiades](https://pleiades.stoa.org/downloads) place records at https://pleiades.stoa.org/places/ followed by the ID. Derived from the Pleiades gazetteer by the Pleiades contributors, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Within three miles, count a recorded Roman settlement, vicus or fort, including [Roman Bath](https://historicengland.org.uk/listing/heritage-gateway/results/record/f47f405f-d030-4528-9054-1126aee5bfb8/66571). Exclude isolated finds, roads, villas and temporary camps. A negative answer means no qualifying match in this snapshot, not proof of absence.

## Rail

Rail is a fixed, hand-curated route list for the ten station choices, including through trains and scheduled sleepers. In order, EKSPWVLMCF stands for Euston, King's Cross, St Pancras, Paddington, Waterloo, Victoria, Liverpool Street, Marylebone, Charing Cross and Fenchurch Street. Another station in the destination area must be served without a change. The list does not model live disruption or exceptional diversions. References include [National Rail](https://www.nationalrail.co.uk/travel-information/timetables/), [LNER](https://www.lner.co.uk/globalassets/lner2903-lner-route-map-update.pdf), [Avanti](https://www.avantiwestcoast.co.uk/travel-information/plan-your-journey/timetables), [Thameslink](https://www.thameslinkrailway.com/-/media/gtr/files/gtr-network-route-map/gtr-network-map.pdf), [Chiltern](https://www.chilternrailways.co.uk/birmingham-moor-st-london-marylebone) and [Caledonian Sleeper](https://www.sleeper.scot/travel-updates/all-timetables/).

All data is bundled at build time. Raw source archives, uploaded photos and live player state are not part of the repository.

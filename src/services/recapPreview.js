export function createRecapPreview(year) {
  const orbit = { id: 'preview-orbit', title: 'Little Orbit', image: null, rating: 5, date: `${year}-03-15`, platform: 'PlayStation 5', hours: 38, achievements: 19, achievementKind: 'trophies_psn' };
  const relay = { id: 'preview-relay', title: 'Comet Relay', image: null, rating: 4, date: `${year}-02-02`, platform: 'PC', hours: 22, achievements: 32, achievementKind: 'achievements_steam' };
  const atlas = { id: 'preview-atlas', title: 'Starbound Atlas', image: null, rating: 4, date: `${year}-02-20`, platform: 'Nintendo Switch', hours: 16 };
  const activity = {
    1: { active: 1, started: 1, finished: 0 },
    2: { active: 2, started: 2, finished: 2 },
    3: { active: 1, started: 0, finished: 1 },
    8: { active: 1, started: 1, finished: 0 },
    10: { active: 1, started: 1, finished: 0 },
    12: { active: 1, started: 0, finished: 1 },
  };

  return {
    version: 1,
    available: true,
    preview: true,
    year,
    rangeStart: `${year}-01-01`,
    rangeEndExclusive: `${year}-12-15`,
    totals: { games: 6, added: 6, started: 5, finished: 4, finishedStarted: 4, hours: 126 },
    first: { id: orbit.id, title: orbit.title, image: orbit.image, date: `${year}-01-05`, kind: 'started' },
    firstFinished: relay,
    months: Array.from({ length: 12 }, (_, index) => {
      const month = index + 1;
      return { month, active: 0, started: 0, finished: 0, ...activity[month] };
    }),
    topMonth: 2,
    genres: [
      { name: 'Adventure', count: 3, hours: 73 }, { name: 'RPG', count: 2, hours: 57 },
      { name: 'Puzzle', count: 2, hours: 35 }, { name: 'Action', count: 1, hours: 22 },
      { name: 'Simulation', count: 1, hours: 16 },
    ],
    platforms: [{ name: 'PC', count: 2, hours: 54 }, { name: 'PlayStation 5', count: 2, hours: 56 }, { name: 'Nintendo Switch', count: 1, hours: 16 }],
    tasteProfile: { genreCount: 5, blend: { first: 'Adventure', second: 'RPG', count: 2 } },
    tasteShift: { first: 'Adventure', second: 'RPG' },
    favorites: [orbit, relay, atlas],
    finale: null,
    surprises: [
      { id: orbit.id, title: orbit.title, image: orbit.image, date: orbit.date, kind: 'gem', value: 74 },
      { id: relay.id, title: relay.title, image: relay.image, date: relay.date, kind: 'quick' },
    ],
  };
}

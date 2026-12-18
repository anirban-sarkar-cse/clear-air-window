const test = require("node:test");
const assert = require("node:assert/strict");
const { freshness, evaluate, rankGrounds, explain } = require("./logic.js");

test("freshness boundaries match the page explanation", () => {
  assert.equal(freshness(60).label, "Fresh");
  assert.equal(freshness(61).label, "Aging");
  assert.equal(freshness(180).label, "Aging");
  assert.equal(freshness(181).label, "Stale");
});

test("ranking favors a trustworthy nearby reading when AQI values are similar", () => {
  const grounds = [
    { id: "near", name: "Nearby", aqi: 120, minutesAgo: 20, distanceKm: 0.8 },
    { id: "far", name: "Far and stale", aqi: 100, minutesAgo: 290, distanceKm: 6.4 }
  ];
  const ranked = rankGrounds(grounds, { factor: 1 });
  assert.equal(ranked[0].id, "near");
  assert.equal(evaluate(grounds[1], { factor: 1 }).reliability, 32);
});

test("time slot factor changes the estimated AQI", () => {
  const ground = { aqi: 150, minutesAgo: 10, distanceKm: 1 };
  assert.equal(evaluate(ground, { factor: 0.8 }).estAqi, 120);
});

test("recommendation explanation is generated for ranked grounds", () => {
  const grounds = [
    { id: "near", name: "Nearby", aqi: 120, minutesAgo: 20, distanceKm: 0.8 },
    { id: "far", name: "Far and stale", aqi: 100, minutesAgo: 290, distanceKm: 6.4 }
  ];
  const copy = explain(rankGrounds(grounds, { factor: 1 })).join(" ");
  assert.match(copy, /Nearby has the best ranking score/);
  assert.match(copy, /Far and stale shows a lower raw AQI/);
});

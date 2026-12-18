// Ranking calculations are kept separate from the page so they can be tested.
function freshness(min) {
  if (min <= 60) return { label: "Fresh", penalty: 0, css: "fresh" };
  if (min <= 180) return { label: "Aging", penalty: 15, css: "aging" };
  return { label: "Stale", penalty: 40, css: "stale" };
}
function distancePenalty(km) { return km <= 2 ? 0 : km <= 5 ? 12 : 28; }
function aqiBand(aqi) {
  if (aqi <= 50) return { name: "Good", css: "b1" };
  if (aqi <= 100) return { name: "Satisfactory", css: "b2" };
  if (aqi <= 200) return { name: "Moderate", css: "b3" };
  if (aqi <= 300) return { name: "Poor", css: "b4" };
  if (aqi <= 400) return { name: "Very poor", css: "b5" };
  return { name: "Severe", css: "b6" };
}
function ageText(min) {
  if (min < 60) return min + " min ago";
  const h = Math.floor(min / 60), m = min % 60;
  return h + " h" + (m ? " " + m + " min" : "") + " ago";
}
function evaluate(g, slot) {
  const f = freshness(g.minutesAgo);
  const reliability = 100 - f.penalty - distancePenalty(g.distanceKm);
  const estAqi = Math.round(g.aqi * slot.factor);
  const caution = Math.round((100 - reliability) * 0.5);
  const confidence = reliability >= 80 ? "High" : reliability >= 55 ? "Medium" : "Low";
  return { ...g, f, reliability, estAqi, caution, score: estAqi + caution, confidence,
    band: aqiBand(estAqi), readingTime: new Date(Date.now() - g.minutesAgo * 60000) };
}
function rankGrounds(grounds, slot) {
  return grounds.map(g => evaluate(g, slot)).sort((a, b) => a.score - b.score);
}
function explain(ranked) {
  const best = ranked[0];
  const lowestRaw = [...ranked].sort((a, b) => a.estAqi - b.estAqi)[0];
  const parts = [`${best.name} has the best ranking score (${best.score}): an estimated AQI of ${best.estAqi} plus a caution of ${best.caution} for data reliability. Its reading is ${best.f.label.toLowerCase()} (${ageText(best.minutesAgo)}) from a station ${best.distanceKm} km away.`];
  if (lowestRaw.id !== best.id) {
    parts.push(`${lowestRaw.name} shows a lower raw AQI (${lowestRaw.estAqi}), but its reading is ${lowestRaw.f.label.toLowerCase()} and the station is ${lowestRaw.distanceKm} km away, so it is trusted less (reliability ${lowestRaw.reliability}/100).`);
  }
  const next = ranked[1];
  if (next && next.score - best.score <= 5) parts.push(`${next.name} is very close (score ${next.score}), so either is a reasonable pick.`);
  if (best.confidence === "Low") parts.push("Confidence is low for every option. Treat this as a rough guide and check a trusted local source.");
  return parts;
}
if (typeof module !== "undefined") module.exports = { freshness, distancePenalty, aqiBand, ageText, evaluate, rankGrounds, explain };

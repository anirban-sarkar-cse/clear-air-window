// ---- UI ----
const $ = id => document.getElementById(id);
const campusSel = $("campus"), slotSel = $("slot");
SAMPLE_DATA.campuses.forEach(c => campusSel.add(new Option(c.name, c.id)));
SAMPLE_DATA.slots.forEach(s => slotSel.add(new Option(s.label, s.id)));

function render() {
  const campus = SAMPLE_DATA.campuses.find(c => c.id === campusSel.value);
  const slot = SAMPLE_DATA.slots.find(s => s.id === slotSel.value);
  const ranked = rankGrounds(campus.grounds, slot);
  const best = ranked[0];

  $("reco").innerHTML = `
    <p class="kicker">Suggested ground for ${slot.label}</p>
    <h2>${best.name}</h2>
    <p class="why-title">Why this ground</p>
    ${explain(ranked).map(p => `<p>${p}</p>`).join("")}`;

  $("cards").innerHTML = ranked.map((g, i) => `
    <article class="card ${g.band.css}${i === 0 ? " top-pick" : ""}" aria-label="${g.name}">
      <header><h3>${g.name}</h3>${i === 0 ? '<span class="pick">Suggested</span>' : ""}</header>
      <p class="aqi"><span class="num">${g.estAqi}</span> <span class="band">${g.band.name}</span></p>
      <p class="small">Estimated AQI for this time (sample reading ${g.aqi})</p>
      <dl>
        <dt>Nearest station</dt><dd>${g.station}</dd>
        <dt>Station distance</dt><dd>${g.distanceKm} km</dd>
        <dt>Reading taken</dt><dd>${g.readingTime.toLocaleTimeString([], {hour: "2-digit", minute: "2-digit"})} (${ageText(g.minutesAgo)})</dd>
        <dt>Freshness</dt><dd><span class="tag ${g.f.css}">${g.f.label}</span></dd>
        <dt>Reliability</dt><dd>${g.reliability}/100 (${g.confidence} confidence)</dd>
        <dt>Ranking score</dt><dd>${g.score} (lower is better)</dd>
      </dl>
    </article>`).join("");
}
campusSel.addEventListener("change", render);
slotSel.addEventListener("change", render);
render();




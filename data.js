// SAMPLE DATA ONLY. Not real measurements.
// minutesAgo is relative to page load so the Fresh/Aging/Stale demo always works.
// To go live later, replace this object with a fetch() to your API (see AWS plan).
const SAMPLE_DATA = {
  slots: [
    { id: "early",   label: "Early morning (6-8 am)", factor: 1.15 },
    { id: "late",    label: "Late morning (10 am-12 pm)", factor: 0.88 },
    { id: "after",   label: "Afternoon (3-5 pm)", factor: 0.80 },
    { id: "evening", label: "Evening (6-8 pm)", factor: 1.10 }
  ],
  campuses: [
    { id: "riverside", name: "Riverside University", grounds: [
      { id: "r1", name: "Main Oval",   station: "Riverside Gate",     distanceKm: 0.8, aqi: 168, minutesAgo: 20 },
      { id: "r2", name: "Hostel Lawn", station: "Ring Road Hospital", distanceKm: 6.4, aqi: 132, minutesAgo: 290 },
      { id: "r3", name: "East Nets",   station: "Sector 9 Monitor",   distanceKm: 2.1, aqi: 149, minutesAgo: 95 }
    ]},
    { id: "highland", name: "Highland Institute", grounds: [
      { id: "h1", name: "Cricket Nets",  station: "Institute Roof",  distanceKm: 1.2, aqi: 96,  minutesAgo: 40 },
      { id: "h2", name: "Staff Ground",  station: "Market Square",   distanceKm: 0.5, aqi: 110, minutesAgo: 15 },
      { id: "h3", name: "Practice Pitch", station: "Valley Highway", distanceKm: 8.0, aqi: 88,  minutesAgo: 45 },
      { id: "h4", name: "Old Parade Ground", station: "Civil Lines", distanceKm: 3.4, aqi: 101, minutesAgo: 230 }
    ]}
  ]
};

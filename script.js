// Organic Roots - script.js
// One file for the whole site. Each part checks first if its page is open.

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);

// Fade sections in as you scroll down
const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add("show");
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.15 });

$$(".fade").forEach((el) => observer.observe(el));


// ---------- Markets page ----------
const searchBox = $("#market-search");
const chips = $$(".chip[data-filter]");

function filterMarkets(text) {
  const search = text.toLowerCase().trim();
  let shown = 0;

  $$(".market-card").forEach((card) => {
    const match = card.dataset.info.includes(search);
    card.hidden = !match;
    if (match) shown++;
  });

  $("#no-results").hidden = shown > 0;
}

if (searchBox) {
  chips[0].classList.add("active"); // "All" is selected at the start

  searchBox.addEventListener("input", () => {
    chips.forEach((chip) => chip.classList.remove("active"));
    filterMarkets(searchBox.value);
  });

  chips.forEach((chip) => {
    chip.addEventListener("click", () => {
      chips.forEach((c) => c.classList.toggle("active", c === chip));
      searchBox.value = chip.dataset.filter;
      filterMarkets(chip.dataset.filter);
    });
  });
}


// ---------- Connect page ----------
const form = $("#interest-form");

if (form) {
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = $("#name").value.trim();
    const role = $("#role").value;

    $("#form-message").textContent = name && role
      ? `Thanks, ${name}! You signed up as: ${role}.`
      : "Please enter your name and choose a role.";

    if (name && role) form.reset();
  });
}


// ---------- Map page ----------
const places = [
  { name: "Downtown Bridgeport Farmers Market", type: "market", lat: 41.1786, lng: -73.1896,
    when: "Thursday · 10:30 AM–2 PM · July–Oct", info: "McLevy Green, 102 Bank Street, Bridgeport.",
    tags: ["SNAP/EBT", "Benefit doubling"] },
  { name: "East Side Farmers Market", type: "market", lat: 41.1906, lng: -73.1775,
    when: "Wednesday · 10 AM–2 PM · July–Oct", info: "752 East Main Street, Bridgeport.",
    tags: ["SNAP/EBT", "Benefit doubling"] },
  { name: "Farmers' Market of Black Rock", type: "market", lat: 41.1554, lng: -73.2193,
    when: "Saturday · 9 AM–1 PM · June–Oct", info: "St. Ann's Field, 481 Brewster Street, Bridgeport.",
    tags: ["SNAP/EBT", "Senior FMNP"] },
  { name: "Reservoir Community Farm", type: "farm", lat: 41.2131, lng: -73.2064,
    when: "Farm stand · Saturday · 10 AM–2 PM · June–Oct",
    info: "Bridgeport's urban farm, run by Green Village Initiative. Grown in Bridgeport for Bridgeport.",
    tags: ["Urban farm", "Volunteering"] },
  { name: "Silverman's Farm", type: "farm", lat: 41.25, lng: -73.279,
    when: "Country market · 9 AM–5 PM · March–January",
    info: "Family farm since the 1920s in Easton: pick-your-own fruit, cider and an animal farm.",
    tags: ["Orchard", "Pick your own", "Cider"] },
  { name: "Sport Hill Farm", type: "farm", lat: 41.2586, lng: -73.2826,
    when: "Farm stand · Open seasonally", info: "Family farm in Easton with a farm stand, CSA and fresh local produce.",
    tags: ["Farm stand", "CSA", "Eggs"] }
];

const colors = { market: "#df6944", farm: "#2e594a", you: "#2563eb" };
const downtown = { lat: 41.1792, lng: -73.1894 };

// Distance in miles between two points (haversine formula)
function milesBetween(a, b) {
  const rad = (deg) => deg * Math.PI / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 3958.8 * 2 * Math.asin(Math.sqrt(h));
}

// Small round pin in our colors
const pin = (color) => L.divIcon({
  className: "custom-pin",
  html: `<div style="width:18px;height:18px;border-radius:50%;background:${color};border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.3)"></div>`,
  iconSize: [18, 18]
});

if ($("#local-map") && window.L) {
  const map = L.map("local-map");
  // Street map from Esri (free, no API key needed)
  L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}", {
    attribution: 'Tiles &copy; <a href="https://www.esri.com" target="_blank" rel="noopener">Esri</a>',
    maxZoom: 19
  }).addTo(map);

  const pins = L.layerGroup().addTo(map);
  const allPlaces = L.latLngBounds(places.map((p) => [p.lat, p.lng]));
  let from = downtown;   // where distances are measured from
  let filter = "all";
  let youMarker = null;

  function showPlaces() {
    pins.clearLayers();
    const list = $("#map-locations-list");
    list.innerHTML = "";

    places
      .filter((p) => filter === "all" || p.type === filter)
      .map((p) => ({ ...p, miles: milesBetween(from, p) }))
      .sort((a, b) => a.miles - b.miles)
      .forEach((p) => {
        const marker = L.marker([p.lat, p.lng], { icon: pin(colors[p.type]) })
          .bindPopup(`<strong>${p.name}</strong><br><small>${p.when}</small><br>${p.info}`)
          .addTo(pins);

        const card = document.createElement("article");
        card.className = "card place-card";
        card.innerHTML = `
          <div class="card-top">
            <span class="small-title">${p.type === "market" ? "Farmers' Market" : "Local Farm"}</span>
            <span class="distance">${p.miles.toFixed(1)} mi away</span>
          </div>
          <h3>${p.name}</h3>
          <p>${p.info}</p>
          <div class="tags">${p.tags.map((t) => `<span class="tag">${t}</span>`).join("")}</div>`;

        card.addEventListener("click", () => {
          $$(".place-card").forEach((c) => c.classList.remove("selected"));
          card.classList.add("selected");
          map.setView([p.lat, p.lng], 14);
          marker.openPopup();
        });

        list.appendChild(card);
      });
  }

  // All / Farmers' Markets / Local Farms buttons
  $$("[data-map-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      $$("[data-map-filter]").forEach((b) => b.classList.toggle("active", b === btn));
      filter = btn.dataset.mapFilter;
      showPlaces();
    });
  });

  // "Use my location" button
  $("#locate-btn").addEventListener("click", () => {
    const status = $("#location-status");
    status.textContent = "Finding your location...";

    navigator.geolocation.getCurrentPosition((pos) => {
      from = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      if (youMarker) youMarker.remove();
      youMarker = L.marker([from.lat, from.lng], { icon: pin(colors.you) })
        .bindPopup("<strong>You are here</strong>").addTo(map).openPopup();

      map.fitBounds(allPlaces.extend([from.lat, from.lng]), { padding: [40, 40] });
      status.textContent = "Distances are now measured from your location.";
      showPlaces();
    }, () => {
      status.textContent = "Location access denied. Distances are from downtown Bridgeport.";
    });
  });

  map.fitBounds(allPlaces, { padding: [30, 30] });
  showPlaces();
}

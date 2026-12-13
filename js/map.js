/* Home page: real map of the pharmacies listed in "Where to buy".
   Map data and tiles © OpenStreetMap contributors. */
(function () {
  "use strict";
  var el = document.getElementById("store-map");
  if (!el || !window.L) return;

  var SOL = [40.41689, -3.70348];
  var STORES = [{"n": "Farmacia Company", "lat": 40.4171489, "lon": -3.7025303}, {"n": "Antigua Farmacia de la Reina Madre", "lat": 40.415591, "lon": -3.7098018}, {"n": "Farmacia del Globo", "lat": 40.4125081, "lon": -3.699682}, {"n": "Farmacia Malasaña", "lat": 40.4241296, "lon": -3.7022544}];

  var map = L.map(el, { scrollWheelZoom: false, zoomControl: true, attributionControl: false });
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19, className: "map-tiles"
  }).addTo(map);

  function square(label, cls, size) {
    size = size || 26;
    return L.divIcon({ className: "map-pin " + cls, html: label, iconSize: [size, size], iconAnchor: [size / 2, size / 2] });
  }

  L.marker(SOL, { icon: square("", "map-pin--sol", 14), title: "Puerta del Sol", keyboard: false, zIndexOffset: -100 })
    .addTo(map).bindTooltip("Puerta del Sol", { direction: "top", offset: [0, -12] });

  var bounds = [SOL];
  STORES.forEach(function (s, i) {
    L.marker([s.lat, s.lon], { icon: square(String(i + 1), "map-pin--store"), title: s.n, keyboard: false })
      .addTo(map).bindTooltip(s.n, { direction: "top", offset: [0, -12] });
    bounds.push([s.lat, s.lon]);
  });
  map.fitBounds(bounds, { padding: [36, 36] });
})();

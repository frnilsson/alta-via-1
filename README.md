# Alta Via 1 itinerary
A static nine-day itinerary and interactive map. Open `index.html` directly, or serve this directory with `python3 -m http.server` and visit http://localhost:8000/. No build step is required.

## Files
- `index.html` contains the itinerary, caveats, references and booked-hut table. Its corrected content is visible even without JavaScript.
- `styles.css` controls the layout and profile presentation.
- `data/routes.js` contains the selected route geometry and hut markers. It is a local JavaScript data file so opening the site with `file://` does not require `fetch`.
- `map.js` initializes the map and day-card interactions.
- `assets/` contains elevation profile images; their surrounding presentation is styled separately.
- `vendor/` contains Leaflet 1.9.4 CSS and JavaScript from the previous single-file site, plus its matching control images from the pinned 1.9.4 distribution on unpkg.

Map tiles still come from OpenTopoMap and Esri and require a network connection. If the map or JavaScript cannot initialize, the itinerary remains readable but the interactive map is unavailable.

When changing the route or bookings, update the relevant narrative in `index.html` and map geometry or markers in `data/routes.js` together. Check the days, hut endpoints, selected no-ferrata finish via Bianchet and La Pissa, caveats, mobile layout, keyboard controls and fallback before publishing. Distances and conditions should be checked against current sources before hiking.

Day 6 uses an independently mapped higher Moschesin traverse. Its profile retains existing terrain estimates elsewhere and blends the upper-path terrain elevations at the joins. Distances and elevations are approximate; route and conditions are not field verified.

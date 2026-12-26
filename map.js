var COLORS = {"1": "#1b9e77", "2": "#d95f02", "3": "#7570b3", "4": "#e7298a", "5": "#66a61e", "6": "#e6ab02", "7": "#a6761d", "8": "#6b7280", "9": "#6b7280"};

var map = L.map('map', {zoomSnap: 0.1});
var INIT_BOUNDS = [[46.1389, 12.00423], [46.69972, 12.2175]];
var DAY_BOUNDS = {"1": [[46.6657, 12.08035], [46.69972, 12.09491]], "2": [[46.61201, 12.01226], [46.66635, 12.08467]], "3": [[46.52763, 12.00423], [46.61201, 12.06996]], "4": [[46.436897, 12.04045], [46.53236, 12.1277]], "5": [[46.35439, 12.01571], [46.43709, 12.12485]], "6": [[46.28525, 12.03086], [46.35755, 12.16366]], "7": [[46.26178, 12.15207], [46.28905, 12.17624]], "8": [[46.20901, 12.11436], [46.26183, 12.2174]], "9": [[46.1389, 12.1867], [46.221967, 12.2175]]};
[2,3,4].forEach(function(day) { DAY_BOUNDS[day] = L.latLngBounds(TRACKS[day].segs.flatMap(function(s) { return s.pts; })); });
DAY_BOUNDS[7] = L.latLngBounds(TRACKS[7].segs.concat(TRACKS[8].segs).flatMap(function(s) { return s.pts; })); DAY_BOUNDS[8] = L.latLngBounds(TRACKS[9].segs.flatMap(function(s) { return s.pts; })); DAY_BOUNDS[9] = DAY_BOUNDS[8];
map.fitBounds(INIT_BOUNDS, {paddingTopLeft: [15, 15], paddingBottomRight: [25, 50]});
var topo = L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
  maxZoom: 17, subdomains: 'abc',
  attribution: 'Map data &copy; OpenStreetMap contributors, SRTM | style &copy; OpenTopoMap (CC-BY-SA)'
}).addTo(map);
var sat = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
  maxZoom: 17,
  attribution: 'Imagery &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics'
});
L.control.layers({'Topographic': topo, 'Satellite': sat}).addTo(map);
// home button: back to the full-route view
var homeCtl = L.control({position: 'topright'});
homeCtl.onAdd = function(map) {
  var b = L.DomUtil.create('button', 'homebtn');
  b.innerHTML = '&#8962;';
  b.title = 'Back to full route';
  b.setAttribute('aria-label', 'Back to full route');
  L.DomEvent.disableClickPropagation(b);
  L.DomEvent.on(b, 'click', function() {
    map.flyToBounds(INIT_BOUNDS, {paddingTopLeft: [15, 15], paddingBottomRight: [25, 50], duration: 0.8});
  });
  return b;
};
homeCtl.addTo(map);

// trails first (default overlay pane), markers after -> markers stay on top
// each day is a list of segments; the ferrata segment alone is dashed
var ROUTE_LAYERS = {};
function drawSegs(key, color) {
  ROUTE_LAYERS[key] = ROUTE_LAYERS[key] || [];
  TRACKS[key].segs.forEach(function(s) {
    var opt = {color: color, weight: 4, opacity: 0.95};
    if (s.style === 'schematic') { opt.weight = 3; }
    if (s.style === 'tunnel') { opt.dashArray = '6 6'; } if (s.style === 'ferrata') { opt.color = '#c026d3'; opt.weight = 3; opt.dashArray = '7 5'; }
    if (s.style === 'alternate') { opt.color = key === '8' ? COLORS[7] : key === '9' ? COLORS[8] : '#5b7fa6'; opt.weight = 3; }
    var line = L.polyline(s.pts, opt).addTo(map);
    line._baseStyle = Object.assign({}, opt);
    ROUTE_LAYERS[key].push(line);
  });
}
function emphasizeDay(day) {
  Object.keys(ROUTE_LAYERS).forEach(function(key) {
    ROUTE_LAYERS[key].forEach(function(line) { line.setStyle(line._baseStyle); });
  });
  var keys = day === 7 ? ["7", "8"] : ((day === 8 || day === 9) ? ["9"] : [String(day)]);
  keys.forEach(function(key) {
    (ROUTE_LAYERS[key] || []).forEach(function(line) {
      line.setStyle({weight: line._baseStyle.weight + 2, opacity: 1});
      line.bringToFront();
    });
  });
}
function concatPts(key) {
  var p = [];
  TRACKS[key].segs.forEach(function(s) { p = p.concat(s.pts); });
  return p;
}
[1,2,3,4,5,6,7].forEach(function(d) { drawSegs(d, COLORS[d]); });
// Day 8 high route + ferrata spur, Day 9 high-route descent
// no-ferrata alternate: one continuous Day 8 finish via Bianchet to La Pissa
drawSegs('8');
drawSegs('9');

var dayPopups = {};
function hutSvg(color, s) {
  return '<svg width="'+s+'" height="'+s+'" viewBox="0 0 24 24">'
    + '<path d="M12 2.5 L22 11.5 H19.5 V21 H14.5 V14.5 H9.5 V21 H4.5 V11.5 H2 Z"'
    + ' fill="'+color+'" stroke="#fff" stroke-width="2.2"/></svg>';
}
function hutIcon(t) {
  var s, html;
  if (t === 'night') {           // overnight stay: green hut, slightly bigger
    s = 17; html = hutSvg('#1b7a4a', s);
  } else if (t === 'referencehut') { // nearby emergency/reference hut: hollow, never implies a route spur
    s = 13;
    html = '<svg width="'+s+'" height="'+s+'" viewBox="0 0 24 24">'
      + '<path d="M12 2.5 L22 11.5 H19.5 V21 H14.5 V14.5 H9.5 V21 H4.5 V11.5 H2 Z"'
      + ' fill="#ffffff" stroke="#222222" stroke-width="2.4"/></svg>';
  } else if (t === 'ferrata') { // ferrata start: keep purple diamond
    s = 10;
    html = '<div style="width:10px;height:10px;background:#c026d3;transform:rotate(45deg);'
      + 'border:2px solid #fff;box-shadow:0 1px 3px rgba(0,0,0,.4);"></div>';
  } else if (t === 'poi') {     // pass/landmark: small grey dot
    s = 9;
    html = '<div style="width:9px;height:9px;background:#6b7280;border-radius:50%;'
      + 'border:2px solid #fff;box-shadow:0 1px 3px rgba(0,0,0,.4);"></div>';
  } else if (t === 'start' || t === 'end') {  // start/finish: small black square
    s = 10;
    html = '<div style="width:10px;height:10px;background:#111;'
      + 'border:2px solid #fff;box-shadow:0 1px 3px rgba(0,0,0,.4);"></div>';
  } else if (t === 'decision') { // Day-8 fork: trail signpost; the complete label is attached below
    return L.divIcon({className:'', html:
      '<svg width="34" height="42" viewBox="0 0 36 44" aria-hidden="true">'
      + '<rect x="16.5" y="10" width="3" height="32" rx="1" fill="#7c4a21"/>'
      + '<polygon points="18,4 30,4 34,8 30,12 18,12" fill="#f59e0b" stroke="#92400e" stroke-width="1.2"/>'
      + '<polygon points="18,16 6,16 2,20 6,24 18,24" fill="#fbbf24" stroke="#92400e" stroke-width="1.2"/>'
      + '</svg>',
      iconSize:[34, 42], iconAnchor:[17, 38], popupAnchor:[0, -38]});
  } else if (t === 'trailend') { // practical trail finish / transport access
    s = 12;
    html = '<div style="width:12px;height:12px;background:#5b7fa6;border:2px solid #fff;'+
      'box-shadow:0 1px 3px rgba(0,0,0,.4);"></div>';
  } else if (t === 'altnight') { // alternate overnight: hollow grey-blue house
    s = 15;
    html = '<svg width="'+s+'" height="'+s+'" viewBox="0 0 24 24">'
      + '<path d="M12 2.5 L22 11.5 H19.5 V21 H14.5 V14.5 H9.5 V21 H4.5 V11.5 H2 Z"'
      + ' fill="#ffffff" stroke="#5b7fa6" stroke-width="2.4"/></svg>';
  } else {                      // other huts (on trail or nearby): black hut
    s = 13; html = hutSvg('#222222', s);
  }
  return L.divIcon({className:'', html: html, iconSize:[s,s], iconAnchor:[s/2,s/2]});
}
HUTS.forEach(function(h) {
  if (h.name === 'Bolzano Bellunese' || h.type === 'end') return;
  if (h.type === 'decision') {
    L.marker([h.lat, h.lon], {
      icon: hutIcon(h.type),
      title: 'Route junction — Day 7: Pian de Fontana to Bianchet',
      alt: 'Route junction — Day 7: Pian de Fontana to Bianchet'
    }).bindPopup('<b>Route junction — Day 7: Pian de Fontana to Bianchet</b><br>Pian de Fontana is a break on Day 7. Continue via the non-ferrata route to Bianchet for the overnight stay; check conditions with the hut keeper.')
      .addTo(map);
    return;
  }
  if (h.type === 'start' || h.type === 'end') {
    L.marker([h.lat, h.lon], {icon: hutIcon(h.type), title: h.name, alt: h.name}).bindPopup(h.type === 'start' ? 'Lago di Braies — start' : 'Belluno — trip endpoint. Transfer from La Pissa; not part of the hiking line.', {maxWidth: 150}).addTo(map);
    return;
  }
  // The map is intentionally dense at full-route scale. Solid hut icons sit on the
  // walking line; hollow huts are nearby references only and have no route spur.
  // Keep symbols visual rather than stacking overlapping tap targets.
  L.marker([h.lat, h.lon], {icon: hutIcon(h.type), interactive: false, keyboard: false,
    title: h.name, alt: h.name})
    .addTo(map);
});
// Schematic bus connection; kept separate from hiking tracks and elevation data.
var hikePts = concatPts('9');
var hikeEnd = hikePts[hikePts.length - 1];
var belluno = HUTS.find(function(h) { return h.type === 'end'; });
if (belluno && hikeEnd) {
  var busEnd = [belluno.lat, belluno.lon];
  DAY_BOUNDS[8].extend(L.latLngBounds(hikePts));
  DAY_BOUNDS[8].extend(busEnd);
  L.polyline([hikeEnd, busEnd], {color:'white', weight:7, dashArray:'1 10', opacity:0.95, interactive:false}).addTo(map);
  L.polyline([hikeEnd, busEnd], {color:'#174a5b', weight:4, dashArray:'1 10', opacity:1})
    .bindTooltip('bus', {permanent:true, direction:'right', offset:[8,0], className:'bus-label'})
    .bindPopup('Bus transfer to Belluno: schematic connection, not an exact route.', {maxWidth:150}).addTo(map);
  L.marker(hikeEnd, {icon:hutIcon('end'), title:'La Pissa - hiking finish', alt:'La Pissa - hiking finish'})
    .bindPopup('La Pissa - hiking finish. Bus transfer to Belluno.', {maxWidth:150}).addTo(map);
  L.marker(busEnd, {icon:hutIcon('altnight'), title:'Belluno - approximate city point', alt:'Belluno - approximate city point'})
    .bindPopup('Belluno - city point for transfer; hotel location not verified.', {maxWidth:150}).addTo(map);
}
// day number markers at mid-track; day cards provide the interactive detail view
[1,2,3,4,5,6,7,8].forEach(function(d) {
  var pts = d === 8 ? concatPts(8).concat(concatPts(9)) : concatPts(d);
  var mid = pts[Math.floor(pts.length/2)];
  var icon = L.divIcon({className:'', html:'<div class="daynum" style="background:'+COLORS[d]+'">'+d+'</div>',
    iconSize:[18,18], iconAnchor:[9,9]});
  L.marker(mid, {icon: icon, interactive: false, keyboard: false}).addTo(map);
});
// day cards in the right column: click expands details + frames the whole day
document.querySelectorAll('.daycard').forEach(function(card) {
  var summary = card.querySelector('.day-summary');
  summary.setAttribute('role', 'button');
  summary.setAttribute('tabindex', '0');
  summary.setAttribute('aria-expanded', 'false');
  function toggleDay() {
    card.classList.toggle('open');
    var isOpen = card.classList.contains('open');
    summary.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    var d = parseInt(card.getAttribute('data-day'), 10);
    emphasizeDay(d);
    setTimeout(function(){
      map.invalidateSize();
      map.flyToBounds(DAY_BOUNDS[d], {padding: [40, 40], duration: 0.8});
    }, 80);
  }
  summary.addEventListener('click', toggleDay);
  summary.addEventListener('keydown', function(event) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      toggleDay();
    }
  });
});

// Reveal interactive controls only after initialization succeeds.
document.documentElement.classList.add("js-ready");
map.invalidateSize();
map.fitBounds(INIT_BOUNDS, {paddingTopLeft: [15, 15], paddingBottomRight: [25, 50], animate: false});

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// A real map (OpenStreetMap). The pin stays in the middle and the customer moves the map under it,
// like in a taxi app. lat/lng: the chosen place. acc: how exact the GPS was, in metres (0 = unknown).
// onMove(lat, lng) is called when the customer has moved the map.
export default function LocationMap({ lat, lng, acc, label, onMove }) {
  const box = useRef(null);
  const map = useRef(null);
  const circle = useRef(null);
  const shown = useRef(null); // the place the map shows now, so our own updates do not move it again
  const move = useRef(onMove);
  move.current = onMove;

  useEffect(() => {
    const m = L.map(box.current, { zoomControl: true, scrollWheelZoom: 'center', touchZoom: 'center', doubleClickZoom: 'center' });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>',
      // The map service needs to know which site asks (our pages send no address by default)
      referrerPolicy: 'strict-origin-when-cross-origin',
    }).addTo(m);
    m.attributionControl.setPrefix(false);
    // Fires only when the customer drags the map or uses the arrow keys, not when we move it
    const done = () => {
      const c = m.getCenter();
      const old = shown.current;
      if (old && Math.abs(old.lat - c.lat) < 1e-6 && Math.abs(old.lng - c.lng) < 1e-6) return;
      shown.current = { lat: c.lat, lng: c.lng };
      move.current(c.lat, c.lng);
    };
    m.on('moveend', done);
    map.current = m;
    return () => {
      m.off('moveend', done);
      m.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    if (circle.current) circle.current.remove();
    circle.current = acc ? L.circle([lat, lng], { radius: acc, weight: 1, color: '#B0325E', fillOpacity: 0.08, interactive: false }).addTo(m) : null;
    const now = shown.current;
    if (now && now.lat === lat && now.lng === lng) return;
    shown.current = { lat, lng };
    m.setView([lat, lng], acc > 1000 ? 13 : acc > 200 ? 15 : 17, { animate: false });
    const c = m.getCenter();
    shown.current = { lat: c.lat, lng: c.lng };
  }, [lat, lng, acc]);

  return (
    <div className="livemap" role="group" aria-label={label}>
      <div ref={box} className="livemapbox" />
      <svg className="livepin" width="34" height="44" viewBox="-12 -30 24 31" aria-hidden="true">
        <path d="M0 0C-6-9-10-13-10-18a10 10 0 1120 0c0 5-4 9-10 18z" />
        <circle cy="-18" r="3.6" />
      </svg>
    </div>
  );
}

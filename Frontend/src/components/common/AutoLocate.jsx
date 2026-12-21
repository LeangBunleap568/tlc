import { useEffect } from "react";

// On a phone, ask for the user's location as soon as the address form opens,
// so the map pin is filled without pressing "Use my location".
// The browser shows its own "Allow location?" question; nothing happens if the user said no before.
// loc: the location view (app.cl in checkout, app.el in the profile address form). Renders nothing.
export default function AutoLocate({ loc }) {
  useEffect(() => {
    if (typeof window === "undefined" || !navigator.geolocation) return;
    const isPhone = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
    // Only when there is no pin yet and no earlier answer or error on screen
    if (!isPhone || loc.has || loc.busy || loc.hasMsg) return;

    let cancelled = false;
    const ask = () => {
      if (!cancelled) loc.detect();
    };
    if (navigator.permissions && navigator.permissions.query) {
      navigator.permissions
        .query({ name: "geolocation" })
        .then((p) => {
          if (p.state !== "denied") ask();
        })
        .catch(ask);
    } else {
      ask();
    }
    return () => {
      cancelled = true;
    };
    // Once, when the form opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}

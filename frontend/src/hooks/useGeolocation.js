import { useEffect, useState } from "react";

// Default fallback: São Paulo center (works with seed market coordinates)
const DEFAULT_COORDS = { lat: -23.5505, lng: -46.6333, fallback: true };

export default function useGeolocation() {
  const [coords, setCoords] = useState(null);
  const [status, setStatus] = useState("idle"); // idle | requesting | granted | denied | unavailable

  useEffect(() => {
    if (!("geolocation" in navigator)) {
      setStatus("unavailable");
      setCoords(DEFAULT_COORDS);
      return;
    }
    setStatus("requesting");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude, fallback: false });
        setStatus("granted");
      },
      () => {
        setCoords(DEFAULT_COORDS);
        setStatus("denied");
      },
      { timeout: 8000, maximumAge: 60000 }
    );
  }, []);

  return { coords: coords || DEFAULT_COORDS, status };
}

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MapPin, Heart, Star } from "lucide-react";
import api from "@/lib/api";
import useGeolocation from "@/hooks/useGeolocation";

export default function Markets() {
  const { coords } = useGeolocation();
  const [markets, setMarkets] = useState([]);
  const [favIds, setFavIds] = useState(new Set());
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const [m, f] = await Promise.all([
      api.get("/markets", { params: { lat: coords.lat, lng: coords.lng } }),
      api.get("/favorites"),
    ]);
    setMarkets(m.data);
    setFavIds(new Set(f.data.markets.map((x) => x.id)));
    setLoading(false);
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [coords.lat, coords.lng]);

  const toggleFav = async (e, id) => {
    e.preventDefault(); e.stopPropagation();
    const isFav = favIds.has(id);
    if (isFav) await api.delete(`/favorites/market/${id}`);
    else await api.post(`/favorites/market/${id}`);
    const next = new Set(favIds);
    isFav ? next.delete(id) : next.add(id);
    setFavIds(next);
  };

  return (
    <div className="space-y-5" data-testid="markets-page">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Mercados próximos</h1>
        <p className="text-sm text-slate-500 mt-1">Ordenados pela distância da sua localização.</p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading
          ? Array.from({ length: 6 }).map((_, i) => <div key={i} className="kalirr-card p-5 animate-pulse h-36" />)
          : markets.map((m, i) => (
              <Link
                key={m.id} to={`/app/markets/${m.id}`}
                className="kalirr-card p-5 hover:-translate-y-0.5 transition-all animate-fade-up relative"
                style={{ animationDelay: `${i * 0.04}s` }}
                data-testid={`market-row-${m.id}`}
              >
                <button onClick={(e) => toggleFav(e, m.id)} className="absolute top-3 right-3 p-2 rounded-full hover:bg-slate-100" data-testid={`fav-market-${m.id}`}>
                  <Heart className={`w-5 h-5 ${favIds.has(m.id) ? "fill-rose-500 text-rose-500" : "text-slate-400"}`} />
                </button>
                <div className="flex items-start gap-3">
                  <div className="w-12 h-12 rounded-xl bg-sky-100 flex items-center justify-center shrink-0">
                    <MapPin className="w-5 h-5 text-sky-700" />
                  </div>
                  <div className="min-w-0 flex-1 pr-7">
                    <div className="font-semibold text-slate-900 truncate">{m.name}</div>
                    <div className="text-xs text-slate-500">{m.brand}</div>
                    <div className="text-xs text-slate-500 mt-1 truncate">{m.address}</div>
                    <div className="mt-3 flex items-center gap-2 text-xs">
                      {m.distance_km != null && <span className="kalirr-chip">{m.distance_km} km</span>}
                      <span className="text-slate-500 flex items-center gap-1"><Star className="w-3 h-3 fill-amber-400 text-amber-400" />{m.rating}</span>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
      </div>
    </div>
  );
}

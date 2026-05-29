import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MapPin, ArrowRight, Sparkles, TrendingDown, Search } from "lucide-react";
import api from "@/lib/api";
import useGeolocation from "@/hooks/useGeolocation";
import { useAuth } from "@/context/AuthContext";

export default function Dashboard() {
  const { user } = useAuth();
  const { coords, status } = useGeolocation();
  const [markets, setMarkets] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const [mRes, pRes] = await Promise.all([
          api.get("/markets", { params: { lat: coords.lat, lng: coords.lng } }),
          api.get("/products"),
        ]);
        setMarkets(mRes.data);
        // top 6 best deals (lowest best_price)
        const top = [...pRes.data].filter((p) => p.best_price != null).sort((a, b) => a.best_price - b.best_price).slice(0, 6);
        setProducts(top);
      } finally {
        setLoading(false);
      }
    })();
  }, [coords.lat, coords.lng]);

  return (
    <div className="space-y-8" data-testid="dashboard">
      {/* Hero */}
      <section className="kalirr-card p-6 sm:p-8 bg-gradient-to-br from-white to-sky-50">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 justify-between">
          <div>
            <div className="kalirr-chip mb-2">
              <Sparkles className="w-3.5 h-3.5" /> Olá, {user?.name?.split(" ")[0] || "amigo"}
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Compare preços perto de você</h1>
            <div className="mt-1 flex items-center gap-2 text-sm text-slate-600">
              <MapPin className="w-4 h-4 text-sky-600" />
              {status === "granted" ? "Localização ativa" : status === "denied" ? "Usando localização padrão (SP)" : status === "requesting" ? "Detectando localização..." : "Localização padrão"}
            </div>
          </div>
          <Link to="/app/search" className="kalirr-btn-primary" data-testid="dashboard-search-cta">
            <Search className="w-4 h-4" /> Buscar produtos
          </Link>
        </div>
      </section>

      {/* Markets nearby */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xl font-bold text-slate-900">Mercados próximos</h2>
          <Link to="/app/markets" className="text-sm text-sky-700 font-semibold flex items-center gap-1" data-testid="dashboard-see-all-markets">
            Ver todos <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {loading
            ? Array.from({ length: 3 }).map((_, i) => <div key={i} className="kalirr-card p-5 animate-pulse h-32" />)
            : markets.slice(0, 6).map((m, i) => (
                <Link
                  key={m.id} to={`/app/markets/${m.id}`}
                  className="kalirr-card p-5 hover:-translate-y-0.5 hover:shadow-card transition-all animate-fade-up"
                  style={{ animationDelay: `${i * 0.05}s` }}
                  data-testid={`market-card-${m.id}`}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-12 h-12 rounded-xl bg-sky-100 flex items-center justify-center shrink-0">
                      <MapPin className="w-5 h-5 text-sky-700" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-slate-900 truncate">{m.name}</div>
                      <div className="text-xs text-slate-500 truncate">{m.address}</div>
                      <div className="mt-2 flex items-center gap-2 text-xs">
                        {m.distance_km != null && <span className="kalirr-chip">{m.distance_km} km</span>}
                        <span className="text-slate-500">★ {m.rating}</span>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
        </div>
      </section>

      {/* Best deals */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <TrendingDown className="w-5 h-5 text-emerald-500" /> Melhores ofertas
          </h2>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {loading
            ? Array.from({ length: 6 }).map((_, i) => <div key={i} className="kalirr-card p-5 animate-pulse h-28" />)
            : products.map((p, i) => (
                <Link
                  key={p.id} to={`/app/compare/${p.id}`}
                  className="kalirr-card p-4 flex items-center gap-4 hover:-translate-y-0.5 transition-all animate-fade-up"
                  style={{ animationDelay: `${i * 0.05}s` }}
                  data-testid={`deal-card-${p.id}`}
                >
                  <img src={p.image} alt={p.name} className="w-16 h-16 rounded-xl object-cover bg-slate-100" />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs text-sky-700 font-semibold uppercase tracking-wider">{p.category}</div>
                    <div className="font-semibold text-slate-900 truncate">{p.name}</div>
                    <div className="text-sm text-slate-500">A partir de</div>
                    <div className="text-lg font-bold text-sky-900">R$ {p.best_price.toFixed(2)}</div>
                  </div>
                </Link>
              ))}
        </div>
      </section>
    </div>
  );
}

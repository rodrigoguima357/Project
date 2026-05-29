import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Search as SearchIcon, Heart, X } from "lucide-react";
import api from "@/lib/api";

export default function SearchPage() {
  const [q, setQ] = useState("");
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [category, setCategory] = useState("");
  const [favIds, setFavIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [recent, setRecent] = useState([]);

  const loadRecent = async () => {
    try {
      const { data } = await api.get("/search-history");
      setRecent(data.slice(0, 6));
    } catch {}
  };

  useEffect(() => {
    (async () => {
      const [c, f] = await Promise.all([api.get("/categories"), api.get("/favorites")]);
      setCategories(c.data);
      setFavIds(new Set(f.data.products.map((x) => x.id)));
      loadRecent();
    })();
  }, []);

  useEffect(() => {
    const t = setTimeout(async () => {
      setLoading(true);
      const params = {};
      if (q.trim()) params.q = q.trim();
      if (category) params.category = category;
      const { data } = await api.get("/products", { params });
      setProducts(data);
      setLoading(false);
      if (q.trim().length >= 3) {
        api.post("/search-history", { query: q.trim() }).then(loadRecent);
      }
    }, 350);
    return () => clearTimeout(t);
  }, [q, category]);

  const toggleFav = async (id) => {
    const isFav = favIds.has(id);
    if (isFav) await api.delete(`/favorites/product/${id}`);
    else await api.post(`/favorites/product/${id}`);
    const next = new Set(favIds);
    isFav ? next.delete(id) : next.add(id);
    setFavIds(next);
  };

  const empty = useMemo(() => !loading && products.length === 0, [loading, products]);

  return (
    <div className="space-y-5" data-testid="search-page">
      <h1 className="text-2xl font-bold text-slate-900">Buscar produtos</h1>

      <div className="relative">
        <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
        <input
          value={q} onChange={(e) => setQ(e.target.value)}
          placeholder="Ex: arroz, café, banana..."
          className="kalirr-input pl-12 pr-10 text-base"
          data-testid="search-input"
        />
        {q && (
          <button onClick={() => setQ("")} className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-full hover:bg-slate-100" data-testid="search-clear">
            <X className="w-4 h-4 text-slate-500" />
          </button>
        )}
      </div>

      {/* Recent */}
      {recent.length > 0 && (
        <div className="flex items-center gap-2 flex-wrap" data-testid="search-recent">
          <span className="text-xs uppercase font-bold tracking-widest text-slate-400">Recentes:</span>
          {recent.map((r) => (
            <button key={r.id} onClick={() => setQ(r.query)} className="kalirr-chip" data-testid={`recent-${r.id}`}>
              {r.query}
            </button>
          ))}
        </div>
      )}

      {/* Categories */}
      <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 scrollbar-hide">
        <button
          onClick={() => setCategory("")}
          className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${category === "" ? "bg-sky-200 text-sky-900" : "bg-white border border-slate-200 text-slate-600"}`}
          data-testid="cat-all"
        >
          Todos
        </button>
        {categories.map((c) => (
          <button key={c} onClick={() => setCategory(c)}
            className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${category === c ? "bg-sky-200 text-sky-900" : "bg-white border border-slate-200 text-slate-600"}`}
            data-testid={`cat-${c}`}
          >
            {c}
          </button>
        ))}
      </div>

      {/* Results */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading
          ? Array.from({ length: 6 }).map((_, i) => <div key={i} className="kalirr-card p-4 h-24 animate-pulse" />)
          : products.map((p, i) => (
              <div key={p.id} className="kalirr-card p-4 flex items-center gap-3 animate-fade-up" style={{ animationDelay: `${i * 0.03}s` }} data-testid={`product-card-${p.id}`}>
                <img src={p.image} alt={p.name} className="w-16 h-16 rounded-xl object-cover bg-slate-100" />
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] uppercase tracking-widest text-sky-700 font-bold">{p.category}</div>
                  <div className="font-semibold text-slate-900 truncate">{p.name}</div>
                  <div className="text-xs text-slate-500">{p.price_count} mercados</div>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <div className="text-sm font-bold text-sky-900">
                      {p.best_price != null ? `R$ ${p.best_price.toFixed(2)}` : "Sem preço"}
                    </div>
                    <div className="flex items-center gap-1">
                      <button onClick={() => toggleFav(p.id)} className="p-2 rounded-full hover:bg-slate-100" data-testid={`fav-product-${p.id}`}>
                        <Heart className={`w-4 h-4 ${favIds.has(p.id) ? "fill-rose-500 text-rose-500" : "text-slate-400"}`} />
                      </button>
                      <Link to={`/app/compare/${p.id}`} className="text-xs font-semibold text-sky-700 hover:text-sky-900 px-2" data-testid={`compare-${p.id}`}>
                        Comparar →
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            ))}
      </div>

      {empty && (
        <div className="text-center py-12 text-slate-500" data-testid="search-empty">
          Nenhum produto encontrado.
        </div>
      )}
    </div>
  );
}

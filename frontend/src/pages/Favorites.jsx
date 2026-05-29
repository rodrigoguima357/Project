import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Heart, MapPin, ShoppingBag, Trash2, Plus } from "lucide-react";
import api from "@/lib/api";
import { toast } from "sonner";

export default function Favorites() {
  const [data, setData] = useState({ products: [], markets: [] });
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  const load = async () => {
    setLoading(true);
    const { data } = await api.get("/favorites");
    setData(data);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const remove = async (type, id) => {
    await api.delete(`/favorites/${type}/${id}`);
    load();
  };

  const createListFromFavorites = async () => {
    if (data.products.length === 0) {
      toast.error("Adicione produtos favoritos primeiro.");
      return;
    }
    setCreating(true);
    try {
      const title = `Minha Lista — ${new Date().toLocaleDateString("pt-BR")}`;
      const items = data.products.map((p) => ({
        name: p.name, quantity: 1, checked: false, product_id: p.id, price: p.best_price ?? null,
      }));
      const { data: l } = await api.post("/lists", { title, items });
      toast.success("Lista criada a partir dos favoritos!");
      window.location.href = `/app/lists/${l.id}`;
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6" data-testid="favorites-page">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Favoritos</h1>
          <p className="text-sm text-slate-500 mt-1">Produtos e mercados salvos para acesso rápido.</p>
        </div>
        <button onClick={createListFromFavorites} disabled={creating} className="kalirr-btn-primary text-sm" data-testid="create-list-from-favorites">
          <Plus className="w-4 h-4" /> Criar lista dos favoritos
        </button>
      </div>

      <section>
        <h2 className="text-lg font-bold text-slate-900 mb-3 flex items-center gap-2">
          <ShoppingBag className="w-5 h-5 text-sky-600" /> Produtos
        </h2>
        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {Array.from({ length: 3 }).map((_, i) => <div key={i} className="kalirr-card h-24 animate-pulse" />)}
          </div>
        ) : data.products.length === 0 ? (
          <div className="kalirr-card p-8 text-center text-slate-500" data-testid="favorites-empty-products">
            Nenhum produto favoritado ainda. <Link to="/app/search" className="text-sky-700 font-semibold">Buscar produtos →</Link>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {data.products.map((p) => (
              <div key={p.id} className="kalirr-card p-3 flex items-center gap-3" data-testid={`fav-product-card-${p.id}`}>
                <img src={p.image} alt={p.name} className="w-14 h-14 rounded-xl object-cover bg-slate-100" />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-slate-900 truncate">{p.name}</div>
                  <div className="text-xs text-slate-500">{p.category}</div>
                  <div className="text-sm font-bold text-sky-900">
                    {p.best_price != null ? `R$ ${p.best_price.toFixed(2)}` : "—"}
                  </div>
                </div>
                <div className="flex flex-col gap-1">
                  <Link to={`/app/compare/${p.id}`} className="text-xs text-sky-700 font-semibold">Comparar</Link>
                  <button onClick={() => remove("product", p.id)} className="p-1.5 rounded-md hover:bg-rose-50 text-rose-500" data-testid={`remove-fav-product-${p.id}`}>
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="text-lg font-bold text-slate-900 mb-3 flex items-center gap-2">
          <Heart className="w-5 h-5 text-rose-500 fill-rose-500" /> Mercados
        </h2>
        {data.markets.length === 0 ? (
          <div className="kalirr-card p-8 text-center text-slate-500" data-testid="favorites-empty-markets">
            Nenhum mercado favoritado.
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {data.markets.map((m) => (
              <div key={m.id} className="kalirr-card p-4 flex items-center gap-3" data-testid={`fav-market-card-${m.id}`}>
                <div className="w-11 h-11 rounded-xl bg-sky-100 flex items-center justify-center">
                  <MapPin className="w-5 h-5 text-sky-700" />
                </div>
                <div className="min-w-0 flex-1">
                  <Link to={`/app/markets/${m.id}`} className="font-semibold text-slate-900 truncate block">{m.name}</Link>
                  <div className="text-xs text-slate-500 truncate">{m.address}</div>
                </div>
                <button onClick={() => remove("market", m.id)} className="p-1.5 rounded-md hover:bg-rose-50 text-rose-500" data-testid={`remove-fav-market-${m.id}`}>
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

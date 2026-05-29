import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, MapPin, Heart, Plus, Check } from "lucide-react";
import api from "@/lib/api";
import useGeolocation from "@/hooks/useGeolocation";
import { toast } from "sonner";

export default function Compare() {
  const { productId } = useParams();
  const { coords } = useGeolocation();
  const [data, setData] = useState(null);
  const [favIds, setFavIds] = useState(new Set());
  const [lists, setLists] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const [p, f, l] = await Promise.all([
      api.get(`/products/${productId}/prices`, { params: { lat: coords.lat, lng: coords.lng } }),
      api.get("/favorites"),
      api.get("/lists"),
    ]);
    setData(p.data);
    setFavIds(new Set(f.data.products.map((x) => x.id)));
    setLists(l.data);
    setLoading(false);
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [productId, coords.lat, coords.lng]);

  const toggleFav = async () => {
    const id = data.product.id;
    const isFav = favIds.has(id);
    if (isFav) await api.delete(`/favorites/product/${id}`);
    else await api.post(`/favorites/product/${id}`);
    const next = new Set(favIds);
    isFav ? next.delete(id) : next.add(id);
    setFavIds(next);
    toast.success(isFav ? "Removido dos favoritos" : "Adicionado aos favoritos");
  };

  const addToList = async (listId) => {
    const list = lists.find((l) => l.id === listId);
    const cheapest = data.offers[0];
    const newItem = {
      name: data.product.name, quantity: 1, checked: false,
      product_id: data.product.id, market_id: cheapest?.market.id, price: cheapest?.price,
    };
    await api.put(`/lists/${listId}`, { title: list.title, items: [...list.items, newItem] });
    setShowAdd(false);
    toast.success("Adicionado à lista!");
  };

  const createList = async () => {
    const title = `Compras de ${new Date().toLocaleDateString("pt-BR")}`;
    const cheapest = data.offers[0];
    const { data: l } = await api.post("/lists", {
      title, items: [{ name: data.product.name, quantity: 1, checked: false, product_id: data.product.id, market_id: cheapest?.market.id, price: cheapest?.price }],
    });
    setLists([l, ...lists]);
    setShowAdd(false);
    toast.success("Lista criada!");
  };

  if (loading || !data) return <div className="kalirr-card p-6 animate-pulse h-48" />;

  const cheapestPrice = data.offers[0]?.price;
  const expensive = data.offers[data.offers.length - 1]?.price;
  const economy = cheapestPrice && expensive ? expensive - cheapestPrice : 0;

  return (
    <div className="space-y-5" data-testid="compare-page">
      <Link to="/app/search" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-900">
        <ArrowLeft className="w-4 h-4" /> Voltar
      </Link>

      <div className="kalirr-card p-6 flex flex-col sm:flex-row items-start gap-4">
        <img src={data.product.image} alt={data.product.name} className="w-24 h-24 rounded-2xl object-cover bg-slate-100" />
        <div className="flex-1">
          <div className="text-[10px] uppercase tracking-widest text-sky-700 font-bold">{data.product.category}</div>
          <h1 className="text-2xl font-bold text-slate-900 mt-1">{data.product.name}</h1>
          <div className="text-sm text-slate-500">{data.product.unit}</div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {economy > 0 && (
              <span className="kalirr-chip bg-emerald-50 text-emerald-800 border-emerald-100">
                Economize até R$ {economy.toFixed(2)}
              </span>
            )}
            <button onClick={toggleFav} className="kalirr-btn-secondary text-sm" data-testid="compare-fav-btn">
              <Heart className={`w-4 h-4 ${favIds.has(data.product.id) ? "fill-rose-500 text-rose-500" : ""}`} />
              {favIds.has(data.product.id) ? "Favorito" : "Favoritar"}
            </button>
            <div className="relative">
              <button onClick={() => setShowAdd((v) => !v)} className="kalirr-btn-primary text-sm" data-testid="compare-add-list-btn">
                <Plus className="w-4 h-4" /> Adicionar à lista
              </button>
              {showAdd && (
                <div className="absolute right-0 top-full mt-2 kalirr-card p-2 w-64 z-30" data-testid="compare-list-picker">
                  <div className="text-xs uppercase tracking-widest text-slate-400 px-2 py-1">Selecionar lista</div>
                  {lists.length === 0 && <div className="text-sm text-slate-500 px-2 py-1">Nenhuma lista ainda.</div>}
                  {lists.map((l) => (
                    <button key={l.id} onClick={() => addToList(l.id)} className="w-full text-left px-3 py-2 rounded-lg hover:bg-sky-50 text-sm text-slate-700" data-testid={`add-to-list-${l.id}`}>
                      {l.title}
                    </button>
                  ))}
                  <button onClick={createList} className="w-full text-left px-3 py-2 rounded-lg hover:bg-sky-50 text-sm font-semibold text-sky-700" data-testid="compare-create-new-list">
                    + Criar nova lista
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <h2 className="text-lg font-bold text-slate-900">Preços por mercado</h2>
        {data.offers.map((o, i) => (
          <div key={o.market.id} className={`kalirr-card p-4 flex items-center gap-3 ${i === 0 ? "ring-2 ring-sky-200" : ""}`} data-testid={`offer-${o.market.id}`}>
            <div className="w-11 h-11 rounded-xl bg-sky-100 flex items-center justify-center">
              <MapPin className="w-5 h-5 text-sky-700" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-semibold text-slate-900 truncate">{o.market.name}</div>
              <div className="text-xs text-slate-500 truncate">
                {o.market.address}{o.distance_km != null && ` • ${o.distance_km} km`}
              </div>
            </div>
            {i === 0 && <span className="hidden sm:inline kalirr-chip bg-emerald-50 text-emerald-800 border-emerald-100"><Check className="w-3 h-3" /> Melhor preço</span>}
            <div className="text-right">
              <div className="text-lg font-bold text-sky-900">R$ {o.price.toFixed(2)}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { MapPin, ArrowLeft } from "lucide-react";
import api from "@/lib/api";

export default function MarketDetail() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const res = await api.get(`/markets/${id}`);
      setData(res.data);
      setLoading(false);
    })();
  }, [id]);

  if (loading) return <div className="kalirr-card p-6 animate-pulse h-40" />;
  if (!data) return <div className="text-slate-500">Mercado não encontrado</div>;

  return (
    <div className="space-y-5" data-testid="market-detail">
      <Link to="/app/markets" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-900">
        <ArrowLeft className="w-4 h-4" /> Voltar
      </Link>
      <div className="kalirr-card p-6">
        <div className="flex items-start gap-4">
          <div className="w-14 h-14 rounded-2xl bg-sky-100 flex items-center justify-center shrink-0">
            <MapPin className="w-6 h-6 text-sky-700" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{data.name}</h1>
            <div className="text-sm text-slate-500">{data.address}</div>
            <div className="mt-2 text-xs text-slate-500">★ {data.rating}</div>
          </div>
        </div>
      </div>

      <div>
        <h2 className="text-lg font-bold text-slate-900 mb-3">Produtos disponíveis</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {data.products.map((p) => (
            <Link key={p.id} to={`/app/compare/${p.id}`} className="kalirr-card p-3 flex items-center gap-3 hover:-translate-y-0.5 transition-all" data-testid={`market-product-${p.id}`}>
              <img src={p.image} alt={p.name} className="w-14 h-14 rounded-xl object-cover bg-slate-100" />
              <div className="min-w-0 flex-1">
                <div className="font-medium text-slate-900 text-sm truncate">{p.name}</div>
                <div className="text-xs text-slate-500">{p.category}</div>
                <div className="font-bold text-sky-900">R$ {p.price.toFixed(2)}</div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

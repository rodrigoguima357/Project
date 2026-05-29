import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Search, Trash2, ListChecks, History as HistoryIcon } from "lucide-react";
import api from "@/lib/api";

export default function History() {
  const [searches, setSearches] = useState([]);
  const [lists, setLists] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const [s, l] = await Promise.all([api.get("/search-history"), api.get("/lists")]);
    setSearches(s.data);
    setLists(l.data);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const clear = async () => {
    await api.delete("/search-history");
    load();
  };

  return (
    <div className="space-y-6" data-testid="history-page">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <HistoryIcon className="w-6 h-6 text-sky-600" /> Histórico
        </h1>
        <p className="text-sm text-slate-500 mt-1">Pesquisas e listas criadas recentemente.</p>
      </div>

      <section>
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Search className="w-5 h-5 text-sky-600" /> Pesquisas recentes
          </h2>
          {searches.length > 0 && (
            <button onClick={clear} className="text-sm text-slate-500 hover:text-rose-600 flex items-center gap-1" data-testid="history-clear">
              <Trash2 className="w-4 h-4" /> Limpar
            </button>
          )}
        </div>
        {loading ? (
          <div className="kalirr-card h-24 animate-pulse" />
        ) : searches.length === 0 ? (
          <div className="kalirr-card p-6 text-center text-slate-500" data-testid="history-empty-searches">Nenhuma pesquisa recente.</div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {searches.map((s) => (
              <Link key={s.id} to={`/app/search?q=${encodeURIComponent(s.query)}`} className="kalirr-chip" data-testid={`history-search-${s.id}`}>
                {s.query}
                <span className="text-slate-400 ml-1">{new Date(s.created_at).toLocaleDateString("pt-BR")}</span>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2 mb-2">
          <ListChecks className="w-5 h-5 text-sky-600" /> Listas criadas
        </h2>
        {lists.length === 0 ? (
          <div className="kalirr-card p-6 text-center text-slate-500" data-testid="history-empty-lists">Nenhuma lista criada.</div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {lists.map((l) => (
              <Link key={l.id} to={`/app/lists/${l.id}`} className="kalirr-card p-4 hover:-translate-y-0.5 transition-all" data-testid={`history-list-${l.id}`}>
                <div className="font-semibold text-slate-900 truncate">{l.title}</div>
                <div className="text-xs text-slate-500 mt-1">{new Date(l.created_at).toLocaleString("pt-BR")}</div>
                <div className="mt-2 kalirr-chip">{l.items.length} itens</div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

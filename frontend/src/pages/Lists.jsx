import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, ListChecks, Trash2 } from "lucide-react";
import api from "@/lib/api";
import { toast } from "sonner";

export default function Lists() {
  const [lists, setLists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);
  const [newTitle, setNewTitle] = useState("");

  const load = async () => {
    setLoading(true);
    const { data } = await api.get("/lists");
    setLists(data);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const create = async (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    await api.post("/lists", { title: newTitle.trim(), items: [] });
    setNewTitle(""); setShowNew(false);
    toast.success("Lista criada!");
    load();
  };

  const remove = async (id) => {
    await api.delete(`/lists/${id}`);
    toast.success("Lista removida");
    load();
  };

  return (
    <div className="space-y-5" data-testid="lists-page">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Minhas listas</h1>
          <p className="text-sm text-slate-500 mt-1">Organize suas compras e exporte como checklist em PDF.</p>
        </div>
        <button onClick={() => setShowNew(true)} className="kalirr-btn-primary text-sm" data-testid="new-list-btn">
          <Plus className="w-4 h-4" /> Nova lista
        </button>
      </div>

      {showNew && (
        <form onSubmit={create} className="kalirr-card p-4 flex items-center gap-3" data-testid="new-list-form">
          <input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} autoFocus placeholder="Nome da lista (ex: Compras da semana)"
            className="kalirr-input flex-1" data-testid="new-list-input" />
          <button type="submit" className="kalirr-btn-primary text-sm" data-testid="new-list-save">Criar</button>
          <button type="button" onClick={() => setShowNew(false)} className="kalirr-btn-secondary text-sm">Cancelar</button>
        </form>
      )}

      {loading ? (
        <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <div key={i} className="kalirr-card h-20 animate-pulse" />)}</div>
      ) : lists.length === 0 ? (
        <div className="kalirr-card p-10 text-center" data-testid="lists-empty">
          <ListChecks className="w-12 h-12 text-sky-300 mx-auto mb-3" />
          <div className="font-semibold text-slate-800">Nenhuma lista ainda</div>
          <div className="text-sm text-slate-500 mt-1">Crie sua primeira lista de compras inteligente.</div>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {lists.map((l) => {
            const total = l.items.length;
            const done = l.items.filter((i) => i.checked).length;
            return (
              <div key={l.id} className="kalirr-card p-4 hover:-translate-y-0.5 transition-all relative" data-testid={`list-card-${l.id}`}>
                <button onClick={() => remove(l.id)} className="absolute top-3 right-3 p-1.5 rounded-md hover:bg-rose-50 text-rose-500" data-testid={`delete-list-${l.id}`}>
                  <Trash2 className="w-4 h-4" />
                </button>
                <Link to={`/app/lists/${l.id}`} className="block pr-7">
                  <div className="font-semibold text-slate-900 truncate">{l.title}</div>
                  <div className="text-xs text-slate-500 mt-1">{new Date(l.created_at).toLocaleDateString("pt-BR")}</div>
                  <div className="mt-3 flex items-center gap-2">
                    <span className="kalirr-chip">{total} itens</span>
                    {done > 0 && <span className="kalirr-chip bg-emerald-50 text-emerald-800 border-emerald-100">{done} comprados</span>}
                  </div>
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

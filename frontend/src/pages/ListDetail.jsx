import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, FileDown, Plus, Trash2, Save, Sparkles, Trophy, MapPin, X, Loader2 } from "lucide-react";
import api from "@/lib/api";
import jsPDF from "jspdf";
import { toast } from "sonner";

export default function ListDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const [list, setList] = useState(null);
  const [title, setTitle] = useState("");
  const [items, setItems] = useState([]);
  const [newItem, setNewItem] = useState("");
  const [loading, setLoading] = useState(true);
  const [bestMarket, setBestMarket] = useState(null);
  const [bestLoading, setBestLoading] = useState(false);
  const dirtyRef = useRef(false);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get(`/lists/${id}`);
        setList(data); setTitle(data.title); setItems(data.items);
      } catch {
        nav("/app/lists");
      } finally {
        setLoading(false);
      }
    })();
  }, [id, nav]);

  const persist = async (nextTitle, nextItems) => {
    await api.put(`/lists/${id}`, { title: nextTitle, items: nextItems });
    dirtyRef.current = false;
  };

  const toggle = async (idx) => {
    const next = items.map((it, i) => (i === idx ? { ...it, checked: !it.checked } : it));
    setItems(next);
    await persist(title, next);
  };

  const addItem = async (e) => {
    e.preventDefault();
    if (!newItem.trim()) return;
    const next = [...items, { name: newItem.trim(), quantity: 1, checked: false }];
    setItems(next); setNewItem("");
    await persist(title, next);
  };

  const removeItem = async (idx) => {
    const next = items.filter((_, i) => i !== idx);
    setItems(next);
    await persist(title, next);
  };

  const saveTitle = async () => {
    await persist(title, items);
    toast.success("Título salvo");
  };

  const exportPDF = () => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    // Header bar
    doc.setFillColor(186, 230, 253); // sky-200
    doc.rect(0, 0, pageWidth, 28, "F");
    doc.setTextColor(12, 74, 110); // sky-900
    doc.setFont("helvetica", "bold");
    doc.setFontSize(20);
    doc.text("KALIRR", 14, 18);
    doc.setFontSize(11);
    doc.setFont("helvetica", "normal");
    doc.text("Lista de Compras", pageWidth - 14, 18, { align: "right" });

    // Title
    doc.setTextColor(15, 23, 42);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text(title, 14, 42);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text(`Gerado em ${new Date().toLocaleString("pt-BR")}`, 14, 49);

    // Items
    let y = 62;
    let total = 0;
    items.forEach((it, idx) => {
      if (y > 270) { doc.addPage(); y = 20; }
      // checkbox
      doc.setDrawColor(148, 163, 184);
      doc.setLineWidth(0.5);
      doc.rect(14, y - 4, 5, 5);
      if (it.checked) {
        doc.setDrawColor(14, 165, 233);
        doc.setLineWidth(1.2);
        doc.line(15, y - 1.5, 16.5, y);
        doc.line(16.5, y, 18.5, y - 3);
      }
      doc.setTextColor(15, 23, 42);
      doc.setFont("helvetica", it.checked ? "italic" : "normal");
      doc.setFontSize(11);
      const label = `${it.quantity}x ${it.name}`;
      doc.text(label, 23, y);
      if (it.price != null) {
        const subtotal = (it.price * it.quantity);
        total += subtotal;
        doc.setTextColor(2, 132, 199);
        doc.setFont("helvetica", "bold");
        doc.text(`R$ ${subtotal.toFixed(2)}`, pageWidth - 14, y, { align: "right" });
      }
      y += 9;
    });

    if (total > 0) {
      doc.setDrawColor(226, 232, 240);
      doc.line(14, y, pageWidth - 14, y);
      y += 8;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(13);
      doc.setTextColor(15, 23, 42);
      doc.text("Total estimado", 14, y);
      doc.setTextColor(2, 132, 199);
      doc.text(`R$ ${total.toFixed(2)}`, pageWidth - 14, y, { align: "right" });
    }

    doc.save(`kalirr-${title.replace(/[^a-z0-9]/gi, "_").toLowerCase()}.pdf`);
    toast.success("PDF gerado!");
  };

  if (loading) return <div className="kalirr-card p-6 animate-pulse h-40" />;
  if (!list) return null;

  const total = items.reduce((s, it) => s + (it.price ? it.price * it.quantity : 0), 0);
  const done = items.filter((i) => i.checked).length;

  return (
    <div className="space-y-5" data-testid="list-detail">
      <Link to="/app/lists" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-900">
        <ArrowLeft className="w-4 h-4" /> Voltar
      </Link>

      <div className="kalirr-card p-5">
        <div className="flex items-center gap-2">
          <input value={title} onChange={(e) => { setTitle(e.target.value); dirtyRef.current = true; }}
            onBlur={() => dirtyRef.current && saveTitle()}
            className="kalirr-input text-lg font-semibold" data-testid="list-title-input" />
          <button onClick={saveTitle} className="kalirr-btn-secondary text-sm" data-testid="list-save-title">
            <Save className="w-4 h-4" />
          </button>
        </div>
        <div className="mt-3 flex flex-wrap gap-2 items-center text-sm">
          <span className="kalirr-chip">{items.length} itens</span>
          {done > 0 && <span className="kalirr-chip bg-emerald-50 text-emerald-800 border-emerald-100">{done} comprados</span>}
          {total > 0 && <span className="kalirr-chip bg-sky-100 text-sky-900 border-sky-200">Total estimado: R$ {total.toFixed(2)}</span>}
          <div className="flex-1" />
          <button
            onClick={async () => {
              setBestLoading(true);
              try {
                const { data } = await api.post(`/lists/${id}/best-market`);
                setBestMarket(data);
              } catch {
                toast.error("Erro ao calcular");
              } finally {
                setBestLoading(false);
              }
            }}
            disabled={bestLoading || items.length === 0}
            className="kalirr-btn-primary text-sm"
            data-testid="calc-best-market-btn"
          >
            {bestLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            Calcular melhor mercado
          </button>
          <button onClick={exportPDF} className="kalirr-btn-secondary text-sm" data-testid="export-pdf-btn">
            <FileDown className="w-4 h-4" /> Exportar PDF
          </button>
        </div>
      </div>

      {bestMarket && <BestMarketResult data={bestMarket} onClose={() => setBestMarket(null)} />}

      <form onSubmit={addItem} className="kalirr-card p-3 flex items-center gap-2" data-testid="add-item-form">
        <input value={newItem} onChange={(e) => setNewItem(e.target.value)}
          placeholder="Adicionar item (ex: 2x Leite)" className="kalirr-input flex-1" data-testid="add-item-input" />
        <button type="submit" className="kalirr-btn-primary text-sm" data-testid="add-item-btn">
          <Plus className="w-4 h-4" />
        </button>
      </form>

      <div className="space-y-2">
        {items.length === 0 && <div className="text-center text-slate-500 py-10" data-testid="list-empty">Nenhum item ainda. Adicione produtos acima ou pelo comparador.</div>}
        {items.map((it, idx) => (
          <div key={idx} className={`kalirr-card p-3 flex items-center gap-3 transition-all ${it.checked ? "opacity-60" : ""}`} data-testid={`list-item-${idx}`}>
            <button onClick={() => toggle(idx)} className={`w-6 h-6 rounded-md border-2 flex items-center justify-center transition-colors ${it.checked ? "bg-sky-400 border-sky-400" : "border-slate-300 hover:border-sky-400"}`} data-testid={`toggle-item-${idx}`}>
              {it.checked && <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>}
            </button>
            <div className="flex-1 min-w-0">
              <div className={`font-medium text-slate-900 ${it.checked ? "line-through text-slate-500" : ""}`}>
                {it.quantity > 1 && <span className="text-slate-500 mr-1">{it.quantity}x</span>}
                {it.name}
              </div>
              {it.price != null && <div className="text-xs text-sky-800 font-semibold">R$ {(it.price * it.quantity).toFixed(2)}</div>}
            </div>
            <button onClick={() => removeItem(idx)} className="p-1.5 rounded-md hover:bg-rose-50 text-rose-500" data-testid={`remove-item-${idx}`}>
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function BestMarketResult({ data, onClose }) {
  const winner = data.results.find((r) => r.available === data.total_needed) || data.results[0];
  const ranked = data.results;
  const hasItems = data.total_needed > 0;

  return (
    <div className="kalirr-card p-5 sm:p-6 animate-fade-up bg-gradient-to-br from-white to-sky-50 border-sky-200" data-testid="best-market-result">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-amber-100 flex items-center justify-center">
            <Trophy className="w-6 h-6 text-amber-600" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900">Resultado da comparação</h3>
            <p className="text-xs text-slate-500">Mercados ordenados pelo melhor custo da sua lista.</p>
          </div>
        </div>
        <button onClick={onClose} className="p-1.5 rounded-md hover:bg-slate-100 text-slate-500" data-testid="close-best-market">
          <X className="w-4 h-4" />
        </button>
      </div>

      {!hasItems && (
        <div className="mt-4 bg-amber-50 text-amber-900 border border-amber-200 rounded-xl p-3 text-sm">
          Sua lista não tem produtos do catálogo. Use o comparador para adicionar produtos com preço para calcular o melhor mercado.
        </div>
      )}

      {hasItems && winner && (
        <div className="mt-4 rounded-2xl bg-sky-100/60 border-2 border-sky-300 p-4 sm:p-5" data-testid="best-market-winner">
          <div className="flex items-start gap-3 flex-wrap">
            <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center shadow-card">
              <MapPin className="w-6 h-6 text-sky-700" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs uppercase tracking-widest font-bold text-amber-700">🏆 Melhor mercado</div>
              <div className="text-xl font-bold text-slate-900 truncate">{winner.market.name}</div>
              <div className="text-xs text-slate-500 truncate">{winner.market.tagline || winner.market.brand} • {winner.market.address}</div>
            </div>
            <div className="text-right">
              <div className="text-xs text-slate-500">Total final</div>
              <div className="text-3xl font-extrabold text-sky-900" data-testid="winner-total">R$ {winner.total.toFixed(2)}</div>
              <div className="text-xs text-slate-500">{winner.available} de {data.total_needed} produtos</div>
            </div>
          </div>
          {data.savings > 0 && (
            <div className="mt-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold" data-testid="savings-chip">
              💰 Você economiza R$ {data.savings.toFixed(2)} vs. o mais caro
            </div>
          )}
        </div>
      )}

      {hasItems && (
        <div className="mt-4 space-y-2">
          <div className="text-xs uppercase tracking-widest font-bold text-slate-400">Ranking completo</div>
          {ranked.map((r, i) => (
            <div
              key={r.market.id}
              className={`flex items-center gap-3 p-3 rounded-xl border ${i === 0 ? "bg-white border-sky-200" : "bg-white border-slate-100"}`}
              data-testid={`rank-${r.market.id}`}
            >
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${i === 0 ? "bg-amber-100 text-amber-700" : "bg-slate-100 text-slate-600"}`}>
                {i + 1}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-slate-900 truncate">{r.market.name}</div>
                <div className="text-xs text-slate-500">
                  {r.available}/{data.total_needed} produtos
                  {r.market.distance_km != null && ` • ${r.market.distance_km} km`}
                  {r.missing.length > 0 && r.missing.length <= 3 && ` • falta: ${r.missing.join(", ")}`}
                </div>
              </div>
              <div className="text-right">
                <div className={`text-lg font-bold ${i === 0 ? "text-sky-900" : "text-slate-800"}`}>R$ {r.total.toFixed(2)}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {data.manual_items && data.manual_items.length > 0 && (
        <div className="mt-4 text-xs text-slate-500 bg-slate-50 rounded-lg p-3">
          <span className="font-semibold text-slate-700">Itens manuais (não considerados no cálculo):</span> {data.manual_items.join(", ")}
        </div>
      )}
    </div>
  );
}

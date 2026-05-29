import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { MapPin, Loader2 } from "lucide-react";
import api, { formatApiError } from "@/lib/api";

export default function ResetPassword() {
  const [params] = useSearchParams();
  const nav = useNavigate();
  const [token, setToken] = useState(params.get("token") || "");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const onSubmit = async (e) => {
    e.preventDefault();
    setMsg(""); setErr(""); setLoading(true);
    try {
      await api.post("/auth/reset-password", { token: token.trim(), password });
      setMsg("Senha redefinida com sucesso. Redirecionando...");
      setTimeout(() => nav("/login"), 1200);
    } catch (e) {
      setErr(formatApiError(e.response?.data?.detail));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        <Link to="/" className="flex items-center justify-center gap-2 mb-8">
          <div className="w-12 h-12 rounded-2xl bg-sky-200 flex items-center justify-center shadow-card">
            <MapPin className="w-6 h-6 text-sky-900" />
          </div>
          <span className="kalirr-logo text-3xl">KALIRR</span>
        </Link>
        <div className="kalirr-card p-7 animate-fade-up">
          <h1 className="text-2xl font-bold text-slate-900">Redefinir senha</h1>
          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            <div>
              <label className="text-sm font-medium text-slate-700">Token</label>
              <input required value={token} onChange={(e) => setToken(e.target.value)}
                className="kalirr-input mt-1 font-mono text-sm" placeholder="Cole o token aqui"
                data-testid="reset-token" />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700">Nova senha</label>
              <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)}
                className="kalirr-input mt-1" placeholder="Mínimo 6 caracteres" data-testid="reset-password" />
            </div>
            {msg && <div className="text-sm text-emerald-700 bg-emerald-50 px-3 py-2 rounded-lg" data-testid="reset-msg">{msg}</div>}
            {err && <div className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">{err}</div>}
            <button type="submit" disabled={loading} className="kalirr-btn-primary w-full" data-testid="reset-submit">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Redefinir senha"}
            </button>
            <div className="text-sm text-center"><Link to="/login" className="text-slate-600">← Voltar ao login</Link></div>
          </form>
        </div>
      </div>
    </div>
  );
}

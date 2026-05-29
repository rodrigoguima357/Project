import { useState } from "react";
import { Link } from "react-router-dom";
import { MapPin, Loader2, Copy, Check } from "lucide-react";
import api, { formatApiError } from "@/lib/api";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [token, setToken] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [copied, setCopied] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setErr(""); setMsg(""); setToken(""); setLoading(true);
    try {
      const { data } = await api.post("/auth/forgot-password", { email: email.trim() });
      setMsg(data.message || "Se o email existir, instruções foram enviadas.");
      if (data.demo_token) setToken(data.demo_token);
    } catch (e) {
      setErr(formatApiError(e.response?.data?.detail));
    } finally {
      setLoading(false);
    }
  };

  const copy = () => {
    navigator.clipboard.writeText(token);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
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
          <h1 className="text-2xl font-bold text-slate-900">Recuperar senha</h1>
          <p className="text-sm text-slate-500 mt-1">Informe seu email para gerar um token de redefinição.</p>

          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            <div>
              <label className="text-sm font-medium text-slate-700">Email</label>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
                className="kalirr-input mt-1" placeholder="voce@email.com" data-testid="forgot-email" />
            </div>
            {msg && <div className="text-sm text-sky-800 bg-sky-50 px-3 py-2 rounded-lg" data-testid="forgot-msg">{msg}</div>}
            {err && <div className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">{err}</div>}

            {token && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs" data-testid="forgot-token-box">
                <div className="font-semibold text-amber-900 mb-1">Token de demonstração</div>
                <div className="flex items-center gap-2">
                  <code className="break-all text-amber-900 font-mono text-[11px]">{token}</code>
                  <button type="button" onClick={copy} className="p-1.5 rounded-md hover:bg-amber-100" data-testid="forgot-copy-token">
                    {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
                <Link to={`/reset-password?token=${token}`} className="block mt-2 text-sky-700 font-semibold" data-testid="forgot-go-reset">
                  Usar token para redefinir →
                </Link>
              </div>
            )}

            <button type="submit" disabled={loading} className="kalirr-btn-primary w-full" data-testid="forgot-submit">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Enviar"}
            </button>

            <div className="text-sm text-center pt-1">
              <Link to="/login" className="text-slate-600 hover:text-slate-900">← Voltar ao login</Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

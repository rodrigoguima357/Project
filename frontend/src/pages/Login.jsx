import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { MapPin, Loader2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setErr(""); setLoading(true);
    const r = await login(email.trim(), password);
    setLoading(false);
    if (r.ok) nav("/app");
    else setErr(r.error || "Falha no login");
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        <Link to="/" className="flex items-center justify-center gap-2 mb-8" data-testid="login-logo">
          <div className="w-12 h-12 rounded-2xl bg-sky-200 flex items-center justify-center shadow-card">
            <MapPin className="w-6 h-6 text-sky-900" />
          </div>
          <span className="kalirr-logo text-3xl">KALIRR</span>
        </Link>

        <div className="kalirr-card p-7 animate-fade-up">
          <h1 className="text-2xl font-bold text-slate-900">Bem-vindo de volta</h1>
          <p className="text-sm text-slate-500 mt-1">Entre para comparar preços e economizar.</p>

          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            <div>
              <label className="text-sm font-medium text-slate-700">Email</label>
              <input
                type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
                className="kalirr-input mt-1" placeholder="voce@email.com"
                data-testid="login-email"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700">Senha</label>
              <input
                type="password" required value={password} onChange={(e) => setPassword(e.target.value)}
                className="kalirr-input mt-1" placeholder="••••••••"
                data-testid="login-password"
              />
            </div>
            {err && <div className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg" data-testid="login-error">{err}</div>}

            <button type="submit" disabled={loading} className="kalirr-btn-primary w-full" data-testid="login-submit">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Entrar"}
            </button>

            <div className="flex items-center justify-between text-sm pt-1">
              <Link to="/forgot-password" className="text-sky-700 hover:text-sky-800 font-medium" data-testid="login-forgot">
                Esqueci minha senha
              </Link>
              <Link to="/register" className="text-slate-600 hover:text-slate-900" data-testid="login-go-register">
                Criar conta
              </Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

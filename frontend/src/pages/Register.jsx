import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { MapPin, Loader2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export default function Register() {
  const { register } = useAuth();
  const nav = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setErr(""); setLoading(true);
    const r = await register(name.trim(), email.trim(), password);
    setLoading(false);
    if (r.ok) nav("/app");
    else setErr(r.error || "Falha no cadastro");
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        <Link to="/" className="flex items-center justify-center gap-2 mb-8" data-testid="register-logo">
          <div className="w-12 h-12 rounded-2xl bg-sky-200 flex items-center justify-center shadow-card">
            <MapPin className="w-6 h-6 text-sky-900" />
          </div>
          <span className="kalirr-logo text-3xl">KALIRR</span>
        </Link>

        <div className="kalirr-card p-7 animate-fade-up">
          <h1 className="text-2xl font-bold text-slate-900">Criar sua conta</h1>
          <p className="text-sm text-slate-500 mt-1">Leva menos de 1 minuto. Sem custos.</p>

          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            <div>
              <label className="text-sm font-medium text-slate-700">Nome</label>
              <input value={name} onChange={(e) => setName(e.target.value)} required minLength={2}
                className="kalirr-input mt-1" placeholder="Seu nome" data-testid="register-name" />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700">Email</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required
                className="kalirr-input mt-1" placeholder="voce@email.com" data-testid="register-email" />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700">Senha</label>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6}
                className="kalirr-input mt-1" placeholder="Mínimo 6 caracteres" data-testid="register-password" />
            </div>
            {err && <div className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg" data-testid="register-error">{err}</div>}

            <button type="submit" disabled={loading} className="kalirr-btn-primary w-full" data-testid="register-submit">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Criar conta"}
            </button>

            <div className="text-sm text-center pt-2">
              <span className="text-slate-500">Já tem conta? </span>
              <Link to="/login" className="text-sky-700 hover:text-sky-800 font-semibold" data-testid="register-go-login">
                Entrar
              </Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

import { Link } from "react-router-dom";
import { MapPin, Search, ListChecks, Heart, Sparkles, ArrowRight, ShieldCheck } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export default function Landing() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen">
      {/* Nav */}
      <header className="max-w-6xl mx-auto px-6 py-5 flex items-center justify-between">
        <div className="flex items-center gap-2" data-testid="landing-logo">
          <div className="w-10 h-10 rounded-2xl bg-sky-200 flex items-center justify-center shadow-card">
            <MapPin className="w-5 h-5 text-sky-900" />
          </div>
          <span className="kalirr-logo text-2xl">KALIRR</span>
        </div>
        <div className="flex items-center gap-2">
          {user ? (
            <Link to="/app" className="kalirr-btn-primary text-sm" data-testid="landing-go-app">
              Abrir App <ArrowRight className="w-4 h-4" />
            </Link>
          ) : (
            <>
              <Link to="/login" className="kalirr-btn-secondary text-sm hidden sm:inline-flex" data-testid="landing-login">
                Entrar
              </Link>
              <Link to="/register" className="kalirr-btn-primary text-sm" data-testid="landing-register">
                Criar conta
              </Link>
            </>
          )}
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-6 pt-10 pb-20">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div className="animate-fade-up">
            <div className="kalirr-chip mb-6" data-testid="landing-tag">
              <Sparkles className="w-3.5 h-3.5" /> Economize no mercado, todo dia
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 leading-[1.05]">
              Compare preços dos mercados <span className="text-sky-500">perto de você</span>.
            </h1>
            <p className="mt-6 text-base sm:text-lg text-slate-600 max-w-xl leading-relaxed">
              KALIRR usa sua localização para mostrar os melhores preços em tempo real, organiza
              sua lista de compras e gera um PDF em formato checklist pronto para você levar ao mercado.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row gap-3">
              <Link to="/register" className="kalirr-btn-primary" data-testid="landing-cta-primary">
                Começar agora <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/login" className="kalirr-btn-secondary" data-testid="landing-cta-secondary">
                Já tenho conta
              </Link>
            </div>
            <div className="mt-8 flex items-center gap-2 text-sm text-slate-500">
              <ShieldCheck className="w-4 h-4 text-sky-500" />
              Seus dados protegidos. Login com email e senha.
            </div>
          </div>

          <div className="relative">
            <div className="kalirr-card p-6 sm:p-8 animate-fade-up">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-sky-100 flex items-center justify-center">
                  <Search className="w-5 h-5 text-sky-700" />
                </div>
                <div>
                  <div className="text-xs uppercase tracking-widest text-sky-700 font-bold">Comparando</div>
                  <div className="font-semibold text-slate-900">Arroz Branco 5kg</div>
                </div>
              </div>
              <div className="space-y-2">
                {[
                  { m: "Mercado Verde", p: 26.49, best: true },
                  { m: "SuperEconomia", p: 28.9, best: false },
                  { m: "Hortifruti Premium", p: 31.2, best: false },
                ].map((r) => (
                  <div key={r.m} className={`flex items-center justify-between rounded-xl px-4 py-3 ${r.best ? "bg-sky-50 border border-sky-200" : "bg-slate-50"}`}>
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-slate-500" />
                      <span className="text-sm font-medium text-slate-800">{r.m}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-base font-bold ${r.best ? "text-sky-900" : "text-slate-700"}`}>R$ {r.p.toFixed(2)}</span>
                      {r.best && <span className="text-[10px] font-bold uppercase tracking-widest text-sky-700">Melhor</span>}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="absolute -bottom-6 -left-4 sm:-left-8 kalirr-card px-4 py-3 flex items-center gap-3 animate-fade-up" style={{ animationDelay: "0.2s" }}>
              <div className="w-9 h-9 rounded-xl bg-emerald-100 flex items-center justify-center">
                <Heart className="w-4 h-4 text-emerald-700" />
              </div>
              <div>
                <div className="text-xs text-slate-500">Economia média</div>
                <div className="font-bold text-slate-900">R$ 47,90 / mês</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-6xl mx-auto px-6 pb-20">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { Icon: MapPin, title: "Mercados próximos", desc: "Geolocalização automática para encontrar mercados perto de você." },
            { Icon: Search, title: "Busca inteligente", desc: "Encontre produtos rapidamente e compare em tempo real." },
            { Icon: Heart, title: "Favoritos", desc: "Salve produtos e mercados que mais usa." },
            { Icon: ListChecks, title: "Listas em PDF", desc: "Gere um checklist organizado para suas compras." },
          ].map((f, i) => (
            <div key={f.title} className="kalirr-card p-5 animate-fade-up" style={{ animationDelay: `${i * 0.08}s` }} data-testid={`feature-${i}`}>
              <div className="w-10 h-10 rounded-xl bg-sky-100 flex items-center justify-center mb-3">
                <f.Icon className="w-5 h-5 text-sky-700" />
              </div>
              <div className="font-semibold text-slate-900">{f.title}</div>
              <div className="text-sm text-slate-600 mt-1 leading-relaxed">{f.desc}</div>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-slate-100">
        <div className="max-w-6xl mx-auto px-6 py-6 text-sm text-slate-500 flex items-center justify-between">
          <span>© {new Date().getFullYear()} KALIRR. Economize de forma inteligente.</span>
          <span className="kalirr-logo text-base">KALIRR</span>
        </div>
      </footer>
    </div>
  );
}

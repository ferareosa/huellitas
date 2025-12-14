import { AlgoliaBadge } from "./algolia-badge";

type Metric = {
  label: string;
  value: string;
};

type HeroSectionProps = {
  metrics: Metric[];
};

export function HeroSection({ metrics }: HeroSectionProps) {
  return (
    <section className="flex flex-col gap-8 rounded-[40px] border border-white/10 bg-gradient-to-br from-slate-900/80 to-slate-900/40 p-6 shadow-2xl shadow-black/20 lg:flex-row lg:items-center lg:p-10">
      <div className="flex-1 space-y-6">
        <AlgoliaBadge />
        <div className="space-y-4">
          <p className="text-sm font-semibold uppercase tracking-[0.4em] text-white/60">
            Huellitas · Red colaborativa
          </p>
          <h1 className="text-3xl font-semibold leading-tight sm:text-4xl lg:text-5xl">
            Levanta pedidos de búsqueda y adopción en minutos
          </h1>
          <p className="text-base text-white/70 sm:text-lg">
            Centraliza reportes de mascotas perdidas, geolocaliza los últimos avistamientos y
            coordina adopciones con la comunidad usando datos en tiempo real de Algolia y
            autenticación segura con Supabase.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button className="flex-1 rounded-full bg-emerald-400 px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300 sm:flex-none">
            Levantar reporte
          </button>
          <button className="flex-1 rounded-full border border-white/30 px-6 py-3 text-sm font-semibold text-white transition hover:border-white/60 sm:flex-none">
            Ver adopciones disponibles
          </button>
        </div>
      </div>
      <div className="flex flex-1 flex-wrap gap-4 rounded-3xl border border-white/10 bg-white/5 p-6">
        {metrics.map((metric) => (
          <article key={metric.label} className="flex min-w-[140px] flex-1 flex-col rounded-2xl bg-white/5 p-4">
            <span className="text-2xl font-semibold sm:text-3xl">{metric.value}</span>
            <span className="text-xs text-white/60 sm:text-sm">{metric.label}</span>
          </article>
        ))}
      </div>
    </section>
  );
}

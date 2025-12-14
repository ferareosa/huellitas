import { Link } from "react-router";

export function RequestsPanel() {
  const items = [
    {
      title: "Búsqueda inmediata",
      description:
        "Comparte el reporte con la red y activa notificaciones segmentadas por colonia.",
    },
    {
      title: "Adopciones responsables",
      description:
        "Filtra perfiles por capacidad del hogar y seguimiento posadopción.",
    },
    {
      title: "Bitácora geográfica",
      description:
        "Vincula fotos, audio y ubicación exacta para cada avistamiento.",
    },
  ];

  return (
    <section className="flex flex-col gap-4 rounded-3xl border border-slate-100 bg-white p-6 text-slate-900">
      <p className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-500">
        Publica tu busqueda o adopción
      </p>
      <ul className="space-y-4">
        {items.map((item) => (
          <li key={item.title} className="rounded-2xl border border-slate-200 p-4">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">
              {item.title}
            </p>
            <p className="text-sm text-slate-600">{item.description}</p>
          </li>
        ))}
      </ul>
      <Link
        to="/publicar"
        className="mt-2 inline-flex items-center justify-center rounded-full bg-slate-900 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
      >
        Crear publicación
      </Link>
    </section>
  );
}

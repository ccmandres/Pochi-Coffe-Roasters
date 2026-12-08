// Placeholder mientras se cargan los datos de cada página del panel
// (las páginas dependen de la sesión y se renderizan por request).
export default function AdminLoading() {
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Cargando">
      <div className="h-9 w-56 rounded-lg bg-white" />
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-28 rounded-2xl bg-white border border-pochi-border" />
        ))}
      </div>
      <div className="h-80 rounded-2xl bg-white border border-pochi-border" />
    </div>
  );
}

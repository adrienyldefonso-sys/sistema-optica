const modulos = [
  "Pacientes e historial clínico",
  "Recetas",
  "Inventario de lunas",
  "Monturas y accesorios",
  "Ventas y caja",
  "Órdenes de trabajo",
];

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-6 py-16">
      <header className="flex flex-col gap-2">
        <h1 className="text-4xl font-semibold tracking-tight">AresVision</h1>
        <p className="text-lg text-zinc-600">
          Sistema de gestión de la óptica: pacientes, recetas, inventario de
          lunas, ventas y órdenes de trabajo.
        </p>
      </header>
      <section>
        <h2 className="mb-3 text-sm font-medium uppercase tracking-wide text-zinc-500">
          Módulos del MVP (en construcción)
        </h2>
        <ul className="grid gap-2 sm:grid-cols-2">
          {modulos.map((m) => (
            <li key={m} className="rounded-lg border border-zinc-200 px-4 py-3">
              {m}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}

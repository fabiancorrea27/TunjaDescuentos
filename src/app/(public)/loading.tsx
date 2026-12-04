// A route-level fallback so a filter click never leaves the list frozen with no
// sign of progress. The skeleton mirrors the card's own grid, so the page does
// not jump when the real entries arrive.
export default function Loading() {
  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-12" aria-busy="true">
      <header className="border-line border-b pb-6">
        <div className="bg-line h-5 w-40 animate-pulse rounded" />
        <div className="bg-line mt-2 h-9 w-56 animate-pulse rounded" />
        <div className="bg-line mt-3 h-4 w-44 animate-pulse rounded" />
      </header>

      <div className="mt-8 grid gap-x-12 gap-y-0 lg:grid-cols-2">
        {Array.from({ length: 6 }, (_, index) => (
          <div
            className="border-line grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-4 border-b pb-5 pt-4"
            key={index}
          >
            <div className="bg-line h-8 w-16 animate-pulse rounded" />
            <div className="flex flex-col gap-2">
              <div className="bg-line h-3 w-28 animate-pulse rounded" />
              <div className="bg-line h-5 w-full animate-pulse rounded" />
              <div className="bg-line h-4 w-4/5 animate-pulse rounded" />
              <div className="bg-line mt-2 h-3 w-32 animate-pulse rounded" />
            </div>
          </div>
        ))}
      </div>
      <span className="sr-only">Cargando ofertas</span>
    </main>
  );
}

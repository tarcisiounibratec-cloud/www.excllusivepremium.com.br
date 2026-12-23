import { useMemo, useState } from "react";
import { MoveHorizontal } from "lucide-react";
import {
  BeforeAfterItem,
  SERVICES_CATALOG,
  STUDIO_INFO,
  ServiceId,
} from "../data/studioData";
import { StudioImage } from "./StudioImage";

interface BeforeAfterGallerySectionProps {
  items: BeforeAfterItem[];
  onBookService: (serviceId: ServiceId) => void;
}

function BeforeAfterComparisonCard({
  item,
  serviceName,
  onBookService,
}: {
  item: BeforeAfterItem;
  serviceName: string;
  onBookService: (serviceId: ServiceId) => void;
}) {
  const [splitPercent, setSplitPercent] = useState(50);

  return (
    <article
      data-testid={`before-after-card-${item.id}`}
      className="w-[84vw] max-w-[335px] shrink-0 snap-start md:w-auto md:max-w-none rounded-2xl border border-zinc-800 bg-[#101014] overflow-hidden flex flex-col justify-between"
    >
      <div>
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-zinc-950 select-none">
          {/* After layer (full width underneath) */}
          <StudioImage
            src={item.afterImageUrl}
            alt={`Depois do serviço ${serviceName} em ${item.vehicleModel}`}
            className="h-full w-full object-cover"
            fallbackTitle={`${serviceName} · Depois`}
          />

          {/* Before layer clipped on left side */}
          <div
            aria-hidden="true"
            className="absolute inset-0 overflow-hidden"
            style={{ clipPath: `inset(0 ${100 - splitPercent}% 0 0)` }}
          >
            <StudioImage
              src={item.beforeImageUrl}
              alt={`Antes do serviço ${serviceName} em ${item.vehicleModel}`}
              className={`h-full w-full object-cover ${
                !item.watermarked ? "brightness-75 contrast-90 saturate-75" : ""
              }`}
              fallbackTitle={`${serviceName} · Antes`}
            />
          </div>

          {/* Dark gradient scrim top/bottom for crisp text legibility */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-black/70 to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/80 to-transparent"
          />

          {/* Before / After unboxed corner labels */}
          <span className="pointer-events-none absolute top-3 left-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-100 bg-black/70 px-2 py-0.5 rounded">
            Antes
          </span>
          <span className="pointer-events-none absolute top-3 right-3 text-[11px] font-semibold uppercase tracking-wider text-[#F5B800] bg-black/70 px-2 py-0.5 rounded">
            Depois
          </span>

          {/* Seed image watermark overlay (uploaded admin photos already carry baked-in pixel watermark) */}
          {!item.watermarked && (
            <img
              src={STUDIO_INFO.logoUrl}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="pointer-events-none absolute bottom-2 right-2.5 w-28 h-12 object-cover object-center opacity-80 mix-blend-screen [filter:invert(1)_hue-rotate(186deg)_brightness(1.9)_saturate(1.2)]"
            />
          )}

          {/* Split vertical hairline + handle indicator */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 w-0.5 bg-[#F5B800]"
            style={{ left: `${splitPercent}%` }}
          >
            <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full border border-[#F5B800] bg-[#09090B]/95 text-[#F5B800]">
              <MoveHorizontal className="h-4 w-4" aria-hidden="true" />
            </div>
          </div>

          {/* Accessible range slider spanning the image */}
          <input
            type="range"
            min={5}
            max={95}
            value={splitPercent}
            onChange={(e) => setSplitPercent(Number(e.target.value))}
            aria-label={`Comparar antes e depois de ${item.title}`}
            className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
          />
        </div>

        <div className="p-4 sm:p-5 space-y-2.5 sm:space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-medium text-[#F5B800]">
              {serviceName}{" "}
              <span aria-hidden="true" className="text-zinc-600">
                ·
              </span>{" "}
              <span className="text-zinc-300">{item.vehicleModel}</span>
            </p>

            <div className="inline-flex items-center gap-1 rounded-md border border-zinc-800 bg-[#09090B] p-0.5">
              <button
                type="button"
                onClick={() => setSplitPercent(92)}
                className={`rounded px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                  splitPercent >= 80
                    ? "bg-[#F5B800] text-zinc-950 font-semibold"
                    : "text-zinc-400 hover:text-zinc-100"
                }`}
              >
                Antes
              </button>
              <button
                type="button"
                onClick={() => setSplitPercent(50)}
                className={`rounded px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                  splitPercent > 20 && splitPercent < 80
                    ? "bg-[#F5B800] text-zinc-950 font-semibold"
                    : "text-zinc-400 hover:text-zinc-100"
                }`}
              >
                50/50
              </button>
              <button
                type="button"
                onClick={() => setSplitPercent(8)}
                className={`rounded px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                  splitPercent <= 20
                    ? "bg-[#F5B800] text-zinc-950 font-semibold"
                    : "text-zinc-400 hover:text-zinc-100"
                }`}
              >
                Depois
              </button>
            </div>
          </div>

          <div>
            <h3 className="font-display text-base sm:text-lg font-bold text-zinc-50">
              {item.title}
            </h3>
            <p className="mt-1 sm:mt-1.5 text-xs sm:text-sm leading-relaxed text-zinc-400">
              {item.summary}
            </p>
          </div>
        </div>
      </div>

      <div className="px-4 sm:px-5 pb-4 sm:pb-5 pt-3 border-t border-zinc-800/80 flex items-center justify-between gap-3">
        <span className="text-xs text-zinc-500">
          Registro oficial Excllusive
        </span>
        <button
          type="button"
          onClick={() => onBookService(item.serviceId)}
          className="text-xs font-semibold text-[#F5B800] hover:underline cursor-pointer whitespace-nowrap"
        >
          Agendar {serviceName}
        </button>
      </div>
    </article>
  );
}

export function BeforeAfterGallerySection({
  items,
  onBookService,
}: BeforeAfterGallerySectionProps) {
  const [selectedSector, setSelectedSector] = useState<ServiceId | "todos">(
    "todos"
  );

  const serviceNameMap = useMemo(() => {
    const map = {} as Record<ServiceId, string>;
    for (const s of SERVICES_CATALOG) {
      map[s.id] = s.name;
    }
    return map;
  }, []);

  const filteredItems = useMemo(() => {
    if (selectedSector === "todos") return items;
    return items.filter((item) => item.serviceId === selectedSector);
  }, [items, selectedSector]);

  const countBySector = useMemo(() => {
    const counts: Record<string, number> = { todos: items.length };
    for (const s of SERVICES_CATALOG) {
      counts[s.id] = items.filter((i) => i.serviceId === s.id).length;
    }
    return counts;
  }, [items]);

  return (
    <section
      id="galeria"
      className="scroll-mt-16 py-10 lg:py-20 border-b border-zinc-800/80 bg-[#09090B]"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 lg:gap-6">
          <div className="max-w-2xl">
            <p className="text-xs sm:text-sm font-medium text-[#F5B800]">
              Resultados Reais por Setor
            </p>
            <h2
              className="mt-1.5 sm:mt-2 font-display text-2xl sm:text-4xl font-bold tracking-tight text-zinc-50"
              style={{ textWrap: "balance" }}
            >
              Galeria de Antes e Depois do Estúdio
            </h2>
            <p className="mt-2 sm:mt-3 text-sm sm:text-base text-zinc-400">
              Toque em Antes / Depois ou deslize sobre qualquer veículo para
              comparar o acabamento entregue em cada serviço.
            </p>
          </div>
        </div>

        {/* Service sector selector */}
        <div
          role="tablist"
          aria-label="Filtrar galeria de antes e depois por setor de serviço"
          className="mt-5 sm:mt-8 flex overflow-x-auto no-scrollbar snap-x sm:flex-wrap gap-2"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedSector === "todos"}
            onClick={() => setSelectedSector("todos")}
            className={`snap-start min-h-[40px] rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              selectedSector === "todos"
                ? "bg-[#F5B800] text-zinc-950"
                : "border border-zinc-800 bg-[#101014] text-zinc-300 hover:border-zinc-700 hover:text-white"
            }`}
          >
            Todos os Setores ({countBySector.todos})
          </button>

          {SERVICES_CATALOG.map((service) => {
            const active = selectedSector === service.id;
            const count = countBySector[service.id] ?? 0;
            return (
              <button
                key={service.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedSector(service.id)}
                className={`snap-start min-h-[40px] rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? "bg-[#F5B800] text-zinc-950"
                    : "border border-zinc-800 bg-[#101014] text-zinc-300 hover:border-zinc-700 hover:text-white"
                }`}
              >
                {service.code} {service.shortName} ({count})
              </button>
            );
          })}
        </div>

        {filteredItems.length === 0 ? (
          <div className="mt-6 sm:mt-8 rounded-2xl border border-dashed border-zinc-800 bg-[#101014] p-8 sm:p-10 text-center">
            <p className="text-sm font-medium text-zinc-200">
              Ainda não há comparativos cadastrados neste setor de serviço.
            </p>
            <p className="mt-1 text-xs text-zinc-400">
              Novos registros de antes e depois são publicados diretamente pelo
              administrador do estúdio.
            </p>
          </div>
        ) : (
          <>
            <p className="md:hidden mt-4 text-[11px] text-zinc-500">
              Deslize lateralmente para ver todos os {filteredItems.length} comparativos
            </p>
            <div className="mt-2 md:mt-8 flex overflow-x-auto no-scrollbar snap-x gap-4 md:grid md:grid-cols-2 lg:grid-cols-3 md:gap-6">
              {filteredItems.map((item) => (
                <BeforeAfterComparisonCard
                  key={item.id}
                  item={item}
                  serviceName={serviceNameMap[item.serviceId] ?? item.serviceId}
                  onBookService={onBookService}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

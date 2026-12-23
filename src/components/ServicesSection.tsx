import { useState } from "react";
import { ArrowRight, Check, ChevronDown, Clock, Shield } from "lucide-react";
import {
  SERVICES_CATALOG,
  ServiceId,
  ServicePricingMap,
  VehicleSize,
} from "../data/studioData";
import { StudioImage } from "./StudioImage";

interface ServicesSectionProps {
  servicePricing: ServicePricingMap;
  onSelectForBooking: (serviceId: ServiceId, vehicleSize: VehicleSize) => void;
}

export function ServicesSection({
  servicePricing,
  onSelectForBooking,
}: ServicesSectionProps) {
  const [activeServiceId, setActiveServiceId] = useState<ServiceId>("ppf");
  const [vehicleSize, setVehicleSize] = useState<VehicleSize>("hatch_sedan");
  const [mobileDetailsOpen, setMobileDetailsOpen] = useState(false);

  const activeService =
    SERVICES_CATALOG.find((s) => s.id === activeServiceId) ??
    SERVICES_CATALOG[0];
  const priceInfo =
    servicePricing[activeService.id]?.[vehicleSize] ??
    activeService.prices[vehicleSize];

  return (
    <section
      id="servicos"
      className="py-10 lg:py-20 border-b border-zinc-800/80 bg-[#09090B]"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 lg:gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs sm:text-sm font-medium text-[#F5B800]">
              Catálogo Técnico de Serviços
            </p>
            <h2
              className="mt-1.5 sm:mt-2 font-display text-2xl sm:text-4xl font-bold tracking-tight text-zinc-50"
              style={{ textWrap: "balance" }}
            >
              Detalhes, prazos e valores transparentes para cada serviço
            </h2>
            <p className="mt-2 sm:mt-3 text-sm sm:text-base text-zinc-400">
              Selecione o procedimento e o porte do veículo para conferir etapas,
              durabilidade e investimento estimado.
            </p>
          </div>

          <div
            role="group"
            aria-label="Porte do veículo"
            className="inline-flex items-center rounded-lg border border-zinc-800 bg-[#121216] p-1 self-start lg:self-auto"
          >
            <button
              type="button"
              onClick={() => setVehicleSize("hatch_sedan")}
              aria-pressed={vehicleSize === "hatch_sedan"}
              className={`min-h-[40px] rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                vehicleSize === "hatch_sedan"
                  ? "bg-[#F5B800] text-zinc-950"
                  : "text-zinc-300 hover:text-white"
              }`}
            >
              Hatch / Sedan
            </button>
            <button
              type="button"
              onClick={() => setVehicleSize("suv_picape")}
              aria-pressed={vehicleSize === "suv_picape"}
              className={`min-h-[40px] rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                vehicleSize === "suv_picape"
                  ? "bg-[#F5B800] text-zinc-950"
                  : "text-zinc-300 hover:text-white"
              }`}
            >
              SUV / Picape
            </button>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Serviços oferecidos"
          className="mt-5 sm:mt-8 flex overflow-x-auto no-scrollbar snap-x gap-2 sm:grid sm:grid-cols-3 lg:grid-cols-6 sm:gap-2.5"
        >
          {SERVICES_CATALOG.map((service) => {
            const isSelected = service.id === activeService.id;
            return (
              <button
                key={service.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveServiceId(service.id)}
                className={`snap-start min-w-[132px] sm:min-w-0 shrink-0 sm:shrink flex min-h-[48px] sm:min-h-[52px] flex-col items-start justify-center rounded-xl border px-3.5 sm:px-4 py-2.5 sm:py-3 text-left transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B800] ${
                  isSelected
                    ? "border-[#F5B800] bg-[#17150D] text-zinc-50"
                    : "border-zinc-800 bg-[#101014] text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                }`}
              >
                <span className="font-mono text-[11px] sm:text-xs tabular-nums text-[#F5B800]">
                  {service.code}
                </span>
                <span className="mt-0.5 text-xs sm:text-sm font-semibold whitespace-nowrap truncate w-full">
                  {service.shortName}
                </span>
              </button>
            );
          })}
        </div>

        <div
          role="tabpanel"
          aria-label={activeService.name}
          className="mt-4 sm:mt-6 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 rounded-2xl border border-zinc-800 bg-[#101014] p-4 sm:p-8 items-stretch"
        >
          <div className="lg:col-span-5 flex flex-col justify-between gap-4 sm:gap-5">
            <div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950 h-44 sm:h-auto sm:aspect-[4/3]">
              <StudioImage
                src={activeService.imageUrl}
                alt={activeService.imageAlt}
                className="h-full w-full object-cover"
                fallbackTitle={activeService.name}
              />
            </div>

            <div className="rounded-xl border border-zinc-800 bg-[#0B0B0E] p-4 sm:p-5">
              <div className="flex items-baseline justify-between gap-4">
                <span className="text-xs font-medium text-zinc-400">
                  Estimativa (
                  {vehicleSize === "hatch_sedan"
                    ? "Hatch / Sedan"
                    : "SUV / Picape"}
                  )
                </span>
                <span className="font-mono text-xs text-zinc-400 tabular-nums">
                  {activeService.code}. {activeService.shortName}
                </span>
              </div>
              <p className="mt-1 sm:mt-1.5 font-display text-2xl font-bold text-[#F5B800] tabular-nums">
                {priceInfo.label}
              </p>

              <div className="mt-3 sm:mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-300">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-[#F5B800]" aria-hidden="true" />
                  {activeService.durationLabel}
                </span>
                <span aria-hidden="true" className="text-zinc-600">
                  ·
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Shield className="h-3.5 w-3.5 text-[#F5B800]" aria-hidden="true" />
                  {activeService.durabilityLabel}
                </span>
              </div>

              <button
                type="button"
                onClick={() => onSelectForBooking(activeService.id, vehicleSize)}
                className="mt-4 sm:mt-5 inline-flex w-full min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#F5B800] px-4 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-[#FACC15] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                Agendar {activeService.shortName}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs text-zinc-400">
                <span className="font-mono tabular-nums text-[#F5B800]">
                  Serviço {activeService.code}
                </span>
                <span aria-hidden="true">·</span>
                <span>{activeService.tagline}</span>
              </div>

              <h3 className="mt-1.5 sm:mt-2 font-display text-xl sm:text-3xl font-bold text-zinc-50">
                {activeService.name}
              </h3>

              <p className="mt-2 sm:mt-3 text-sm sm:text-base leading-relaxed text-zinc-300">
                {activeService.summary}
              </p>

              <button
                type="button"
                onClick={() => setMobileDetailsOpen((prev) => !prev)}
                aria-expanded={mobileDetailsOpen}
                className="md:hidden mt-4 inline-flex w-full min-h-[44px] items-center justify-between rounded-lg border border-zinc-800 bg-[#0B0B0E] px-3.5 py-2 text-xs font-semibold text-zinc-200 hover:border-[#F5B800] hover:text-[#F5B800] transition-colors cursor-pointer"
              >
                <span>
                  {mobileDetailsOpen
                    ? "Ocultar etapas e benefícios"
                    : "Ver etapas do processo e benefícios"}
                </span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform ${
                    mobileDetailsOpen ? "rotate-180 text-[#F5B800]" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>

              <div
                className={`${
                  mobileDetailsOpen ? "grid" : "hidden"
                } md:grid mt-5 sm:mt-7 grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6 border-t border-zinc-800 pt-5 sm:pt-6`}
              >
                <div>
                  <h4 className="text-sm font-semibold text-zinc-100">
                    Etapas do processo
                  </h4>
                  <ol className="mt-3 space-y-2">
                    {activeService.steps.map((step, index) => (
                      <li
                        key={step}
                        className="flex items-start gap-2.5 text-xs sm:text-sm text-zinc-300"
                      >
                        <span className="font-mono text-xs tabular-nums text-[#F5B800] pt-0.5 shrink-0">
                          0{index + 1}.
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                <div>
                  <h4 className="text-sm font-semibold text-zinc-100">
                    Principais benefícios
                  </h4>
                  <ul className="mt-3 space-y-2">
                    {activeService.benefits.map((benefit) => (
                      <li
                        key={benefit}
                        className="flex items-start gap-2.5 text-xs sm:text-sm text-zinc-300"
                      >
                        <Check
                          className="h-4 w-4 text-[#F5B800] mt-0.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>{benefit}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            <div className="mt-4 sm:mt-6 rounded-xl border border-zinc-800/90 bg-[#0B0B0E] p-3.5 sm:p-4">
              <p className="text-xs font-medium text-[#F5B800]">Indicado para</p>
              <p className="mt-1 text-xs sm:text-sm text-zinc-300">
                {activeService.recommendedFor}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

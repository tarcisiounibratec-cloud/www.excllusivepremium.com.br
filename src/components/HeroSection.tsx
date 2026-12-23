import {
  ArrowRight,
  CalendarPlus,
  CarFront,
  MessageSquareText,
  Sparkles,
} from "lucide-react";
import { STUDIO_INFO } from "../data/studioData";
import { StudioImage } from "./StudioImage";

interface HeroSectionProps {
  onBookClick: () => void;
  onTrackClick: () => void;
  onServicesClick: () => void;
  onOpenChat: () => void;
}

const STUDIO_PILLARS = [
  {
    index: "01",
    title: "Aplicação de PPF",
    detail:
      "Película TPU autorregenerativa com garantia de até 10 anos contra amarelamento.",
  },
  {
    index: "02",
    title: "Polimento & Vitrificação 9H",
    detail:
      "Correção técnica de verniz e proteção cerâmica contra sol e maresia de João Pessoa.",
  },
  {
    index: "03",
    title: "Agendamento Direto",
    detail:
      "Escolha serviço, porte e horário no site com protocolo imediato de acompanhamento.",
  },
  {
    index: "04",
    title: "Atendimento Digital 24h",
    detail:
      "Tire dúvidas sobre prazos, valores e cuidados a qualquer hora pelo chat ou FAQ.",
  },
];

export function HeroSection({
  onBookClick,
  onTrackClick,
  onServicesClick,
  onOpenChat,
}: HeroSectionProps) {
  return (
    <section
      id="inicio"
      className="border-b border-zinc-800/80 bg-[#09090B] pt-5 pb-8 lg:pt-14 lg:pb-16"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:gap-10 lg:grid-cols-12 lg:items-stretch">
          <div className="flex flex-col justify-between lg:col-span-6 py-1 lg:py-2">
            <div>
              <p className="text-xs sm:text-sm font-medium text-[#F5B800] tracking-wide">
                {STUDIO_INFO.brandName} · {STUDIO_INFO.city}
              </p>

              <h1
                className="mt-2.5 sm:mt-4 font-display font-bold tracking-tight text-zinc-50 leading-[1.06]"
                style={{
                  fontSize: "clamp(2rem, 4vw, 3.75rem)",
                  textWrap: "balance",
                }}
              >
                {STUDIO_INFO.slogan}.
              </h1>

              <p className="mt-3 sm:mt-5 max-w-xl text-sm sm:text-base leading-relaxed text-zinc-300">
                Estética automotiva de precisão na Torre, João Pessoa. Proteção
                com PPF, polimento técnico e express, vitrificação cerâmica 9H,
                lavagem premium e preparação para revenda com agendamento e
                acompanhamento no site.
              </p>
            </div>

            {/* Instant Mobile Entry Shortcuts: Services, Book & Track My Car */}
            <div className="mt-5 md:hidden space-y-2.5">
              <div
                data-testid="mobile-hero-quick-actions"
                className="grid grid-cols-3 gap-2"
              >
                <button
                  type="button"
                  onClick={onServicesClick}
                  className="flex min-h-[68px] flex-col items-center justify-center gap-1.5 rounded-xl border border-zinc-800 bg-[#121216] px-2 py-2.5 text-center text-xs font-semibold text-zinc-100 hover:border-[#F5B800] hover:text-[#F5B800] transition-colors cursor-pointer"
                >
                  <Sparkles
                    className="h-4 w-4 text-[#F5B800]"
                    aria-hidden="true"
                  />
                  <span className="whitespace-nowrap">Serviços</span>
                </button>

                <button
                  type="button"
                  onClick={onBookClick}
                  className="flex min-h-[68px] flex-col items-center justify-center gap-1.5 rounded-xl bg-[#F5B800] px-2 py-2.5 text-center text-xs font-bold text-zinc-950 hover:bg-[#FACC15] transition-colors cursor-pointer"
                >
                  <CalendarPlus className="h-4 w-4" aria-hidden="true" />
                  <span className="whitespace-nowrap">Agendar</span>
                </button>

                <button
                  type="button"
                  onClick={onTrackClick}
                  className="flex min-h-[68px] flex-col items-center justify-center gap-1.5 rounded-xl border border-[#F5B800]/50 bg-[#17150D] px-2 py-2.5 text-center text-xs font-semibold text-[#F5B800] hover:bg-[#F5B800] hover:text-zinc-950 transition-colors cursor-pointer"
                >
                  <CarFront className="h-4 w-4" aria-hidden="true" />
                  <span className="whitespace-nowrap">Meu Carro</span>
                </button>
              </div>

              <button
                type="button"
                onClick={onOpenChat}
                className="inline-flex w-full min-h-[44px] items-center justify-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900/70 px-4 py-2.5 text-xs font-medium text-zinc-200 hover:border-[#F5B800] hover:text-[#F5B800] transition-colors whitespace-nowrap cursor-pointer"
              >
                <MessageSquareText className="h-4 w-4 text-[#F5B800]" aria-hidden="true" />
                Tirar dúvida rápida no chat 24h
              </button>
            </div>

            {/* Desktop Primary CTAs */}
            <div className="hidden md:flex mt-8 flex-row items-center gap-3">
              <button
                type="button"
                onClick={onBookClick}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg bg-[#F5B800] px-6 py-3 text-sm font-semibold text-zinc-950 hover:bg-[#FACC15] transition-colors duration-150 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                Agendar atendimento
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onOpenChat}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900/70 px-5 py-3 text-sm font-medium text-zinc-100 hover:border-[#F5B800] hover:text-[#F5B800] transition-colors duration-150 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B800]"
              >
                <MessageSquareText className="h-4 w-4" aria-hidden="true" />
                Tirar dúvida no chat 24h
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-48 sm:min-h-[340px] lg:h-full overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950">
              <StudioImage
                src={STUDIO_INFO.heroImageUrl}
                alt="SUV preto sob iluminação LED hexagonal dentro do estúdio Excllusive Embelezamento Automotivo"
                className="h-full w-full object-cover"
                fallbackTitle="Estúdio Excllusive · Torre, João Pessoa"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B]/90 via-[#09090B]/20 to-transparent"
              />
              <div className="absolute inset-x-0 bottom-0 p-4 sm:p-6 flex items-end justify-between gap-4">
                <div className="max-w-xs">
                  <p className="text-xs font-medium text-[#F5B800]">
                    Estúdio Climatizado · Torre
                  </p>
                  <p className="mt-0.5 text-xs sm:text-sm font-medium text-zinc-100">
                    Iluminação técnica hexagonal e controle de verniz em
                    micrômetros
                  </p>
                </div>

                <div
                  aria-hidden="true"
                  className="hidden sm:flex shrink-0 w-36 h-12 overflow-hidden items-center justify-end pointer-events-none select-none"
                >
                  <StudioImage
                    src={STUDIO_INFO.logoUrl}
                    alt=""
                    className="w-full h-28 object-cover object-center opacity-75 mix-blend-screen [filter:invert(1)_hue-rotate(186deg)_brightness(1.9)_saturate(1.2)]"
                    fallbackTitle="EXCLLUSIVE"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Horizontal swipe strip on mobile, clean 4-column bar on sm/lg */}
        <div className="mt-6 lg:mt-10 flex overflow-x-auto no-scrollbar snap-x gap-3 sm:gap-0 sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:border sm:border-zinc-800 sm:rounded-xl sm:divide-y sm:divide-y-0 sm:divide-x sm:divide-zinc-800 sm:bg-[#101014]">
          {STUDIO_PILLARS.map((item) => (
            <div
              key={item.index}
              className="min-w-[235px] sm:min-w-0 snap-start rounded-xl sm:rounded-none border border-zinc-800 sm:border-0 bg-[#101014] sm:bg-transparent p-4 sm:p-5 shrink-0 sm:shrink"
            >
              <div className="flex items-center gap-2 text-xs font-mono tabular-nums text-[#F5B800]">
                <span>{item.index}</span>
                <span aria-hidden="true">·</span>
                <span className="font-sans font-semibold text-zinc-100 text-sm">
                  {item.title}
                </span>
              </div>
              <p className="mt-1.5 sm:mt-2 text-xs sm:text-sm leading-relaxed text-zinc-400">
                {item.detail}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

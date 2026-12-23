import { useState } from "react";
import { ChevronDown, MessageSquareText, Search } from "lucide-react";
import { FAQ_ITEMS, FaqItem } from "../data/studioData";

interface FaqSectionProps {
  onOpenChat: (initialQuestion?: string) => void;
}

const FAQ_CATEGORIES: Array<FaqItem["category"] | "Todas"> = [
  "Todas",
  "PPF",
  "Vitrificação",
  "Polimento",
  "Lavagem & Revenda",
  "Agendamento",
  "Cursos",
];

export function FaqSection({ onOpenChat }: FaqSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<
    FaqItem["category"] | "Todas"
  >("Todas");
  const [searchQuery, setSearchQuery] = useState("");
  const [openFaqId, setOpenFaqId] = useState<string>(FAQ_ITEMS[0].id);
  const [showAllMobile, setShowAllMobile] = useState(false);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredFaqs = FAQ_ITEMS.filter((item) => {
    const matchesCategory =
      selectedCategory === "Todas" || item.category === selectedCategory;
    if (!matchesCategory) return false;
    if (!normalizedQuery) return true;
    return (
      item.question.toLowerCase().includes(normalizedQuery) ||
      item.answer.toLowerCase().includes(normalizedQuery)
    );
  });

  const canLimitMobile =
    selectedCategory === "Todas" &&
    !normalizedQuery &&
    !showAllMobile &&
    filteredFaqs.length > 4;

  return (
    <section
      id="duvidas"
      className="py-10 lg:py-20 border-b border-zinc-800/80 bg-[#0C0C0F]"
    >
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="text-left sm:text-center max-w-2xl sm:mx-auto">
          <p className="text-xs sm:text-sm font-medium text-[#F5B800]">
            Respostas Imediatas
          </p>
          <h2
            className="mt-1.5 sm:mt-2 font-display text-2xl sm:text-4xl font-bold tracking-tight text-zinc-50"
            style={{ textWrap: "balance" }}
          >
            Perguntas Frequentes
          </h2>
          <p className="mt-2 sm:mt-3 text-sm sm:text-base text-zinc-400">
            Tire suas dúvidas sobre durabilidade, cuidados pós-serviço,
            aplicação de PPF, vitrificação e agendamento.
          </p>
        </div>

        <div className="mt-6 sm:mt-8 space-y-3 sm:space-y-4">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500"
              aria-hidden="true"
            />
            <label htmlFor="faq-search" className="sr-only">
              Pesquisar nas perguntas frequentes
            </label>
            <input
              id="faq-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar dúvida (ex: PPF, maresia, motor, garantia, sinal)..."
              className="w-full min-h-[44px] sm:min-h-[46px] rounded-xl border border-zinc-700 bg-[#09090B] pl-10 pr-4 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-[#F5B800] focus:outline-none"
            />
          </div>

          <div
            role="group"
            aria-label="Filtrar dúvidas por tema"
            className="flex overflow-x-auto no-scrollbar snap-x sm:flex-wrap gap-2"
          >
            {FAQ_CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                aria-pressed={selectedCategory === category}
                className={`snap-start min-h-[38px] rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedCategory === category
                    ? "bg-[#F5B800] text-zinc-950 font-semibold"
                    : "border border-zinc-800 bg-[#111115] text-zinc-300 hover:border-zinc-700"
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 sm:mt-6 rounded-2xl border border-zinc-800 bg-[#101014] divide-y divide-zinc-800/80">
          {filteredFaqs.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-zinc-200">
                Nenhuma pergunta encontrada para &ldquo;{searchQuery}&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => onOpenChat(searchQuery)}
                className="mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#F5B800] px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-[#FACC15] transition-colors cursor-pointer"
              >
                <MessageSquareText className="h-4 w-4" aria-hidden="true" />
                Perguntar no Chat 24h
              </button>
            </div>
          ) : (
            filteredFaqs.map((item, idx) => {
              const isOpen = openFaqId === item.id;
              const hideOnMobile = canLimitMobile && idx >= 4;
              return (
                <div key={item.id} className={hideOnMobile ? "hidden sm:block" : ""}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqId(isOpen ? "" : item.id)}
                    className="flex w-full items-center justify-between gap-4 px-4 sm:px-5 py-3.5 sm:py-4 text-left hover:bg-zinc-900/50 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B800]"
                  >
                    <div>
                      <span className="block text-xs font-medium text-[#F5B800] mb-0.5 sm:mb-1">
                        {item.category}
                      </span>
                      <span className="font-display text-sm sm:text-base font-semibold text-zinc-100">
                        {item.question}
                      </span>
                    </div>
                    <ChevronDown
                      className={`h-5 w-5 text-zinc-400 shrink-0 transition-transform duration-150 ${
                        isOpen ? "rotate-180 text-[#F5B800]" : ""
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div className="px-4 sm:px-5 pb-4 sm:pb-5 pt-1 text-xs sm:text-sm leading-relaxed text-zinc-300">
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {canLimitMobile && (
          <button
            type="button"
            onClick={() => setShowAllMobile(true)}
            className="sm:hidden mt-3 w-full min-h-[44px] rounded-xl border border-zinc-800 bg-[#101014] px-4 py-2.5 text-xs font-semibold text-[#F5B800] hover:border-[#F5B800] transition-colors cursor-pointer"
          >
            Ver todas as {filteredFaqs.length} perguntas frequentes
          </button>
        )}

        <div className="mt-5 sm:mt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-xl border border-zinc-800 bg-[#101014] p-4 sm:p-5">
          <div>
            <p className="text-sm font-semibold text-zinc-100">
              Ficou alguma dúvida específica sobre o seu carro?
            </p>
            <p className="text-xs text-zinc-400 mt-0.5">
              Nosso assistente automatizado responde 24 horas por dia em segundos.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenChat()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#F5B800] px-4 py-2 text-xs font-semibold text-[#F5B800] hover:bg-[#F5B800] hover:text-zinc-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <MessageSquareText className="h-4 w-4" aria-hidden="true" />
            Abrir Chat 24h
          </button>
        </div>
      </div>
    </section>
  );
}

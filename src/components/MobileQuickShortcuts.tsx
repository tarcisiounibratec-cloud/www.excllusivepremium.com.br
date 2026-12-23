import {
  Award,
  CalendarPlus,
  CarFront,
  GraduationCap,
  HelpCircle,
  Images,
  MapPin,
  Sparkles,
  Star,
} from "lucide-react";

export interface QuickShortcutItem {
  id: string;
  href: string;
  label: string;
  bookingTab?: "book" | "track";
  reviewTab?: "list" | "form";
  icon: typeof Sparkles;
}

const MOBILE_SHORTCUTS: QuickShortcutItem[] = [
  { id: "servicos", href: "#servicos", label: "Serviços", icon: Sparkles },
  {
    id: "agendamento",
    href: "#agendamento",
    label: "Agendar",
    bookingTab: "book",
    icon: CalendarPlus,
  },
  {
    id: "historico",
    href: "#historico",
    label: "Meu Carro",
    bookingTab: "track",
    icon: CarFront,
  },
  { id: "galeria", href: "#galeria", label: "Galeria", icon: Images },
  { id: "cursos", href: "#cursos", label: "Cursos", icon: GraduationCap },
  {
    id: "avaliacoes",
    href: "#avaliacoes",
    label: "Avaliações",
    reviewTab: "list",
    icon: Star,
  },
  { id: "estudio", href: "#estudio", label: "Estúdio", icon: Award },
  { id: "duvidas", href: "#duvidas", label: "Dúvidas", icon: HelpCircle },
  { id: "contato", href: "#contato", label: "Contato", icon: MapPin },
];

interface MobileQuickShortcutsProps {
  onNavigateShortcut: (item: QuickShortcutItem) => void;
}

export function MobileQuickShortcuts({
  onNavigateShortcut,
}: MobileQuickShortcutsProps) {
  return (
    <div
      data-testid="mobile-quick-shortcuts"
      className="md:hidden border-b border-zinc-800/80 bg-[#0D0D11] px-4 py-2.5"
    >
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <span className="text-[11px] font-medium text-zinc-400">
          Atalhos rápidos
        </span>
        <span className="text-[11px] text-zinc-500">Deslize para navegar</span>
      </div>
      <nav
        aria-label="Atalhos rápidos do site"
        className="flex items-center gap-2 overflow-x-auto no-scrollbar snap-x"
      >
        {MOBILE_SHORTCUTS.map((item) => {
          const Icon = item.icon;
          const isPrimaryShortcut =
            item.id === "agendamento" || item.id === "historico";
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigateShortcut(item)}
              className={`snap-start inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B800] ${
                isPrimaryShortcut
                  ? "border border-[#F5B800]/50 bg-[#1B180B] text-[#F5B800]"
                  : "border border-zinc-800 bg-[#121216] text-zinc-200 hover:border-zinc-700 hover:text-[#F5B800]"
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

import { useState } from "react";
import { Menu, X } from "lucide-react";

interface NavbarProps {
  onBookClick: () => void;
  onTrackClick?: () => void;
}

const NAV_LINKS = [
  { href: "#servicos", label: "Serviços" },
  { href: "#galeria", label: "Galeria" },
  { href: "#cursos", label: "Cursos" },
  { href: "#historico", label: "Acompanhar" },
  { href: "#avaliacoes", label: "Avaliações" },
];

export function Navbar({ onBookClick, onTrackClick }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-800/80 bg-[#09090B]/95 backdrop-blur-md">
      <div className="mx-auto flex h-14 md:h-16 max-w-6xl items-center justify-between gap-4 md:gap-8 px-4 sm:px-6 lg:px-8">
        <a
          href="#inicio"
          className="font-display text-lg font-bold tracking-tight text-[#F5B800] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B800] rounded-sm"
        >
          EXCLLUSIVE
        </a>

        <nav
          aria-label="Navegação principal"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-300"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:text-[#F5B800] hover:border-[#F5B800] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B800] rounded-sm"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={onBookClick}
            className="inline-flex min-h-[40px] md:min-h-0 items-center justify-center rounded-lg bg-[#F5B800] px-3.5 md:px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-[#FACC15] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <span className="md:hidden">Agendar</span>
            <span className="hidden md:inline">Agendar Serviço</span>
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? "Fechar menu" : "Abrir menu"}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-800 text-zinc-200 hover:border-zinc-700 hover:text-[#F5B800] transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-zinc-800 bg-[#0D0D10] px-4 py-3 space-y-2">
          <nav
            aria-label="Menu móvel"
            className="grid grid-cols-2 gap-1.5"
          >
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => {
                  setMobileOpen(false);
                  if (link.href === "#historico" && onTrackClick) {
                    e.preventDefault();
                    onTrackClick();
                  }
                }}
                className="flex min-h-[44px] items-center rounded-lg border border-zinc-800/80 bg-[#121216] px-3 text-xs font-medium text-zinc-200 hover:border-[#F5B800] hover:text-[#F5B800] whitespace-nowrap"
              >
                {link.href === "#historico" ? "Meu Veículo" : link.label}
              </a>
            ))}
            <a
              href="#estudio"
              onClick={() => setMobileOpen(false)}
              className="flex min-h-[44px] items-center rounded-lg border border-zinc-800/80 bg-[#121216] px-3 text-xs font-medium text-zinc-200 hover:border-[#F5B800] hover:text-[#F5B800] whitespace-nowrap"
            >
              Estúdio na Torre
            </a>
            <a
              href="#duvidas"
              onClick={() => setMobileOpen(false)}
              className="flex min-h-[44px] items-center rounded-lg border border-zinc-800/80 bg-[#121216] px-3 text-xs font-medium text-zinc-200 hover:border-[#F5B800] hover:text-[#F5B800] whitespace-nowrap"
            >
              Perguntas Frequentes
            </a>
            <a
              href="#contato"
              onClick={() => setMobileOpen(false)}
              className="flex min-h-[44px] items-center rounded-lg border border-zinc-800/80 bg-[#121216] px-3 text-xs font-medium text-zinc-200 hover:border-[#F5B800] hover:text-[#F5B800] whitespace-nowrap"
            >
              Contato e Endereço
            </a>
          </nav>
        </div>
      )}
    </header>
  );
}

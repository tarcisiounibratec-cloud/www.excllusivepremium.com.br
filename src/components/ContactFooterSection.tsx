import { Clock, Instagram, Mail, MapPin, Phone } from "lucide-react";
import { STUDIO_INFO } from "../data/studioData";
import { StudioImage } from "./StudioImage";

interface ContactFooterSectionProps {
  onOpenChat: () => void;
  onOpenAdmin: () => void;
}

export function ContactFooterSection({
  onOpenChat,
  onOpenAdmin,
}: ContactFooterSectionProps) {
  return (
    <footer id="contato" className="bg-[#09090B] pt-10 pb-20 lg:pt-16 lg:pb-12">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 pb-8 lg:pb-12 border-b border-zinc-800/80">
          <div className="lg:col-span-5 space-y-5">
            <div className="inline-flex w-52 h-16 overflow-hidden items-center justify-start">
              <StudioImage
                src={STUDIO_INFO.logoUrl}
                alt="Excllusive Embelezamento Automotivo"
                className="w-full h-36 object-cover object-center opacity-85 mix-blend-screen [filter:invert(1)_hue-rotate(186deg)_brightness(1.9)_saturate(1.2)]"
                fallbackTitle="EXCLLUSIVE"
              />
            </div>

            <p className="text-sm leading-relaxed text-zinc-400 max-w-sm">
              {STUDIO_INFO.brandName} · &ldquo;{STUDIO_INFO.slogan}&rdquo;.
              Referência em proteção veicular, polimento técnico e estética
              automotiva em João Pessoa, Paraíba.
            </p>

            <button
              type="button"
              onClick={onOpenChat}
              className="inline-flex min-h-[42px] items-center justify-center rounded-lg border border-zinc-700 px-4 py-2 text-xs font-semibold text-zinc-200 hover:border-[#F5B800] hover:text-[#F5B800] transition-colors cursor-pointer"
            >
              Falar com Assistente 24h
            </button>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="rounded-xl border border-zinc-800 bg-[#101014] p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
                <MapPin className="h-4 w-4 text-[#F5B800]" aria-hidden="true" />
                <span>Endereço em João Pessoa</span>
              </div>
              <p className="text-sm text-zinc-300 leading-relaxed">
                {STUDIO_INFO.address}
              </p>
              <p className="text-xs text-zinc-400">
                {STUDIO_INFO.reference} · {STUDIO_INFO.cep}
              </p>

              <div className="pt-2 border-t border-zinc-800/80 space-y-1.5 text-xs text-zinc-300">
                <p className="flex items-center gap-2">
                  <Clock className="h-3.5 w-3.5 text-[#F5B800]" aria-hidden="true" />
                  <span>{STUDIO_INFO.hoursWeek}</span>
                </p>
                <p className="pl-5 text-zinc-400">{STUDIO_INFO.hoursSaturday}</p>
                <p className="pl-5 text-[#F5B800] font-medium">
                  {STUDIO_INFO.digitalSupport}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-zinc-800 bg-[#101014] p-5 space-y-3">
              <h3 className="text-sm font-semibold text-zinc-100">
                Canais de Contato
              </h3>
              <ul className="space-y-2.5 text-sm text-zinc-300">
                <li>
                  <a
                    href={STUDIO_INFO.phoneHref}
                    className="inline-flex items-center gap-2 hover:text-[#F5B800] transition-colors font-mono tabular-nums"
                  >
                    <Phone className="h-4 w-4 text-[#F5B800]" aria-hidden="true" />
                    {STUDIO_INFO.phoneDisplay}
                  </a>
                </li>
                <li>
                  <a
                    href={`mailto:${STUDIO_INFO.email}`}
                    className="inline-flex items-center gap-2 hover:text-[#F5B800] transition-colors break-all"
                  >
                    <Mail className="h-4 w-4 text-[#F5B800] shrink-0" aria-hidden="true" />
                    {STUDIO_INFO.email}
                  </a>
                </li>
                <li className="inline-flex items-center gap-2 text-zinc-300">
                  <Instagram className="h-4 w-4 text-[#F5B800]" aria-hidden="true" />
                  <span>{STUDIO_INFO.instagram}</span>
                </li>
              </ul>

              <div className="pt-2 border-t border-zinc-800/80">
                <p className="text-xs text-zinc-400">
                  Prefere resolver agora? Use o agendamento online ou o chat
                  automatizado 24h no canto da tela.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
          <p>
            © 2026 {STUDIO_INFO.brandName} · João Pessoa, PB. Todos os direitos
            reservados.
          </p>
          <nav aria-label="Links do rodapé" className="flex flex-wrap items-center gap-5">
            <a href="#servicos" className="hover:text-zinc-300">
              Serviços
            </a>
            <a href="#galeria" className="hover:text-zinc-300">
              Antes e Depois
            </a>
            <a href="#cursos" className="hover:text-zinc-300">
              Seja Excllusivo
            </a>
            <a href="#agendamento" className="hover:text-zinc-300">
              Agendar
            </a>
            <a href="#historico" className="hover:text-zinc-300">
              Acompanhar Meu Carro
            </a>
            <a href="#avaliacoes" className="hover:text-zinc-300">
              Avaliações
            </a>
            <a href="#duvidas" className="hover:text-zinc-300">
              Perguntas Frequentes
            </a>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="text-zinc-400 hover:text-[#F5B800] transition-colors cursor-pointer"
            >
              Área do Administrador
            </button>
          </nav>
        </div>
      </div>
    </footer>
  );
}

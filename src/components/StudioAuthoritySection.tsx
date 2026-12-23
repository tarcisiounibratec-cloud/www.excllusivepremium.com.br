import { STUDIO_INFO } from "../data/studioData";
import { StudioImage } from "./StudioImage";

const STUDIO_STANDARDS = [
  {
    code: "01",
    title: "Inspeção sob luz técnica",
    desc: "Avaliamos a pintura em cabine escura com iluminação hexagonal de alto IRC antes e depois de cada etapa.",
  },
  {
    code: "02",
    title: "Produtos certificados",
    desc: "Trabalhamos apenas com películas TPU com filtro UV, coatings SiO₂ 9H e shampoos pH neutro seguros para verniz.",
  },
  {
    code: "03",
    title: "Transparência de etapas",
    desc: "Cada carro recebe um protocolo exclusivo para o cliente acompanhar a evolução do atendimento diretamente no site.",
  },
  {
    code: "04",
    title: "Especialistas em João Pessoa",
    desc: "Protocolos calibrados para enfrentar o sol intenso, chuva tropical e maresia da orla paraibana.",
  },
];

export function StudioAuthoritySection() {
  return (
    <section
      id="estudio"
      className="py-10 lg:py-20 border-b border-zinc-800/80 bg-[#0C0C0F]"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-stretch">
          <div className="lg:col-span-5">
            <div className="relative h-56 sm:min-h-[340px] lg:h-full overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950">
              <StudioImage
                src={STUDIO_INFO.founderPhotoUrl}
                alt="Especialista da Excllusive Embelezamento Automotivo dentro do estúdio em João Pessoa"
                className="h-full w-full object-cover object-top"
                fallbackTitle="Equipe Excllusive"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B]/90 via-transparent to-transparent"
              />
              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-[#F5B800]">
                    Padrão Excllusive · Torre
                  </p>
                  <p className="text-sm font-medium text-zinc-100">
                    Cuidado artesanal com precisão técnica
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col justify-between">
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 pb-4 sm:pb-6 border-b border-zinc-800">
                <div>
                  <p className="text-xs sm:text-sm font-medium text-[#F5B800]">
                    Sobre o Estúdio
                  </p>
                  <h2
                    className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-50"
                    style={{ textWrap: "balance" }}
                  >
                    Estética automotiva pensada para durar no litoral paraibano
                  </h2>
                </div>

                <div
                  className="hidden sm:flex shrink-0 w-48 h-16 overflow-hidden items-center justify-end"
                  title="Logomarca oficial Excllusive Embelezamento Automotivo"
                >
                  <StudioImage
                    src={STUDIO_INFO.logoUrl}
                    alt="Logomarca Excllusive Embelezamento Automotivo"
                    className="w-full h-36 object-cover object-center opacity-85 mix-blend-screen [filter:invert(1)_hue-rotate(186deg)_brightness(1.9)_saturate(1.2)]"
                    fallbackTitle="EXCLLUSIVE"
                  />
                </div>
              </div>

              <p className="mt-4 sm:mt-5 text-sm sm:text-base leading-relaxed text-zinc-300">
                Na {STUDIO_INFO.brandName}, cada veículo passa por um processo
                estruturado para entregar exatamente o que promete o nosso
                lema: <strong className="text-zinc-100">{STUDIO_INFO.slogan}</strong>.
                Do carro 0 km que precisa de PPF antes de pegar estrada ao
                seminovo preparado para valorização na revenda, documentamos
                cada etapa com clareza.
              </p>
            </div>

            <div className="mt-5 sm:mt-8 flex overflow-x-auto no-scrollbar snap-x gap-3 sm:grid sm:grid-cols-2 sm:gap-5">
              {STUDIO_STANDARDS.map((item) => (
                <div
                  key={item.code}
                  className="min-w-[245px] sm:min-w-0 shrink-0 sm:shrink snap-start rounded-xl border border-zinc-800/90 bg-[#111115] p-4"
                >
                  <div className="flex items-center gap-2 text-xs font-mono tabular-nums text-[#F5B800]">
                    <span>{item.code}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-sans text-sm font-semibold text-zinc-100">
                      {item.title}
                    </span>
                  </div>
                  <p className="mt-1.5 sm:mt-2 text-xs sm:text-sm leading-relaxed text-zinc-400">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

import { ChangeEvent, FormEvent, useMemo, useState } from "react";
import { ImagePlus, ShieldCheck, Trash2, Upload } from "lucide-react";
import {
  BeforeAfterItem,
  SERVICES_CATALOG,
  STUDIO_INFO,
  ServiceId,
} from "../data/studioData";
import { applyExcllusiveWatermarkToFile } from "../utils/watermark";
import { StudioImage } from "./StudioImage";

export interface CreateBeforeAfterPayload {
  serviceId: ServiceId;
  title: string;
  vehicleModel: string;
  summary: string;
  beforeImageDataUrl: string;
  afterImageDataUrl: string;
}

interface AdminGalleryTabProps {
  items: BeforeAfterItem[];
  onCreateItem: (
    payload: CreateBeforeAfterPayload
  ) => Promise<{ ok: boolean; error?: string }>;
  onDeleteItem: (id: string) => Promise<{ ok: boolean; error?: string }>;
}

export function AdminGalleryTab({
  items,
  onCreateItem,
  onDeleteItem,
}: AdminGalleryTabProps) {
  const [selectedSector, setSelectedSector] = useState<ServiceId>("ppf");
  const [title, setTitle] = useState("");
  const [vehicleModel, setVehicleModel] = useState("");
  const [summary, setSummary] = useState("");
  const [beforeDataUrl, setBeforeDataUrl] = useState<string | null>(null);
  const [afterDataUrl, setAfterDataUrl] = useState<string | null>(null);
  const [processingSide, setProcessingSide] = useState<
    "before" | "after" | null
  >(null);
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const sectorInfo = useMemo(
    () =>
      SERVICES_CATALOG.find((s) => s.id === selectedSector) ??
      SERVICES_CATALOG[0],
    [selectedSector]
  );

  const sectorItems = useMemo(
    () => items.filter((item) => item.serviceId === selectedSector),
    [items, selectedSector]
  );

  const countBySector = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const s of SERVICES_CATALOG) {
      counts[s.id] = items.filter((item) => item.serviceId === s.id).length;
    }
    return counts;
  }, [items]);

  async function handleFileChange(
    side: "before" | "after",
    event: ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setFeedback(null);
    setProcessingSide(side);
    try {
      const watermarkedUrl = await applyExcllusiveWatermarkToFile(file);
      if (side === "before") {
        setBeforeDataUrl(watermarkedUrl);
      } else {
        setAfterDataUrl(watermarkedUrl);
      }
    } catch (err) {
      setFeedback({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Não foi possível processar a imagem.",
      });
    } finally {
      setProcessingSide(null);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);

    if (title.trim().length < 3) {
      setFeedback({
        type: "error",
        text: "Informe um título descritivo (mínimo 3 caracteres).",
      });
      return;
    }
    if (vehicleModel.trim().length < 2) {
      setFeedback({ type: "error", text: "Informe o modelo do veículo." });
      return;
    }
    if (summary.trim().length < 5) {
      setFeedback({
        type: "error",
        text: "Informe um resumo do antes e depois realizado.",
      });
      return;
    }
    if (!beforeDataUrl || !afterDataUrl) {
      setFeedback({
        type: "error",
        text: "Anexe tanto a foto de Antes quanto a foto de Depois.",
      });
      return;
    }

    setIsSaving(true);
    const res = await onCreateItem({
      serviceId: selectedSector,
      title: title.trim(),
      vehicleModel: vehicleModel.trim(),
      summary: summary.trim(),
      beforeImageDataUrl: beforeDataUrl,
      afterImageDataUrl: afterDataUrl,
    });
    setIsSaving(false);

    if (!res.ok) {
      setFeedback({
        type: "error",
        text: res.error || "Não foi possível salvar na galeria.",
      });
      return;
    }

    setTitle("");
    setVehicleModel("");
    setSummary("");
    setBeforeDataUrl(null);
    setAfterDataUrl(null);
    setFeedback({
      type: "success",
      text: `Registro publicado no setor ${sectorInfo.name} com marca d'água Excllusive automática.`,
    });
  }

  async function handleDelete(id: string) {
    setDeletingId(id);
    setFeedback(null);
    const res = await onDeleteItem(id);
    setDeletingId(null);
    if (!res.ok) {
      setFeedback({
        type: "error",
        text: res.error || "Não foi possível remover o item.",
      });
    }
  }

  return (
    <section
      role="tabpanel"
      aria-label="Galeria Antes e Depois"
      className="space-y-6"
    >
      {/* Service sector selector */}
      <div className="rounded-2xl border border-zinc-800 bg-[#101014] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-zinc-50">
              Setores por Tipo de Serviço
            </h2>
            <p className="text-xs text-zinc-400">
              Selecione o setor para visualizar ou adicionar fotos de Antes e
              Depois com marca d&apos;água automática Excllusive.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#F5B800]">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            Marca d&apos;água automática ativa
          </span>
        </div>

        <div
          role="tablist"
          aria-label="Setores da galeria de antes e depois"
          className="flex flex-wrap gap-2"
        >
          {SERVICES_CATALOG.map((service) => {
            const active = selectedSector === service.id;
            return (
              <button
                key={service.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setSelectedSector(service.id);
                  setFeedback(null);
                }}
                className={`min-h-[40px] rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? "bg-[#F5B800] text-zinc-950"
                    : "border border-zinc-800 bg-[#09090B] text-zinc-300 hover:border-zinc-700 hover:text-white"
                }`}
              >
                {service.code}. {service.name} ({countBySector[service.id] ?? 0})
              </button>
            );
          })}
        </div>
      </div>

      {/* Add new Before & After to active sector */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-2xl border border-zinc-800 bg-[#101014] p-5 sm:p-6 space-y-5"
      >
        <div className="border-b border-zinc-800 pb-3">
          <h3 className="font-display text-lg font-bold text-zinc-50 flex items-center gap-2">
            <ImagePlus className="h-4 w-4 text-[#F5B800]" aria-hidden="true" />
            Adicionar Antes e Depois em: {sectorInfo.name}
          </h3>
          <p className="mt-0.5 text-xs text-zinc-400">
            Ao anexar qualquer imagem, a logomarca Excllusive é aplicada
            automaticamente em formato de marca d&apos;água antes da publicação.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="gallery-title"
              className="block text-xs font-medium text-zinc-300 mb-1.5"
            >
              Título do resultado
            </label>
            <input
              id="gallery-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={`Ex: ${sectorInfo.shortName} Completo com Brilho Espelhado`}
              className="w-full min-h-[42px] rounded-lg border border-zinc-700 bg-[#09090B] px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-[#F5B800] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="gallery-vehicle-model"
              className="block text-xs font-medium text-zinc-300 mb-1.5"
            >
              Modelo do carro
            </label>
            <input
              id="gallery-vehicle-model"
              type="text"
              value={vehicleModel}
              onChange={(e) => setVehicleModel(e.target.value)}
              placeholder="Ex: Porsche Cayenne"
              className="w-full min-h-[42px] rounded-lg border border-zinc-700 bg-[#09090B] px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-[#F5B800] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="gallery-summary"
            className="block text-xs font-medium text-zinc-300 mb-1.5"
          >
            Descrição técnica do resultado
          </label>
          <textarea
            id="gallery-summary"
            rows={2}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Descreva os defeitos tratados no antes e o acabamento obtido no depois."
            className="w-full rounded-lg border border-zinc-700 bg-[#09090B] px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-[#F5B800] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {/* BEFORE IMAGE INPUT */}
          <div className="rounded-xl border border-zinc-800 bg-[#09090B] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-zinc-200">
                Imagem do Antes
              </span>
              <span className="text-[11px] text-zinc-400">
                Marca d&apos;água automática
              </span>
            </div>

            <label
              htmlFor="gallery-before-file"
              className="flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-dashed border-zinc-700 bg-[#101014] px-3 py-2 text-xs font-medium text-zinc-200 hover:border-[#F5B800] hover:text-[#F5B800] transition-colors cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              {processingSide === "before"
                ? "Aplicando marca d'água..."
                : beforeDataUrl
                ? "Trocar foto do Antes"
                : "Selecionar foto do Antes"}
            </label>
            <input
              id="gallery-before-file"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => handleFileChange("before", e)}
              className="sr-only"
            />

            {beforeDataUrl && (
              <div className="overflow-hidden rounded-lg border border-zinc-800 aspect-[16/10] bg-black">
                <img
                  src={beforeDataUrl}
                  alt="Prévia do Antes com marca d'água Excllusive"
                  className="h-full w-full object-cover"
                />
              </div>
            )}
          </div>

          {/* AFTER IMAGE INPUT */}
          <div className="rounded-xl border border-zinc-800 bg-[#09090B] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#F5B800]">
                Imagem do Depois
              </span>
              <span className="text-[11px] text-zinc-400">
                Marca d&apos;água automática
              </span>
            </div>

            <label
              htmlFor="gallery-after-file"
              className="flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-dashed border-zinc-700 bg-[#101014] px-3 py-2 text-xs font-medium text-zinc-200 hover:border-[#F5B800] hover:text-[#F5B800] transition-colors cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              {processingSide === "after"
                ? "Aplicando marca d'água..."
                : afterDataUrl
                ? "Trocar foto do Depois"
                : "Selecionar foto do Depois"}
            </label>
            <input
              id="gallery-after-file"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => handleFileChange("after", e)}
              className="sr-only"
            />

            {afterDataUrl && (
              <div className="overflow-hidden rounded-lg border border-zinc-800 aspect-[16/10] bg-black">
                <img
                  src={afterDataUrl}
                  alt="Prévia do Depois com marca d'água Excllusive"
                  className="h-full w-full object-cover"
                />
              </div>
            )}
          </div>
        </div>

        {feedback && (
          <div
            role={feedback.type === "error" ? "alert" : "status"}
            className={`rounded-xl border p-3.5 text-xs font-medium ${
              feedback.type === "error"
                ? "border-rose-500/40 bg-rose-950/30 text-rose-200"
                : "border-emerald-500/40 bg-emerald-950/30 text-emerald-200"
            }`}
          >
            {feedback.text}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSaving || processingSide !== null}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#F5B800] px-5 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-[#FACC15] disabled:opacity-60 transition-colors cursor-pointer"
          >
            <ImagePlus className="h-4 w-4" aria-hidden="true" />
            {isSaving
              ? "Publicando na galeria..."
              : `Publicar em ${sectorInfo.shortName}`}
          </button>
        </div>
      </form>

      {/* Existing entries in active sector */}
      <div className="space-y-4">
        <h3 className="font-display text-base font-bold text-zinc-200">
          Publicados no setor {sectorInfo.name} ({sectorItems.length})
        </h3>

        {sectorItems.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-800 bg-[#101014] p-8 text-center text-xs text-zinc-400">
            Nenhum antes e depois publicado neste setor ainda. Use o formulário
            acima para adicionar o primeiro.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sectorItems.map((item) => (
              <article
                key={item.id}
                data-testid={`admin-gallery-item-${item.id}`}
                className="rounded-xl border border-zinc-800 bg-[#101014] p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-[#F5B800]">
                      {sectorInfo.name} · {item.vehicleModel}
                    </p>
                    <h4 className="mt-0.5 font-display text-base font-bold text-zinc-100">
                      {item.title}
                    </h4>
                  </div>

                  <button
                    type="button"
                    disabled={deletingId === item.id}
                    onClick={() => handleDelete(item.id)}
                    aria-label={`Remover comparativo ${item.title}`}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-zinc-800 px-2.5 py-1 text-xs text-zinc-400 hover:border-rose-500/60 hover:text-rose-300 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Excluir
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="relative overflow-hidden rounded-lg border border-zinc-800 aspect-[16/10] bg-black">
                    <StudioImage
                      src={item.beforeImageUrl}
                      alt={`Antes — ${item.title}`}
                      className="h-full w-full object-cover"
                      fallbackTitle="Antes"
                    />
                    <span className="absolute top-1.5 left-1.5 rounded bg-black/75 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-zinc-100">
                      Antes
                    </span>
                    {!item.watermarked && (
                      <img
                        src={STUDIO_INFO.logoUrl}
                        alt=""
                        aria-hidden="true"
                        className="pointer-events-none absolute bottom-1 right-1.5 w-20 h-9 object-cover object-center opacity-80 mix-blend-screen [filter:invert(1)_hue-rotate(186deg)_brightness(1.9)_saturate(1.2)]"
                      />
                    )}
                  </div>

                  <div className="relative overflow-hidden rounded-lg border border-zinc-800 aspect-[16/10] bg-black">
                    <StudioImage
                      src={item.afterImageUrl}
                      alt={`Depois — ${item.title}`}
                      className="h-full w-full object-cover"
                      fallbackTitle="Depois"
                    />
                    <span className="absolute top-1.5 left-1.5 rounded bg-black/75 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[#F5B800]">
                      Depois
                    </span>
                    {!item.watermarked && (
                      <img
                        src={STUDIO_INFO.logoUrl}
                        alt=""
                        aria-hidden="true"
                        className="pointer-events-none absolute bottom-1 right-1.5 w-20 h-9 object-cover object-center opacity-80 mix-blend-screen [filter:invert(1)_hue-rotate(186deg)_brightness(1.9)_saturate(1.2)]"
                      />
                    )}
                  </div>
                </div>

                <p className="text-xs text-zinc-400 leading-relaxed">
                  {item.summary}
                </p>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

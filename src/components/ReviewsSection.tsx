import { FormEvent, useMemo, useState } from "react";
import { MessageSquarePlus, Star } from "lucide-react";
import {
  SERVICES_CATALOG,
  ServiceId,
  ServiceReviewRecord,
} from "../data/studioData";
import {
  ReviewFormInput,
  ReviewValidationErrors,
  calculateReviewStats,
  filterReviewsByService,
  validateReviewInput,
} from "../utils/reviews";

interface ReviewsSectionProps {
  reviews: ServiceReviewRecord[];
  onSubmitReview: (input: ReviewFormInput) => Promise<{
    ok: boolean;
    review?: ServiceReviewRecord;
    error?: string;
  }>;
}

function formatDatePtBr(iso: string): string {
  try {
    return new Intl.DateTimeFormat("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export function ReviewsSection({
  reviews,
  onSubmitReview,
}: ReviewsSectionProps) {
  const [mobileTab, setMobileTab] = useState<"list" | "form">("list");
  const [serviceFilter, setServiceFilter] = useState<ServiceId | "todos">(
    "todos"
  );

  const [clientName, setClientName] = useState("");
  const [vehicleModel, setVehicleModel] = useState("");
  const [serviceId, setServiceId] = useState<ServiceId>("vitrificacao");
  const [rating, setRating] = useState<number>(5);
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<ReviewValidationErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedReview, setSubmittedReview] =
    useState<ServiceReviewRecord | null>(null);

  const stats = useMemo(() => calculateReviewStats(reviews), [reviews]);
  const visibleReviews = useMemo(
    () => filterReviewsByService(reviews, serviceFilter),
    [reviews, serviceFilter]
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const payload: ReviewFormInput = {
      clientName,
      vehicleModel,
      serviceId,
      rating,
      message,
    };

    const validation = validateReviewInput(payload);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      setSubmittedReview(null);
      setSubmitError(null);
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);
    const result = await onSubmitReview(payload);
    setIsSubmitting(false);

    if (!result.ok || !result.review) {
      setSubmitError(
        result.error || "Não foi possível publicar sua avaliação agora."
      );
      return;
    }

    setSubmittedReview(result.review);
    setErrors({});
    setClientName("");
    setVehicleModel("");
    setMessage("");
    setRating(5);
  }

  return (
    <section
      id="avaliacoes"
      className="scroll-mt-16 py-10 lg:py-20 border-b border-zinc-800/80 bg-[#0B0B0E]"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 lg:gap-6">
          <div className="max-w-2xl">
            <p className="text-xs sm:text-sm font-medium text-[#F5B800]">
              Opinião de Quem Já Passou Pelo Estúdio
            </p>
            <h2
              className="mt-1.5 sm:mt-2 font-display text-2xl sm:text-4xl font-bold tracking-tight text-zinc-50"
              style={{ textWrap: "balance" }}
            >
              Avaliações e Feedback dos Clientes
            </h2>
            <p className="mt-2 sm:mt-3 text-sm sm:text-base text-zinc-400">
              Confira relatos reais de clientes atendidos em João Pessoa ou
              deixe sua avaliação sobre o serviço no seu veículo.
            </p>
          </div>

          <div className="flex items-center gap-6 rounded-xl border border-zinc-800 bg-[#101014] px-5 py-3 shrink-0 self-start lg:self-auto">
            <div>
              <p className="text-xs text-zinc-400">Nota Média</p>
              <p
                data-testid="reviews-average-score"
                className="mt-0.5 font-mono text-2xl font-bold tabular-nums text-[#F5B800]"
              >
                {stats.average.toFixed(1)}
              </p>
            </div>
            <div className="h-9 w-px bg-zinc-800" aria-hidden="true" />
            <div>
              <p className="text-xs text-zinc-400">Avaliações</p>
              <p
                data-testid="reviews-total-count"
                className="mt-0.5 font-mono text-2xl font-bold tabular-nums text-zinc-50"
              >
                {stats.total}
              </p>
            </div>
          </div>
        </div>

        {/* Mobile Switcher: read reviews or open feedback form without double-stacking */}
        <div
          role="tablist"
          aria-label="Alternar entre avaliações publicadas e formulário de feedback"
          className="lg:hidden mt-5 grid grid-cols-2 gap-1.5 rounded-xl border border-zinc-800 bg-[#121216] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mobileTab === "list"}
            onClick={() => setMobileTab("list")}
            className={`min-h-[44px] rounded-lg px-3 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              mobileTab === "list"
                ? "bg-[#F5B800] text-zinc-950"
                : "text-zinc-300 hover:text-white"
            }`}
          >
            Avaliações ({reviews.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mobileTab === "form"}
            onClick={() => setMobileTab("form")}
            className={`min-h-[44px] rounded-lg px-3 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              mobileTab === "form"
                ? "bg-[#F5B800] text-zinc-950"
                : "text-zinc-300 hover:text-white"
            }`}
          >
            Deixar Avaliação
          </button>
        </div>

        <div className="mt-5 lg:mt-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Left: Submit Customer Feedback Form */}
          <div
            className={`${
              mobileTab === "form" ? "block" : "hidden lg:block"
            } lg:col-span-5 rounded-2xl border border-zinc-800 bg-[#101014] p-4 sm:p-7`}
          >
            <div className="flex items-center justify-between gap-3 border-b border-zinc-800 pb-4">
              <div>
                <h3 className="font-display text-lg sm:text-xl font-bold text-zinc-50">
                  Deixar Avaliação
                </h3>
                <p className="mt-0.5 text-xs text-zinc-400">
                  Conte como foi a experiência com seu carro na Excllusive
                </p>
              </div>
              <MessageSquarePlus
                className="h-5 w-5 text-[#F5B800] shrink-0"
                aria-hidden="true"
              />
            </div>

            {submittedReview && (
              <div
                role="status"
                className="mt-4 rounded-xl border border-emerald-500/40 bg-emerald-950/30 p-4 text-sm text-emerald-200"
              >
                <p className="font-semibold text-emerald-300">
                  Avaliação publicada com sucesso
                </p>
                <p className="mt-1 text-zinc-200">
                  Obrigado pelo seu feedback,{" "}
                  <strong>{submittedReview.clientName}</strong>. Sua mensagem já
                  está visível ao lado.
                </p>
              </div>
            )}

            {submitError && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-rose-500/40 bg-rose-950/30 p-3.5 text-xs text-rose-200"
              >
                {submitError}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
              <div>
                <span className="block text-xs font-medium text-zinc-300 mb-2">
                  Sua nota ({rating} de 5 estrelas)
                </span>
                <div
                  role="group"
                  aria-label="Nota de 1 a 5 estrelas"
                  className="flex items-center gap-1.5"
                >
                  {[1, 2, 3, 4, 5].map((star) => {
                    const active = star <= rating;
                    return (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        aria-label={`Avaliar com ${star} ${
                          star === 1 ? "estrela" : "estrelas"
                        }`}
                        aria-pressed={rating === star}
                        className={`flex h-11 w-11 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                          active
                            ? "border-[#F5B800] bg-[#1B180B] text-[#F5B800]"
                            : "border-zinc-800 bg-[#09090B] text-zinc-600 hover:text-zinc-300"
                        }`}
                      >
                        <Star
                          className={`h-5 w-5 ${active ? "fill-[#F5B800]" : ""}`}
                          aria-hidden="true"
                        />
                      </button>
                    );
                  })}
                </div>
                {errors.rating && (
                  <p className="mt-1 text-xs text-rose-400">{errors.rating}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="review-client-name"
                    className="block text-xs font-medium text-zinc-300 mb-1.5"
                  >
                    Seu nome
                  </label>
                  <input
                    id="review-client-name"
                    type="text"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="Ex: Mariana Vasconcelos"
                    className="w-full min-h-[44px] rounded-lg border border-zinc-700 bg-[#09090B] px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-[#F5B800] focus:outline-none"
                  />
                  {errors.clientName && (
                    <p className="mt-1 text-xs text-rose-400">
                      {errors.clientName}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="review-vehicle-model"
                    className="block text-xs font-medium text-zinc-300 mb-1.5"
                  >
                    Modelo do veículo
                  </label>
                  <input
                    id="review-vehicle-model"
                    type="text"
                    value={vehicleModel}
                    onChange={(e) => setVehicleModel(e.target.value)}
                    placeholder="Ex: Jeep Compass"
                    className="w-full min-h-[44px] rounded-lg border border-zinc-700 bg-[#09090B] px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-[#F5B800] focus:outline-none"
                  />
                  {errors.vehicleModel && (
                    <p className="mt-1 text-xs text-rose-400">
                      {errors.vehicleModel}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="review-service-id"
                  className="block text-xs font-medium text-zinc-300 mb-1.5"
                >
                  Serviço realizado
                </label>
                <select
                  id="review-service-id"
                  value={serviceId}
                  onChange={(e) => setServiceId(e.target.value as ServiceId)}
                  className="w-full min-h-[44px] rounded-lg border border-zinc-700 bg-[#09090B] px-3 py-2 text-sm text-zinc-100 focus:border-[#F5B800] focus:outline-none"
                >
                  {SERVICES_CATALOG.map((service) => (
                    <option key={service.id} value={service.id}>
                      {service.code}. {service.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="review-message"
                  className="block text-xs font-medium text-zinc-300 mb-1.5"
                >
                  Sua mensagem / feedback
                </label>
                <textarea
                  id="review-message"
                  rows={3}
                  maxLength={500}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Conte o que achou do acabamento, do atendimento e do acompanhamento das etapas."
                  className="w-full rounded-lg border border-zinc-700 bg-[#09090B] px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-[#F5B800] focus:outline-none"
                />
                {errors.message && (
                  <p className="mt-1 text-xs text-rose-400">{errors.message}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full min-h-[46px] rounded-lg bg-[#F5B800] px-5 py-3 text-sm font-semibold text-zinc-950 hover:bg-[#FACC15] disabled:opacity-60 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                {isSubmitting ? "Publicando avaliação..." : "Enviar Avaliação"}
              </button>
            </form>
          </div>

          {/* Right: Published Feedback Feed */}
          <div
            className={`${
              mobileTab === "list" ? "block" : "hidden lg:block"
            } lg:col-span-7 space-y-4 sm:space-y-5`}
          >
            <div
              role="group"
              aria-label="Filtrar avaliações por serviço"
              className="flex overflow-x-auto no-scrollbar snap-x sm:flex-wrap gap-1.5"
            >
              <button
                type="button"
                onClick={() => setServiceFilter("todos")}
                aria-pressed={serviceFilter === "todos"}
                className={`snap-start min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  serviceFilter === "todos"
                    ? "bg-[#F5B800] text-zinc-950 font-semibold"
                    : "border border-zinc-800 bg-[#101014] text-zinc-300 hover:border-zinc-700"
                }`}
              >
                Todos ({reviews.length})
              </button>
              {SERVICES_CATALOG.map((service) => (
                <button
                  key={service.id}
                  type="button"
                  onClick={() => setServiceFilter(service.id)}
                  aria-pressed={serviceFilter === service.id}
                  className={`snap-start min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    serviceFilter === service.id
                      ? "bg-[#F5B800] text-zinc-950 font-semibold"
                      : "border border-zinc-800 bg-[#101014] text-zinc-300 hover:border-zinc-700"
                  }`}
                >
                  {service.shortName}
                </button>
              ))}
            </div>

            {visibleReviews.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-zinc-800 bg-[#101014] p-8 text-center">
                <p className="text-sm font-medium text-zinc-200">
                  Ainda não há avaliações registradas para este serviço.
                </p>
                <p className="mt-1 text-xs text-zinc-400">
                  Seja o primeiro a compartilhar sua experiência usando o
                  formulário ao lado.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {visibleReviews.map((item) => (
                  <article
                    key={item.id}
                    data-testid={`review-card-${item.id}`}
                    className="rounded-2xl border border-zinc-800 bg-[#101014] p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="font-display text-base font-semibold text-zinc-100">
                          {item.clientName}
                        </h3>
                        <p className="mt-0.5 text-xs text-zinc-400">
                          <span className="text-[#F5B800] font-medium">
                            {item.serviceName}
                          </span>{" "}
                          <span aria-hidden="true">·</span>{" "}
                          <span>{item.vehicleModel}</span>{" "}
                          <span aria-hidden="true">·</span>{" "}
                          <span className="font-mono tabular-nums">
                            {formatDatePtBr(item.createdAt)}
                          </span>
                        </p>
                      </div>

                      <div
                        className="flex items-center gap-0.5 text-[#F5B800]"
                        aria-label={`Nota ${item.rating} de 5 estrelas`}
                      >
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`h-4 w-4 ${
                              star <= item.rating
                                ? "fill-[#F5B800] text-[#F5B800]"
                                : "text-zinc-700"
                            }`}
                            aria-hidden="true"
                          />
                        ))}
                      </div>
                    </div>

                    <p className="mt-3 text-sm leading-relaxed text-zinc-300">
                      &ldquo;{item.message}&rdquo;
                    </p>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

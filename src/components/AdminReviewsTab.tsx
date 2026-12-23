import { useMemo, useState } from "react";
import { Star, Trash2 } from "lucide-react";
import {
  SERVICES_CATALOG,
  ServiceId,
  ServiceReviewRecord,
} from "../data/studioData";
import { calculateReviewStats, filterReviewsByService } from "../utils/reviews";

interface AdminReviewsTabProps {
  reviews: ServiceReviewRecord[];
  onDeleteReview: (id: string) => Promise<{ ok: boolean; error?: string }>;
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

export function AdminReviewsTab({
  reviews,
  onDeleteReview,
}: AdminReviewsTabProps) {
  const [filterService, setFilterService] = useState<ServiceId | "todos">(
    "todos"
  );
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const stats = useMemo(() => calculateReviewStats(reviews), [reviews]);
  const visible = useMemo(
    () => filterReviewsByService(reviews, filterService),
    [reviews, filterService]
  );

  async function handleDelete(id: string) {
    setDeletingId(id);
    setError(null);
    const res = await onDeleteReview(id);
    setDeletingId(null);
    if (!res.ok) {
      setError(res.error || "Erro ao remover avaliação.");
    }
  }

  return (
    <section
      role="tabpanel"
      aria-label="Avaliações de Clientes"
      className="space-y-5"
    >
      <div className="rounded-xl border border-zinc-800 bg-[#101014] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-zinc-50">
            Feedback e Avaliações Recebidas
          </h2>
          <p className="mt-0.5 text-xs text-zinc-400">
            Média atual:{" "}
            <strong className="font-mono text-[#F5B800] tabular-nums">
              {stats.average.toFixed(1)} / 5.0
            </strong>{" "}
            ({stats.total} mensagens publicadas no site).
          </p>
        </div>

        <select
          aria-label="Filtrar avaliações por serviço"
          value={filterService}
          onChange={(e) =>
            setFilterService(e.target.value as ServiceId | "todos")
          }
          className="min-h-[42px] rounded-lg border border-zinc-700 bg-[#09090B] px-3 py-1.5 text-xs text-zinc-100 focus:border-[#F5B800] focus:outline-none"
        >
          <option value="todos">Todos os serviços ({reviews.length})</option>
          {SERVICES_CATALOG.map((service) => (
            <option key={service.id} value={service.id}>
              {service.name}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <p role="alert" className="text-xs text-rose-400">
          {error}
        </p>
      )}

      {visible.length === 0 ? (
        <div className="rounded-xl border border-zinc-800 bg-[#101014] p-8 text-center text-sm text-zinc-400">
          Nenhuma avaliação encontrada para este filtro.
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((rev) => (
            <article
              key={rev.id}
              data-testid={`admin-review-card-${rev.id}`}
              className="rounded-xl border border-zinc-800 bg-[#101014] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                  <span className="font-semibold text-[#F5B800]">
                    {rev.serviceName}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="text-zinc-200">{rev.vehicleModel}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {formatDatePtBr(rev.createdAt)}
                  </span>
                </div>

                <div className="flex items-center gap-2.5">
                  <h3 className="font-display text-base font-semibold text-zinc-100">
                    {rev.clientName}
                  </h3>
                  <div
                    className="flex items-center gap-0.5"
                    aria-label={`${rev.rating} estrelas`}
                  >
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`h-3.5 w-3.5 ${
                          star <= rev.rating
                            ? "fill-[#F5B800] text-[#F5B800]"
                            : "text-zinc-700"
                        }`}
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                </div>

                <p className="text-sm text-zinc-300 leading-relaxed">
                  &ldquo;{rev.message}&rdquo;
                </p>
              </div>

              <button
                type="button"
                disabled={deletingId === rev.id}
                onClick={() => handleDelete(rev.id)}
                aria-label={`Remover avaliação de ${rev.clientName}`}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-zinc-800 px-3 py-1.5 text-xs text-zinc-400 hover:border-rose-500/60 hover:text-rose-300 transition-colors cursor-pointer shrink-0 self-start disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Remover
              </button>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

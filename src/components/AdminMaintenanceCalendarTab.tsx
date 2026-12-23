import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  ExternalLink,
  MessageCircle,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  AppointmentRecord,
  ClientHealthStatus,
  MaintenanceMilestoneKind,
  MaintenanceMilestoneRecord,
  MaintenanceMilestoneStatus,
  TIME_SLOTS,
} from "../data/studioData";
import { formatIsoDatePtBr } from "../utils/booking";
import {
  buildCalendarEventsMap,
  buildDefaultMaintenancePlan,
  CalendarDaySummary,
  classifyClientHealthStatus,
  getThreeMonthMaintenancePrice,
  isPostCareEligibleService,
  MaintenanceWhatsAppType,
} from "../utils/maintenance";

export interface MaintenanceUpdatePayload {
  kind: MaintenanceMilestoneKind;
  status?: MaintenanceMilestoneStatus;
  scheduledDate?: string;
  scheduledTimeSlot?: string;
  completedDate?: string;
  notes?: string;
}

export interface MaintenanceWhatsAppPayload {
  reminderType: MaintenanceWhatsAppType;
  scheduledDate?: string;
  scheduledTimeSlot?: string;
}

export interface MaintenanceWhatsAppResult {
  ok: boolean;
  deliveryMode?: "cloud_api" | "whatsapp_link";
  whatsappUrl?: string;
  message?: string;
  error?: string;
}

interface AdminMaintenanceCalendarTabProps {
  appointments: AppointmentRecord[];
  onUpdateMaintenance: (
    appointmentId: string,
    payload: MaintenanceUpdatePayload
  ) => Promise<{ ok: boolean; error?: string }>;
  onSendMaintenanceWhatsApp: (
    appointmentId: string,
    payload: MaintenanceWhatsAppPayload
  ) => Promise<MaintenanceWhatsAppResult>;
}

const WEEKDAY_LABELS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

const MONTH_NAMES_PT = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

const HEALTH_META: Record<
  ClientHealthStatus,
  {
    label: string;
    shortLabel: string;
    badgeClass: string;
    dotClass: string;
    ringClass: string;
  }
> = {
  verde: {
    label: "Recém atendido",
    shortLabel: "Verde",
    badgeClass:
      "border-emerald-500/40 bg-emerald-950/50 text-emerald-300",
    dotClass: "bg-emerald-500",
    ringClass: "border-emerald-500/35",
  },
  amarelo: {
    label: "Ofertar prevenção & manutenção",
    shortLabel: "Amarelo",
    badgeClass:
      "border-[#F5B800]/50 bg-[#1B180B] text-[#FACC15]",
    dotClass: "bg-[#F5B800]",
    ringClass: "border-[#F5B800]/45",
  },
  vermelho: {
    label: "Alerta · há bastante tempo",
    shortLabel: "Vermelho",
    badgeClass: "border-rose-500/45 bg-rose-950/50 text-rose-300",
    dotClass: "bg-rose-500",
    ringClass: "border-rose-500/45",
  },
};

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getMonthCells(year: number, monthIndex0: number): Array<string | null> {
  const firstWeekday = new Date(Date.UTC(year, monthIndex0, 1)).getUTCDay();
  const daysInMonth = new Date(
    Date.UTC(year, monthIndex0 + 1, 0)
  ).getUTCDate();
  const cells: Array<string | null> = [];
  for (let i = 0; i < firstWeekday; i += 1) {
    cells.push(null);
  }
  const ym = `${String(year).padStart(4, "0")}-${String(
    monthIndex0 + 1
  ).padStart(2, "0")}`;
  for (let d = 1; d <= daysInMonth; d += 1) {
    cells.push(`${ym}-${String(d).padStart(2, "0")}`);
  }
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }
  return cells;
}

export function AdminMaintenanceCalendarTab({
  appointments,
  onUpdateMaintenance,
  onSendMaintenanceWhatsApp,
}: AdminMaintenanceCalendarTabProps) {
  const todayIso = useMemo(() => getTodayIso(), []);
  const initialDate = useMemo(() => {
    if (/^\d{4}-\d{2}-\d{2}$/.test(todayIso)) return todayIso;
    return "2026-12-15";
  }, [todayIso]);

  const [cursorYear, setCursorYear] = useState(() =>
    Number(initialDate.slice(0, 4))
  );
  const [cursorMonth0, setCursorMonth0] = useState(
    () => Number(initialDate.slice(5, 7)) - 1
  );
  const [selectedDateIso, setSelectedDateIso] = useState(initialDate);
  const [healthFilter, setHealthFilter] = useState<ClientHealthStatus | "all">(
    "all"
  );

  // Per-client scheduling draft state keyed by `${appointmentId}:${kind}`
  const [scheduleDrafts, setScheduleDrafts] = useState<
    Record<string, { date: string; timeSlot: string }>
  >({});
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<{
    appointmentId: string;
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [whatsappDispatchByClient, setWhatsappDispatchByClient] = useState<
    Record<string, MaintenanceWhatsAppResult>
  >({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const calendarMap = useMemo(
    () => buildCalendarEventsMap(appointments, initialDate),
    [appointments, initialDate]
  );

  const clientHealthList = useMemo(() => {
    return appointments
      .filter((a) => a.status !== "Cancelado")
      .map((appointment) => {
        const health = classifyClientHealthStatus(appointment, initialDate);
        const plan =
          appointment.maintenancePlan ??
          (appointment.status === "Concluído" &&
          isPostCareEligibleService(appointment.serviceId)
            ? buildDefaultMaintenancePlan(
                appointment,
                appointment.deliveredDate
              )
            : null);
        return { appointment, health, plan };
      })
      .sort((a, b) => {
        const rank: Record<ClientHealthStatus, number> = {
          vermelho: 3,
          amarelo: 2,
          verde: 1,
        };
        const diff = rank[b.health.status] - rank[a.health.status];
        if (diff !== 0) return diff;
        return b.appointment.date.localeCompare(a.appointment.date);
      });
  }, [appointments, initialDate]);

  const healthCounts = useMemo(() => {
    const counts: Record<ClientHealthStatus, number> = {
      verde: 0,
      amarelo: 0,
      vermelho: 0,
    };
    for (const item of clientHealthList) {
      counts[item.health.status] += 1;
    }
    return counts;
  }, [clientHealthList]);

  const monthCells = useMemo(
    () => getMonthCells(cursorYear, cursorMonth0),
    [cursorYear, cursorMonth0]
  );

  const selectedDaySummary: CalendarDaySummary | undefined =
    calendarMap[selectedDateIso];

  const selectedDayEvents = useMemo(() => {
    if (!selectedDaySummary) return [];
    if (healthFilter === "all") return selectedDaySummary.events;
    return selectedDaySummary.events.filter(
      (ev) => ev.healthStatus === healthFilter
    );
  }, [selectedDaySummary, healthFilter]);

  const filteredPriorityClients = useMemo(() => {
    if (healthFilter === "all") return clientHealthList;
    return clientHealthList.filter(
      (item) => item.health.status === healthFilter
    );
  }, [clientHealthList, healthFilter]);

  function shiftMonth(delta: number) {
    const total = cursorYear * 12 + cursorMonth0 + delta;
    const nextY = Math.floor(total / 12);
    const nextM0 = ((total % 12) + 12) % 12;
    setCursorYear(nextY);
    setCursorMonth0(nextM0);
  }

  function jumpToDate(dateIso: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateIso)) return;
    setCursorYear(Number(dateIso.slice(0, 4)));
    setCursorMonth0(Number(dateIso.slice(5, 7)) - 1);
    setSelectedDateIso(dateIso);
  }

  function getDraftForMilestone(
    appointmentId: string,
    milestone: MaintenanceMilestoneRecord
  ): { date: string; timeSlot: string } {
    const key = `${appointmentId}:${milestone.kind}`;
    return (
      scheduleDrafts[key] ?? {
        date: milestone.scheduledDate || milestone.dueDate,
        timeSlot: milestone.scheduledTimeSlot || "09:30",
      }
    );
  }

  function updateDraft(
    appointmentId: string,
    kind: MaintenanceMilestoneKind,
    patch: Partial<{ date: string; timeSlot: string }>
  ) {
    const key = `${appointmentId}:${kind}`;
    setScheduleDrafts((prev) => {
      const current = prev[key] ?? { date: initialDate, timeSlot: "09:30" };
      return {
        ...prev,
        [key]: { ...current, ...patch },
      };
    });
  }

  async function handleScheduleMilestone(
    appointment: AppointmentRecord,
    milestone: MaintenanceMilestoneRecord
  ) {
    const draft = getDraftForMilestone(appointment.id, milestone);
    const k = `sched:${appointment.id}:${milestone.kind}`;
    setBusyKey(k);
    setActionFeedback(null);
    const result = await onUpdateMaintenance(appointment.id, {
      kind: milestone.kind,
      status: "Agendado",
      scheduledDate: draft.date,
      scheduledTimeSlot: draft.timeSlot,
    });
    setBusyKey(null);
    setActionFeedback({
      appointmentId: appointment.id,
      type: result.ok ? "success" : "error",
      text: result.ok
        ? `Retorno agendado para ${formatIsoDatePtBr(draft.date)} às ${draft.timeSlot}.`
        : result.error || "Não foi possível agendar este retorno.",
    });
  }

  async function handleToggleMilestoneDone(
    appointment: AppointmentRecord,
    milestone: MaintenanceMilestoneRecord
  ) {
    const nextStatus: MaintenanceMilestoneStatus =
      milestone.status === "Concluído" ? "Pendente" : "Concluído";
    const k = `done:${appointment.id}:${milestone.kind}`;
    setBusyKey(k);
    setActionFeedback(null);
    const result = await onUpdateMaintenance(appointment.id, {
      kind: milestone.kind,
      status: nextStatus,
      completedDate: nextStatus === "Concluído" ? initialDate : undefined,
    });
    setBusyKey(null);
    setActionFeedback({
      appointmentId: appointment.id,
      type: result.ok ? "success" : "error",
      text: result.ok
        ? nextStatus === "Concluído"
          ? `${milestone.title} marcada como concluída.`
          : `Etapa reaberta para acompanhamento.`
        : result.error || "Não foi possível atualizar a manutenção.",
    });
  }

  async function handleWhatsAppAction(
    appointment: AppointmentRecord,
    reminderType: MaintenanceWhatsAppType,
    milestone?: MaintenanceMilestoneRecord
  ) {
    const draft = milestone
      ? getDraftForMilestone(appointment.id, milestone)
      : undefined;
    const k = `wa:${appointment.id}:${reminderType}`;
    setBusyKey(k);
    setActionFeedback(null);
    const result = await onSendMaintenanceWhatsApp(appointment.id, {
      reminderType,
      scheduledDate:
        reminderType === "agendamento_retorno"
          ? draft?.date || milestone?.scheduledDate || milestone?.dueDate
          : undefined,
      scheduledTimeSlot:
        reminderType === "agendamento_retorno"
          ? draft?.timeSlot || milestone?.scheduledTimeSlot
          : undefined,
    });
    setBusyKey(null);
    if (result.ok) {
      setWhatsappDispatchByClient((prev) => ({
        ...prev,
        [appointment.id]: result,
      }));
      setActionFeedback({
        appointmentId: appointment.id,
        type: "success",
        text:
          result.deliveryMode === "cloud_api"
            ? "Lembrete enviado diretamente via WhatsApp para o cliente."
            : "Mensagem de WhatsApp gerada e registrada! Clique em Abrir no WhatsApp abaixo.",
      });
    } else {
      setActionFeedback({
        appointmentId: appointment.id,
        type: "error",
        text: result.error || "Falha ao preparar lembrete no WhatsApp.",
      });
    }
  }

  async function handleCopyText(appointmentId: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(appointmentId);
      setTimeout(() => setCopiedId(null), 2500);
    } catch {
      // Clipboard blocked in non-HTTPS contexts
    }
  }

  return (
    <section
      role="tabpanel"
      aria-label="Calendário e Manutenções Pós-Venda"
      data-testid="admin-maintenance-calendar-tab"
      className="space-y-6"
    >
      {/* Legend + Status Filters */}
      <div className="rounded-2xl border border-zinc-800 bg-[#101014] p-5 space-y-4">
        <div className="flex flex-col gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-zinc-50 flex items-center gap-2">
              <CalendarIcon
                className="h-4 w-4 text-[#F5B800]"
                aria-hidden="true"
              />
              Calendário Interativo de Pós-Venda &amp; Manutenções
            </h2>
            <p className="mt-1 text-xs text-zinc-400">
              Pós Vitrificação Cerâmica e PPF: inspeção obrigatória gratuita de{" "}
              <span className="text-zinc-200 font-medium">15 a 20 dias</span>{" "}
              após entrega, mais lembretes de{" "}
              <span className="text-zinc-200 font-medium">3 e 6 meses</span>{" "}
              após a inspeção (3 meses: R$ 350 Hatch/Sedan · R$ 450 SUV/Picape).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setHealthFilter("all")}
              className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                healthFilter === "all"
                  ? "border-[#F5B800] bg-[#F5B800] text-zinc-950"
                  : "border-zinc-700 bg-[#09090B] text-zinc-300 hover:border-zinc-500"
              }`}
            >
              Todos ({clientHealthList.length})
            </button>

            {(["verde", "amarelo", "vermelho"] as ClientHealthStatus[]).map(
              (status) => {
                const meta = HEALTH_META[status];
                const active = healthFilter === status;
                return (
                  <button
                    key={status}
                    type="button"
                    data-testid={`calendar-filter-${status}`}
                    onClick={() =>
                      setHealthFilter(active ? "all" : status)
                    }
                    className={`inline-flex min-h-[38px] items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? `${meta.badgeClass} ring-1 ring-current`
                        : "border-zinc-700 bg-[#09090B] text-zinc-200 hover:border-zinc-500"
                    }`}
                  >
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${meta.dotClass}`}
                      aria-hidden="true"
                    />
                    {meta.label} ({healthCounts[status]})
                  </button>
                );
              }
            )}
          </div>
        </div>
      </div>

      {/* Main Grid: Calendar (Left 7 cols) + Selected Day / Client Controls (Right 5 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Interactive Monthly Grid */}
        <div className="xl:col-span-7 rounded-2xl border border-zinc-800 bg-[#101014] p-4 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3
                data-testid="calendar-month-heading"
                className="font-display text-lg sm:text-xl font-bold text-zinc-50 tabular-nums"
              >
                {MONTH_NAMES_PT[cursorMonth0]} {cursorYear}
              </h3>
              <p className="text-[11px] text-zinc-400">
                Clique em qualquer data para ver clientes agendados, entregas e
                retornos previstos.
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Mês anterior"
                onClick={() => shiftMonth(-1)}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-700 bg-[#09090B] text-zinc-200 hover:border-[#F5B800] hover:text-[#F5B800] transition-colors cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => jumpToDate(initialDate)}
                className="min-h-[36px] rounded-lg border border-zinc-700 bg-[#09090B] px-3 text-xs font-medium text-zinc-200 hover:border-[#F5B800] hover:text-[#F5B800] transition-colors cursor-pointer whitespace-nowrap"
              >
                Hoje
              </button>
              <button
                type="button"
                aria-label="Próximo mês"
                onClick={() => shiftMonth(1)}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-700 bg-[#09090B] text-zinc-200 hover:border-[#F5B800] hover:text-[#F5B800] transition-colors cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center">
            {WEEKDAY_LABELS.map((wd) => (
              <div
                key={wd}
                className="py-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500"
              >
                {wd}
              </div>
            ))}

            {monthCells.map((dateIso, idx) => {
              if (!dateIso) {
                return (
                  <div
                    key={`empty-${idx}`}
                    className="min-h-[72px] sm:min-h-[82px] rounded-lg border border-zinc-900 bg-[#09090B]/40"
                  />
                );
              }

              const summary = calendarMap[dateIso];
              const visibleEvents = summary
                ? healthFilter === "all"
                  ? summary.events
                  : summary.events.filter(
                      (ev) => ev.healthStatus === healthFilter
                    )
                : [];
              const visibleClients = new Set(
                visibleEvents.map((ev) => ev.appointment.id)
              ).size;
              const isSelected = selectedDateIso === dateIso;
              const isToday = initialDate === dateIso;
              const dayNum = Number(dateIso.slice(8, 10));

              const countsByColor = visibleEvents.reduce(
                (acc, ev) => {
                  acc[ev.healthStatus] += 1;
                  return acc;
                },
                { verde: 0, amarelo: 0, vermelho: 0 } as Record<
                  ClientHealthStatus,
                  number
                >
              );

              const dominant: ClientHealthStatus | null =
                countsByColor.vermelho > 0
                  ? "vermelho"
                  : countsByColor.amarelo > 0
                  ? "amarelo"
                  : countsByColor.verde > 0
                  ? "verde"
                  : null;

              return (
                <button
                  key={dateIso}
                  type="button"
                  data-testid={`calendar-day-${dateIso}`}
                  onClick={() => setSelectedDateIso(dateIso)}
                  aria-label={`${formatIsoDatePtBr(dateIso)}${
                    visibleClients > 0
                      ? `: ${visibleClients} cliente${
                          visibleClients > 1 ? "s" : ""
                        }`
                      : ": sem agendamentos"
                  }`}
                  className={`min-h-[72px] sm:min-h-[82px] rounded-lg border p-1.5 sm:p-2 flex flex-col justify-between text-left transition-colors cursor-pointer ${
                    isSelected
                      ? "border-[#F5B800] bg-[#1B180B]/70 ring-1 ring-[#F5B800]"
                      : dominant
                      ? `${HEALTH_META[dominant].ringClass} bg-[#0D0D11] hover:border-zinc-500`
                      : "border-zinc-800/80 bg-[#09090B] hover:border-zinc-600"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 w-full">
                    <span
                      className={`font-mono text-xs font-semibold tabular-nums ${
                        isToday
                          ? "text-[#F5B800]"
                          : visibleClients > 0
                          ? "text-zinc-100"
                          : "text-zinc-500"
                      }`}
                    >
                      {dayNum}
                    </span>

                    {visibleClients > 0 && (
                      <span
                        data-testid={`calendar-count-${dateIso}`}
                        className="rounded px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums bg-zinc-900 text-zinc-100 border border-zinc-700"
                      >
                        {visibleClients}
                      </span>
                    )}
                  </div>

                  {visibleEvents.length > 0 && (
                    <div className="space-y-1 w-full">
                      <div className="flex items-center gap-1 flex-wrap">
                        {countsByColor.verde > 0 && (
                          <span
                            title="Recém atendido"
                            className="h-2 w-2 rounded-full bg-emerald-500"
                          />
                        )}
                        {countsByColor.amarelo > 0 && (
                          <span
                            title="Ofertar prevenção & manutenção"
                            className="h-2 w-2 rounded-full bg-[#F5B800]"
                          />
                        )}
                        {countsByColor.vermelho > 0 && (
                          <span
                            title="Alerta · há bastante tempo"
                            className="h-2 w-2 rounded-full bg-rose-500"
                          />
                        )}
                      </div>
                      <p className="hidden sm:block truncate text-[10px] text-zinc-300">
                        {visibleEvents[0].appointment.clientName.split(" ")[0]}
                        {visibleClients > 1 ? ` +${visibleClients - 1}` : ""}
                      </p>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Date Events & Direct Maintenance Scheduling */}
        <div className="xl:col-span-5 rounded-2xl border border-zinc-800 bg-[#101014] p-4 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-zinc-800 pb-3">
            <div>
              <p className="text-[11px] font-mono uppercase tracking-wider text-[#F5B800]">
                Agenda do Dia Selecionado
              </p>
              <h3
                data-testid="selected-calendar-date-heading"
                className="font-display text-lg font-bold text-zinc-50 tabular-nums"
              >
                {formatIsoDatePtBr(selectedDateIso)}
              </h3>
            </div>
            <span className="font-mono text-xs text-zinc-300 tabular-nums">
              {selectedDayEvents.length} registro
              {selectedDayEvents.length === 1 ? "" : "s"}
            </span>
          </div>

          {selectedDayEvents.length === 0 ? (
            <div className="rounded-xl border border-dashed border-zinc-800 bg-[#09090B] p-6 text-center space-y-2">
              <p className="text-sm font-medium text-zinc-200">
                Nenhum cliente ou manutenção prevista neste dia
              </p>
              <p className="text-xs text-zinc-400">
                Selecione uma data com marcadores coloridos no calendário ou
                gerencie os clientes abaixo na lista de acompanhamento.
              </p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
              {selectedDayEvents.map((ev) => {
                const healthMeta = HEALTH_META[ev.healthStatus];
                const dispatch = whatsappDispatchByClient[ev.appointment.id];
                const plan =
                  ev.appointment.maintenancePlan ??
                  buildDefaultMaintenancePlan(
                    ev.appointment,
                    ev.appointment.deliveredDate
                  );
                const matchingMilestone =
                  ev.eventType !== "servico"
                    ? plan?.milestones.find((m) => m.kind === ev.eventType)
                    : plan?.milestones[0];

                return (
                  <div
                    key={ev.eventId}
                    data-testid={`calendar-day-event-${ev.eventId}`}
                    className="rounded-xl border border-zinc-800 bg-[#09090B] p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono text-zinc-400">
                          <span className="font-semibold text-[#F5B800]">
                            {ev.appointment.protocol}
                          </span>
                          <span>·</span>
                          <span className="text-zinc-200 uppercase">
                            {ev.appointment.plate}
                          </span>
                          {ev.timeSlot && (
                            <>
                              <span>·</span>
                              <span className="text-zinc-300">
                                {ev.timeSlot}
                              </span>
                            </>
                          )}
                        </div>
                        <p className="mt-1 font-display text-sm font-bold text-zinc-100">
                          {ev.appointment.clientName} —{" "}
                          {ev.appointment.vehicleModel}
                        </p>
                        <p className="text-xs text-zinc-300">{ev.title}</p>
                        {ev.priceLabel && (
                          <p className="mt-0.5 font-mono text-[11px] text-[#F5B800] tabular-nums">
                            {ev.priceLabel}
                            {ev.mandatory ? " · Obrigatória" : ""}
                          </p>
                        )}
                      </div>

                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${healthMeta.badgeClass}`}
                      >
                        <span
                          className={`h-2 w-2 rounded-full ${healthMeta.dotClass}`}
                          aria-hidden="true"
                        />
                        {healthMeta.shortLabel}
                      </span>
                    </div>

                    <p className="text-[11px] text-zinc-400 leading-relaxed">
                      {ev.healthReason}
                    </p>

                    {matchingMilestone && (
                      <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-zinc-800/80">
                        <button
                          type="button"
                          onClick={() =>
                            handleWhatsAppAction(
                              ev.appointment,
                              matchingMilestone.kind,
                              matchingMilestone
                            )
                          }
                          disabled={
                            busyKey ===
                            `wa:${ev.appointment.id}:${matchingMilestone.kind}`
                          }
                          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-emerald-500/45 bg-emerald-950/35 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-900/50 transition-colors cursor-pointer"
                        >
                          <MessageCircle
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          Lembrete WhatsApp
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            handleToggleMilestoneDone(
                              ev.appointment,
                              matchingMilestone
                            )
                          }
                          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-zinc-700 bg-[#101014] px-2.5 py-1 text-[11px] font-medium text-zinc-200 hover:border-[#F5B800] hover:text-[#F5B800] transition-colors cursor-pointer"
                        >
                          <CheckCircle2
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          {matchingMilestone.status === "Concluído"
                            ? "Concluída ✓"
                            : "Marcar Concluída"}
                        </button>
                      </div>
                    )}

                    {dispatch?.whatsappUrl && (
                      <div className="rounded-lg border border-emerald-500/35 bg-emerald-950/20 p-2.5 text-[11px] space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-emerald-300">
                            WhatsApp pronto para {ev.appointment.clientName}
                          </span>
                          <a
                            href={dispatch.whatsappUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-[#F5B800] hover:underline"
                          >
                            Abrir no WhatsApp
                            <ExternalLink
                              className="h-3 w-3"
                              aria-hidden="true"
                            />
                          </a>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Full Post-Care Follow-Up Queue & WhatsApp Scheduler (PPF, Vitrificação & Concluded) */}
      <div className="rounded-2xl border border-zinc-800 bg-[#101014] p-4 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800 pb-4">
          <div>
            <h3 className="font-display text-lg font-bold text-zinc-50 flex items-center gap-2">
              <Sparkles
                className="h-4 w-4 text-[#F5B800]"
                aria-hidden="true"
              />
              Fila de Pós-Venda &amp; Agendamento de Retornos
            </h3>
            <p className="mt-0.5 text-xs text-zinc-400">
              Controle completo de clientes por nível de atenção (Verde, Amarelo e
              Vermelho), com agendamento direto e lembretes de 15–20 dias, 3 meses
              e 6 meses via WhatsApp.
            </p>
          </div>
          <span className="font-mono text-xs text-zinc-400 tabular-nums">
            Exibindo {filteredPriorityClients.length} cliente(s)
          </span>
        </div>

        <div className="space-y-4">
          {filteredPriorityClients.map(({ appointment, health, plan }) => {
            const meta = HEALTH_META[health.status];
            const price3m = getThreeMonthMaintenancePrice(
              appointment.vehicleSize
            );
            const dispatch = whatsappDispatchByClient[appointment.id];
            const feedback =
              actionFeedback?.appointmentId === appointment.id
                ? actionFeedback
                : null;

            return (
              <article
                key={appointment.id}
                data-testid={`postcare-client-${appointment.protocol}`}
                className="rounded-xl border border-zinc-800 bg-[#09090B] p-4 sm:p-5 space-y-4"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                      <span className="font-mono font-semibold text-[#F5B800] tabular-nums">
                        {appointment.protocol}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono uppercase text-zinc-200 tabular-nums">
                        {appointment.plate}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        Atendimento:{" "}
                        {formatIsoDatePtBr(
                          appointment.deliveredDate || appointment.date
                        )}
                      </span>
                    </div>

                    <h4 className="mt-1 font-display text-base sm:text-lg font-bold text-zinc-100">
                      {appointment.clientName} — {appointment.vehicleModel}
                    </h4>
                    <p className="text-xs text-zinc-300">
                      {appointment.serviceName} · Porte:{" "}
                      {appointment.vehicleSize === "suv_picape"
                        ? "SUV / Picape"
                        : "Hatch / Sedan"}{" "}
                      · Manutenção 3m: {price3m.priceLabel}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${meta.badgeClass}`}
                    >
                      <span
                        className={`h-2 w-2 rounded-full ${meta.dotClass}`}
                        aria-hidden="true"
                      />
                      {meta.label}
                    </span>

                    <button
                      type="button"
                      onClick={() =>
                        jumpToDate(
                          appointment.deliveredDate || appointment.date
                        )
                      }
                      className="min-h-[36px] rounded-lg border border-zinc-700 bg-[#101014] px-3 py-1 text-xs font-medium text-zinc-200 hover:border-[#F5B800] hover:text-[#F5B800] transition-colors cursor-pointer"
                    >
                      Ver no calendário
                    </button>

                    {!plan && (
                      <button
                        type="button"
                        onClick={() =>
                          handleWhatsAppAction(appointment, "oferta_prevencao")
                        }
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#F5B800]/50 bg-[#1B180B] px-3 py-1 text-xs font-semibold text-[#FACC15] hover:bg-[#F5B800] hover:text-zinc-950 transition-colors cursor-pointer"
                      >
                        <MessageCircle
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                        Ofertar Prevenção
                      </button>
                    )}
                  </div>
                </div>

                <p className="text-xs text-zinc-400 flex items-center gap-1.5">
                  {health.status === "vermelho" ? (
                    <AlertTriangle
                      className="h-3.5 w-3.5 text-rose-400 shrink-0"
                      aria-hidden="true"
                    />
                  ) : (
                    <ShieldCheck
                      className="h-3.5 w-3.5 text-[#F5B800] shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  {health.reason}
                </p>

                {plan && (
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 pt-2 border-t border-zinc-800/80">
                    {plan.milestones.map((milestone) => {
                      const draft = getDraftForMilestone(
                        appointment.id,
                        milestone
                      );
                      return (
                        <div
                          key={milestone.kind}
                          data-testid={`milestone-${appointment.protocol}-${milestone.kind}`}
                          className="rounded-xl border border-zinc-800 bg-[#101014] p-3.5 flex flex-col justify-between gap-3"
                        >
                          <div className="space-y-1.5">
                            <div className="flex items-start justify-between gap-2">
                              <span className="text-xs font-semibold text-zinc-100 leading-snug">
                                {milestone.title}
                              </span>
                              <span
                                className={`shrink-0 rounded px-2 py-0.5 text-[10px] font-semibold border ${
                                  milestone.status === "Concluído"
                                    ? "border-emerald-500/40 bg-emerald-950/40 text-emerald-300"
                                    : milestone.status === "Agendado"
                                    ? "border-[#F5B800]/50 bg-[#1B180B] text-[#FACC15]"
                                    : milestone.status === "Lembrete Enviado"
                                    ? "border-sky-500/40 bg-sky-950/40 text-sky-300"
                                    : "border-zinc-700 bg-zinc-900 text-zinc-300"
                                }`}
                              >
                                {milestone.status}
                              </span>
                            </div>

                            <p className="font-mono text-[11px] text-zinc-400 tabular-nums">
                              {milestone.windowEndDate
                                ? `Janela: ${formatIsoDatePtBr(
                                    milestone.dueDate
                                  )} a ${formatIsoDatePtBr(
                                    milestone.windowEndDate
                                  )}`
                                : `Previsão: ${formatIsoDatePtBr(
                                    milestone.dueDate
                                  )}`}
                            </p>

                            <p className="font-mono text-xs font-bold text-[#F5B800] tabular-nums">
                              {milestone.priceLabel}
                              {milestone.mandatory ? " · Obrigatória" : ""}
                            </p>

                            {milestone.scheduledDate && (
                              <p className="text-[11px] text-emerald-300 flex items-center gap-1">
                                <Clock
                                  className="h-3 w-3 shrink-0"
                                  aria-hidden="true"
                                />
                                Agendado: {formatIsoDatePtBr(milestone.scheduledDate)}
                                {milestone.scheduledTimeSlot
                                  ? ` às ${milestone.scheduledTimeSlot}`
                                  : ""}
                              </p>
                            )}

                            {milestone.completedDate && (
                              <p className="text-[11px] text-emerald-400">
                                Concluída em{" "}
                                {formatIsoDatePtBr(milestone.completedDate)}
                              </p>
                            )}
                          </div>

                          <div className="space-y-2 border-t border-zinc-800/80 pt-2.5">
                            <div className="grid grid-cols-2 gap-1.5">
                              <input
                                type="date"
                                aria-label={`Data retorno ${milestone.kind} ${appointment.protocol}`}
                                value={draft.date}
                                onChange={(e) =>
                                  updateDraft(appointment.id, milestone.kind, {
                                    date: e.target.value,
                                  })
                                }
                                className="min-h-[34px] rounded-md border border-zinc-700 bg-[#09090B] px-2 py-1 font-mono text-[11px] text-zinc-100 focus:border-[#F5B800] focus:outline-none"
                              />
                              <select
                                aria-label={`Horário retorno ${milestone.kind} ${appointment.protocol}`}
                                value={draft.timeSlot}
                                onChange={(e) =>
                                  updateDraft(appointment.id, milestone.kind, {
                                    timeSlot: e.target.value,
                                  })
                                }
                                className="min-h-[34px] rounded-md border border-zinc-700 bg-[#09090B] px-2 py-1 font-mono text-[11px] text-zinc-100 focus:border-[#F5B800] focus:outline-none"
                              >
                                {TIME_SLOTS.map((slot) => (
                                  <option key={slot} value={slot}>
                                    {slot}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div className="grid grid-cols-2 gap-1.5">
                              <button
                                type="button"
                                disabled={
                                  busyKey ===
                                  `sched:${appointment.id}:${milestone.kind}`
                                }
                                onClick={() =>
                                  handleScheduleMilestone(
                                    appointment,
                                    milestone
                                  )
                                }
                                className="min-h-[34px] rounded-md bg-[#F5B800] px-2 py-1 text-[11px] font-semibold text-zinc-950 hover:bg-[#FACC15] transition-colors cursor-pointer"
                              >
                                Agendar Retorno
                              </button>
                              <button
                                type="button"
                                disabled={
                                  busyKey ===
                                  `done:${appointment.id}:${milestone.kind}`
                                }
                                onClick={() =>
                                  handleToggleMilestoneDone(
                                    appointment,
                                    milestone
                                  )
                                }
                                className="min-h-[34px] rounded-md border border-zinc-700 bg-[#09090B] px-2 py-1 text-[11px] font-medium text-zinc-200 hover:border-[#F5B800] hover:text-[#F5B800] transition-colors cursor-pointer"
                              >
                                {milestone.status === "Concluído"
                                  ? "Reabrir"
                                  : "Concluir"}
                              </button>
                            </div>

                            <div className="grid grid-cols-1 gap-1.5">
                              <button
                                type="button"
                                disabled={
                                  busyKey ===
                                  `wa:${appointment.id}:${milestone.kind}`
                                }
                                onClick={() =>
                                  handleWhatsAppAction(
                                    appointment,
                                    milestone.kind === "inspecao_15_20d" &&
                                      milestone.scheduledDate
                                      ? "agendamento_retorno"
                                      : milestone.kind,
                                    milestone
                                  )
                                }
                                className="inline-flex min-h-[34px] w-full items-center justify-center gap-1.5 rounded-md border border-emerald-500/45 bg-emerald-950/35 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-900/50 transition-colors cursor-pointer"
                              >
                                <MessageCircle
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                {milestone.kind === "inspecao_15_20d"
                                  ? "Lembrete / Agendar 15–20d (Grátis)"
                                  : milestone.kind === "manutencao_3m"
                                  ? `Lembrete 3m (${price3m.priceBrl === 450 ? "R$ 450" : "R$ 350"})`
                                  : "Lembrete 6 Meses"}
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {feedback && (
                  <p
                    role={feedback.type === "error" ? "alert" : "status"}
                    className={`rounded-lg border px-3 py-2 text-xs ${
                      feedback.type === "error"
                        ? "border-rose-500/40 bg-rose-950/30 text-rose-200"
                        : "border-emerald-500/40 bg-emerald-950/30 text-emerald-200"
                    }`}
                  >
                    {feedback.text}
                  </p>
                )}

                {dispatch?.whatsappUrl && (
                  <div
                    data-testid={`maintenance-wa-panel-${appointment.protocol}`}
                    className="rounded-xl border border-emerald-500/35 bg-emerald-950/20 p-3.5 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-emerald-300">
                        {dispatch.deliveryMode === "cloud_api"
                          ? "Enviado automaticamente pelo WhatsApp Cloud API"
                          : "Mensagem pronta — envie diretamente no WhatsApp do cliente"}
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        {dispatch.message && (
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyText(appointment.id, dispatch.message!)
                            }
                            className="inline-flex min-h-[32px] items-center gap-1 rounded-md border border-zinc-700 bg-[#09090B] px-2.5 py-1 text-[11px] font-medium text-zinc-200 hover:border-[#F5B800]"
                          >
                            <Copy className="h-3 w-3" aria-hidden="true" />
                            {copiedId === appointment.id
                              ? "Copiado!"
                              : "Copiar"}
                          </button>
                        )}
                        <a
                          href={dispatch.whatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[32px] items-center gap-1 rounded-md bg-emerald-500 px-3 py-1 text-[11px] font-bold text-zinc-950 hover:bg-emerald-400 transition-colors"
                        >
                          Abrir no WhatsApp
                          <ExternalLink
                            className="h-3 w-3"
                            aria-hidden="true"
                          />
                        </a>
                      </div>
                    </div>
                    {dispatch.message && (
                      <pre className="whitespace-pre-wrap rounded-lg bg-[#09090B] p-2.5 text-[11px] text-zinc-300 font-sans leading-relaxed border border-zinc-800/80">
                        {dispatch.message}
                      </pre>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

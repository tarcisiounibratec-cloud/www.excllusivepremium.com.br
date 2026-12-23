import {
  AppointmentRecord,
  ClientHealthStatus,
  MaintenanceMilestoneKind,
  MaintenanceMilestoneRecord,
  MaintenancePlanRecord,
  ServiceId,
  VehicleSize,
} from "../data/studioData";
import { addDaysToIsoDate, formatIsoDatePtBr } from "./booking";
import { toBrazilWhatsAppDigits } from "./whatsapp";

export const POST_CARE_SERVICE_IDS: ReadonlySet<ServiceId> = new Set([
  "vitrificacao",
  "ppf",
]);

export function isPostCareEligibleService(serviceId: ServiceId): boolean {
  return POST_CARE_SERVICE_IDS.has(serviceId);
}

export function getThreeMonthMaintenancePrice(vehicleSize: VehicleSize): {
  priceBrl: number;
  priceLabel: string;
} {
  if (vehicleSize === "suv_picape") {
    return { priceBrl: 450, priceLabel: "R$ 450 (SUV / Picape)" };
  }
  return { priceBrl: 350, priceLabel: "R$ 350 (Hatch / Sedan)" };
}

export function addMonthsToIsoDate(dateIso: string, monthsToAdd: number): string {
  const match = dateIso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return dateIso;
  const year = Number(match[1]);
  const monthIndex0 = Number(match[2]) - 1;
  const day = Number(match[3]);

  const targetMonthTotal = monthIndex0 + monthsToAdd;
  const targetYear = year + Math.floor(targetMonthTotal / 12);
  const targetMonth = ((targetMonthTotal % 12) + 12) % 12;
  const lastDayOfTargetMonth = new Date(
    Date.UTC(targetYear, targetMonth + 1, 0)
  ).getUTCDate();
  const clampedDay = Math.min(day, lastDayOfTargetMonth);

  const y = String(targetYear).padStart(4, "0");
  const m = String(targetMonth + 1).padStart(2, "0");
  const d = String(clampedDay).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function diffDaysBetweenIsoDates(
  fromIso: string,
  toIso: string
): number {
  const fromMatch = fromIso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const toMatch = toIso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!fromMatch || !toMatch) return 0;

  const fromUtc = Date.UTC(
    Number(fromMatch[1]),
    Number(fromMatch[2]) - 1,
    Number(fromMatch[3])
  );
  const toUtc = Date.UTC(
    Number(toMatch[1]),
    Number(toMatch[2]) - 1,
    Number(toMatch[3])
  );
  return Math.round((toUtc - fromUtc) / (24 * 60 * 60 * 1000));
}

export function buildDefaultMaintenancePlan(
  appointment: Pick<
    AppointmentRecord,
    | "serviceId"
    | "vehicleSize"
    | "date"
    | "status"
    | "deliveredDate"
    | "maintenancePlan"
  >,
  fallbackDeliveredDateIso?: string
): MaintenancePlanRecord | null {
  if (!isPostCareEligibleService(appointment.serviceId)) {
    return null;
  }

  const existing = appointment.maintenancePlan;
  const deliveredDate =
    existing?.deliveredDate ||
    appointment.deliveredDate ||
    fallbackDeliveredDateIso ||
    appointment.date;

  const inspectionMinDate = addDaysToIsoDate(deliveredDate, 15);
  const inspectionMaxDate = addDaysToIsoDate(deliveredDate, 20);

  const existingInspection = existing?.milestones.find(
    (m) => m.kind === "inspecao_15_20d"
  );
  const inspectionAnchor =
    existing?.inspectionDate ||
    existingInspection?.completedDate ||
    existingInspection?.scheduledDate ||
    inspectionMinDate;

  const threeMonthPrice = getThreeMonthMaintenancePrice(
    appointment.vehicleSize
  );

  const existing3m = existing?.milestones.find(
    (m) => m.kind === "manutencao_3m"
  );
  const existing6m = existing?.milestones.find(
    (m) => m.kind === "manutencao_6m"
  );

  const milestones: MaintenanceMilestoneRecord[] = [
    {
      kind: "inspecao_15_20d",
      title: "Inspeção Obrigatória Pós-Entrega (15 a 20 dias)",
      dueDate: inspectionMinDate,
      windowEndDate: inspectionMaxDate,
      scheduledDate: existingInspection?.scheduledDate,
      scheduledTimeSlot: existingInspection?.scheduledTimeSlot,
      priceBrl: 0,
      priceLabel: "Gratuita (sem custo)",
      mandatory: true,
      status: existingInspection?.status ?? "Pendente",
      lastReminderSentAt: existingInspection?.lastReminderSentAt,
      completedDate: existingInspection?.completedDate,
      notes: existingInspection?.notes,
    },
    {
      kind: "manutencao_3m",
      title: "Manutenção Preventiva · 3 Meses após Inspeção",
      dueDate: addMonthsToIsoDate(inspectionAnchor, 3),
      scheduledDate: existing3m?.scheduledDate,
      scheduledTimeSlot: existing3m?.scheduledTimeSlot,
      priceBrl: threeMonthPrice.priceBrl,
      priceLabel: threeMonthPrice.priceLabel,
      mandatory: false,
      status: existing3m?.status ?? "Pendente",
      lastReminderSentAt: existing3m?.lastReminderSentAt,
      completedDate: existing3m?.completedDate,
      notes: existing3m?.notes,
    },
    {
      kind: "manutencao_6m",
      title: "Revisão & Manutenção · 6 Meses após Inspeção",
      dueDate: addMonthsToIsoDate(inspectionAnchor, 6),
      scheduledDate: existing6m?.scheduledDate,
      scheduledTimeSlot: existing6m?.scheduledTimeSlot,
      priceBrl: threeMonthPrice.priceBrl,
      priceLabel: threeMonthPrice.priceLabel,
      mandatory: false,
      status: existing6m?.status ?? "Pendente",
      lastReminderSentAt: existing6m?.lastReminderSentAt,
      completedDate: existing6m?.completedDate,
      notes: existing6m?.notes,
    },
  ];

  return {
    deliveredDate,
    inspectionDate: existing?.inspectionDate ?? inspectionAnchor,
    milestones,
  };
}

export function syncMaintenancePlanWithInspection(
  plan: MaintenancePlanRecord,
  vehicleSize: VehicleSize,
  inspectionDateIso: string
): MaintenancePlanRecord {
  const threeMonthPrice = getThreeMonthMaintenancePrice(vehicleSize);
  const due3m = addMonthsToIsoDate(inspectionDateIso, 3);
  const due6m = addMonthsToIsoDate(inspectionDateIso, 6);

  return {
    ...plan,
    inspectionDate: inspectionDateIso,
    milestones: plan.milestones.map((milestone) => {
      if (milestone.kind === "manutencao_3m") {
        return {
          ...milestone,
          dueDate: due3m,
          priceBrl: threeMonthPrice.priceBrl,
          priceLabel: threeMonthPrice.priceLabel,
        };
      }
      if (milestone.kind === "manutencao_6m") {
        return {
          ...milestone,
          dueDate: due6m,
          priceBrl: threeMonthPrice.priceBrl,
          priceLabel: threeMonthPrice.priceLabel,
        };
      }
      return milestone;
    }),
  };
}

export interface ClientHealthClassification {
  status: ClientHealthStatus;
  label: string;
  reason: string;
  daysSinceLastService: number;
}

export function classifyClientHealthStatus(
  appointment: AppointmentRecord,
  referenceDateIso: string
): ClientHealthClassification {
  if (appointment.status === "Cancelado") {
    return {
      status: "amarelo",
      label: "Reativar / Ofertar",
      reason: "Atendimento cancelado — oportunidade para reagendar serviço.",
      daysSinceLastService: diffDaysBetweenIsoDates(
        appointment.date,
        referenceDateIso
      ),
    };
  }

  if (
    appointment.status === "Agendado" ||
    appointment.status === "Em Execução"
  ) {
    return {
      status: "verde",
      label: "Recém atendido / Ativo",
      reason:
        appointment.status === "Em Execução"
          ? "Veículo atualmente em atendimento no estúdio."
          : "Cliente com horário confirmado no estúdio.",
      daysSinceLastService: Math.max(
        0,
        diffDaysBetweenIsoDates(appointment.date, referenceDateIso)
      ),
    };
  }

  const plan =
    appointment.maintenancePlan ??
    buildDefaultMaintenancePlan(appointment, appointment.deliveredDate);

  const completedMilestoneDates = (plan?.milestones ?? [])
    .map((m) => m.completedDate)
    .filter((d): d is string => Boolean(d))
    .sort();

  const lastCareDate =
    completedMilestoneDates[completedMilestoneDates.length - 1] ||
    plan?.deliveredDate ||
    appointment.deliveredDate ||
    appointment.date;

  const daysSince = diffDaysBetweenIsoDates(lastCareDate, referenceDateIso);

  if (plan) {
    for (const m of plan.milestones) {
      if (m.status === "Concluído") continue;
      const targetDate = m.scheduledDate || m.windowEndDate || m.dueDate;
      const overdueDays = diffDaysBetweenIsoDates(targetDate, referenceDateIso);
      if (overdueDays > 10) {
        return {
          status: "vermelho",
          label: "Alerta · Retorno em atraso",
          reason: `${m.title} prevista para ${formatIsoDatePtBr(targetDate)} sem retorno registrado.`,
          daysSinceLastService: Math.max(0, daysSince),
        };
      }
    }
  }

  if (daysSince >= 150) {
    return {
      status: "vermelho",
      label: "Alerta · Há bastante tempo",
      reason: `Último atendimento há ${daysSince} dias — risco de perda de proteção.`,
      daysSinceLastService: daysSince,
    };
  }

  if (daysSince < 14) {
    return {
      status: "verde",
      label: "Recém atendido",
      reason:
        daysSince <= 0
          ? "Entrega recente realizada hoje."
          : `Atendido recentemente há ${daysSince} dia${daysSince === 1 ? "" : "s"}.`,
      daysSinceLastService: Math.max(0, daysSince),
    };
  }

  if (plan) {
    for (const m of plan.milestones) {
      if (m.status === "Concluído") continue;
      const daysUntilDue = diffDaysBetweenIsoDates(referenceDateIso, m.dueDate);
      if (daysUntilDue <= 15) {
        return {
          status: "amarelo",
          label: "Ofertar prevenção & manutenção",
          reason:
            m.kind === "inspecao_15_20d"
              ? `Janela da inspeção gratuita (${formatIsoDatePtBr(m.dueDate)} a ${formatIsoDatePtBr(m.windowEndDate || m.dueDate)})`
              : `${m.title} (${formatIsoDatePtBr(m.dueDate)})`,
          daysSinceLastService: Math.max(0, daysSince),
        };
      }
    }
  }

  if (daysSince >= 14) {
    return {
      status: "amarelo",
      label: "Ofertar prevenção & manutenção",
      reason: `Atendido há ${daysSince} dias — momento ideal para ofertar manutenção preventiva ou proteção.`,
      daysSinceLastService: daysSince,
    };
  }

  return {
    status: "verde",
    label: "Recém atendido",
    reason:
      daysSince <= 0
        ? "Entrega recente realizada hoje."
        : `Atendido recentemente há ${daysSince} dia${daysSince === 1 ? "" : "s"}.`,
    daysSinceLastService: Math.max(0, daysSince),
  };
}

export interface CalendarDayEvent {
  eventId: string;
  appointment: AppointmentRecord;
  eventType: "servico" | MaintenanceMilestoneKind;
  title: string;
  timeSlot?: string;
  priceLabel?: string;
  mandatory?: boolean;
  milestoneStatus?: MaintenanceMilestoneRecord["status"];
  healthStatus: ClientHealthStatus;
  healthLabel: string;
  healthReason: string;
}

export interface CalendarDaySummary {
  dateIso: string;
  events: CalendarDayEvent[];
  uniqueClientCount: number;
  dominantHealth: ClientHealthStatus;
  countsByHealth: Record<ClientHealthStatus, number>;
}

const HEALTH_PRIORITY: Record<ClientHealthStatus, number> = {
  vermelho: 3,
  amarelo: 2,
  verde: 1,
};

export function buildCalendarEventsMap(
  appointments: AppointmentRecord[],
  referenceDateIso: string
): Record<string, CalendarDaySummary> {
  const map: Record<string, CalendarDaySummary> = {};

  function pushEvent(dateIso: string, event: CalendarDayEvent) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateIso)) return;
    if (!map[dateIso]) {
      map[dateIso] = {
        dateIso,
        events: [],
        uniqueClientCount: 0,
        dominantHealth: event.healthStatus,
        countsByHealth: { verde: 0, amarelo: 0, vermelho: 0 },
      };
    }
    const bucket = map[dateIso];
    bucket.events.push(event);
    bucket.countsByHealth[event.healthStatus] += 1;
    if (
      HEALTH_PRIORITY[event.healthStatus] >
      HEALTH_PRIORITY[bucket.dominantHealth]
    ) {
      bucket.dominantHealth = event.healthStatus;
    }
  }

  for (const appointment of appointments) {
    if (appointment.status === "Cancelado") continue;
    const health = classifyClientHealthStatus(appointment, referenceDateIso);

    pushEvent(appointment.date, {
      eventId: `${appointment.id}-servico`,
      appointment,
      eventType: "servico",
      title: `${appointment.serviceName} (${appointment.status})`,
      timeSlot: appointment.timeSlot,
      priceLabel: appointment.estimatedPriceLabel,
      healthStatus: health.status,
      healthLabel: health.label,
      healthReason: health.reason,
    });

    if (
      appointment.status === "Concluído" &&
      isPostCareEligibleService(appointment.serviceId)
    ) {
      const plan =
        appointment.maintenancePlan ??
        buildDefaultMaintenancePlan(appointment, appointment.deliveredDate);
      if (plan) {
        for (const milestone of plan.milestones) {
          const displayDate = milestone.scheduledDate || milestone.dueDate;
          const milestoneHealth: ClientHealthStatus =
            milestone.status === "Concluído"
              ? "verde"
              : diffDaysBetweenIsoDates(
                  milestone.windowEndDate || milestone.dueDate,
                  referenceDateIso
                ) > 10
              ? "vermelho"
              : health.status === "vermelho"
              ? "vermelho"
              : "amarelo";

          pushEvent(displayDate, {
            eventId: `${appointment.id}-${milestone.kind}`,
            appointment,
            eventType: milestone.kind,
            title: milestone.title,
            timeSlot: milestone.scheduledTimeSlot,
            priceLabel: milestone.priceLabel,
            mandatory: milestone.mandatory,
            milestoneStatus: milestone.status,
            healthStatus: milestoneHealth,
            healthLabel: health.label,
            healthReason: health.reason,
          });
        }
      }
    }
  }

  for (const bucket of Object.values(map)) {
    bucket.uniqueClientCount = new Set(
      bucket.events.map((ev) => ev.appointment.id)
    ).size;
    bucket.events.sort(
      (a, b) =>
        HEALTH_PRIORITY[b.healthStatus] - HEALTH_PRIORITY[a.healthStatus]
    );
  }

  return map;
}

export type MaintenanceWhatsAppType =
  | MaintenanceMilestoneKind
  | "agendamento_retorno"
  | "oferta_prevencao";

export function buildMaintenanceWhatsAppMessage(
  appointment: AppointmentRecord,
  reminderType: MaintenanceWhatsAppType,
  originUrl: string,
  options?: {
    scheduledDate?: string;
    scheduledTimeSlot?: string;
  }
): string {
  const cleanOrigin = originUrl.replace(/\/+$/, "");
  const plan =
    appointment.maintenancePlan ??
    buildDefaultMaintenancePlan(appointment, appointment.deliveredDate);
  const inspection = plan?.milestones.find((m) => m.kind === "inspecao_15_20d");
  const maint3m = plan?.milestones.find((m) => m.kind === "manutencao_3m");
  const maint6m = plan?.milestones.find((m) => m.kind === "manutencao_6m");

  const price3m = getThreeMonthMaintenancePrice(appointment.vehicleSize);
  const headerLines = [
    `Olá, ${appointment.clientName}! Aqui é a Excllusive Embelezamento Automotivo.`,
    ``,
    `Atualização exclusiva do seu veículo ${appointment.vehicleModel} (Placa ${appointment.plate}) — Protocolo ${appointment.protocol}:`,
    `Serviço realizado: ${appointment.serviceName}`,
  ];

  const bodyLines: string[] = [];

  if (reminderType === "inspecao_15_20d") {
    const startBr = inspection
      ? formatIsoDatePtBr(inspection.dueDate)
      : "em 15 dias";
    const endBr = inspection?.windowEndDate
      ? formatIsoDatePtBr(inspection.windowEndDate)
      : "20 dias";
    bodyLines.push(
      `Lembrete obrigatório da sua Inspeção de Garantia (15 a 20 dias após a entrega): janela entre ${startBr} e ${endBr}.`,
      `Valor desta primeira inspeção: Gratuita (sem custo para você).`,
      `Vamos confirmar o melhor dia e horário para o retorno do seu carro no estúdio?`
    );
  } else if (reminderType === "manutencao_3m") {
    const dueBr = maint3m ? formatIsoDatePtBr(maint3m.dueDate) : "em 3 meses";
    bodyLines.push(
      `Lembrete da Manutenção Preventiva de 3 Meses após a inspeção (prevista para ${dueBr}).`,
      `Valor exclusivo da manutenção de 3 meses: ${price3m.priceLabel}.`,
      `Esse cuidado mantém a hidrofobia, brilho e durabilidade da proteção contra sol e maresia.`
    );
  } else if (reminderType === "manutencao_6m") {
    const dueBr = maint6m ? formatIsoDatePtBr(maint6m.dueDate) : "em 6 meses";
    bodyLines.push(
      `Lembrete da Manutenção & Revisão de 6 Meses após a inspeção (prevista para ${dueBr}).`,
      `Recomendamos agendar o retorno do veículo para descontaminação técnica e reforço da camada protetora.`
    );
  } else if (reminderType === "agendamento_retorno") {
    const dateBr = options?.scheduledDate
      ? formatIsoDatePtBr(options.scheduledDate)
      : inspection
      ? formatIsoDatePtBr(inspection.dueDate)
      : "data a confirmar";
    const slotLabel = options?.scheduledTimeSlot
      ? ` às ${options.scheduledTimeSlot}`
      : "";
    bodyLines.push(
      `Agendamento de Retorno Pós-Serviço reservado para ${dateBr}${slotLabel}.`,
      `Primeira inspeção (15 a 20 dias): Gratuita · Manutenção 3 meses: ${price3m.priceLabel}.`,
      `Responda esta mensagem para confirmar sua presença no estúdio.`
    );
  } else {
    bodyLines.push(
      `Identificamos que já faz um tempo desde o último cuidado do seu ${appointment.vehicleModel}.`,
      `Temos condições especiais de prevenção e manutenção para manter o brilho e a proteção da pintura sempre em dia.`
    );
  }

  const footerLines = [
    ...(cleanOrigin ? [``, `Nosso site: ${cleanOrigin}`] : []),
    ``,
    `Excllusive · Seu carro novo de novo.`,
  ];

  return [...headerLines, ``, ...bodyLines, ...footerLines].join("\n");
}

export function buildMaintenanceWhatsAppUrl(
  appointment: AppointmentRecord,
  reminderType: MaintenanceWhatsAppType,
  originUrl: string,
  options?: {
    scheduledDate?: string;
    scheduledTimeSlot?: string;
  }
): string | null {
  const waDigits = toBrazilWhatsAppDigits(appointment.phone);
  if (!waDigits) return null;
  const text = buildMaintenanceWhatsAppMessage(
    appointment,
    reminderType,
    originUrl,
    options
  );
  return `https://wa.me/${waDigits}?text=${encodeURIComponent(text)}`;
}

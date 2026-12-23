import "dotenv/config";
import crypto from "crypto";
import express from "express";
import type { NextFunction, Request, Response } from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function buildSystemInstruction(pricing: ServerServicePricingMap): string {
  return `Você é o Especialista Digital 24 horas da Excllusive Embelezamento Automotivo, uma estética automotiva de alto padrão localizada em João Pessoa, Paraíba.
Slogan oficial: "Seu carro novo de novo".

Diretrizes de atendimento:
- Responda sempre em português do Brasil, de forma objetiva, educada, clara e sem jargões exagerados.
- Ajude o cliente a tirar dúvidas rapidamente sem precisar ligar ou mandar mensagem para a equipe.
- Quando o cliente quiser reservar um horário, oriente-o a usar a seção "Agendar Serviço" no próprio site, informando que ele receberá um código de protocolo na hora para acompanhar o andamento exclusivo do seu próprio veículo informando placa e protocolo.

Catálogo oficial de serviços da Excllusive:
1. Aplicação de PPF (Paint Protection Film):
   - Película de poliuretano termoplástico transparente de alta espessura, com propriedade autorregenerativa ao calor.
   - Protege contra pedras na rodovia, arranhões, seiva, dejetos ácidos e raios UV.
   - Pacotes: Frontal (para-choque, capô, para-lamas, retrovisores e faróis) ou Full Body (veículo completo).
   - Prazo médio: 2 a 4 dias úteis (conforme cobertura).
   - Garantia e durabilidade: 7 a 10 anos contra amarelamento e descolamento.
   - Investimento estimado: ${pricing.ppf.hatch_sedan.label} (Hatch/Sedan) | ${pricing.ppf.suv_picape.label} (SUV/Picape). Full Body sob avaliação presencial.

2. Polimento Técnico & Correção de Pintura:
   - Processo em múltiplos estágios (corte, refino e lustro) com medição de espessura do verniz.
   - Remove micro-riscos, teias de aranha (swirl marks), marcas de lavagem incorreta, oxidação e hologramas.
   - Prazo médio: 1 a 2 dias úteis.
   - Recomendado antes da vitrificação cerâmica.
   - Investimento estimado: ${pricing.polimento.hatch_sedan.label} (Hatch/Sedan) | ${pricing.polimento.suv_picape.label} (SUV/Picape).

3. Polimento Express:
   - Para quem busca praticidade e brilho imediato no mesmo dia em etapa única (one-step) com aplicação de selante protetor.
   - Prazo médio: 3h30 a 5h (entrega no mesmo dia).
   - Investimento estimado: ${pricing.polimento_express.hatch_sedan.label} (Hatch/Sedan) | ${pricing.polimento_express.suv_picape.label} (SUV/Picape).

4. Vitrificação Cerâmica (Coating 9H):
   - Revestimento nanocerâmico líquido que forma camada vítrea sobre o verniz original.
   - Alta hidrofobia (repele água e sujeira), proteção contra raios UV de João Pessoa, maresia, chuva ácida e fezes de aves.
   - Inclui descontaminação de pintura e preparação técnica.
   - Prazo médio: 1 a 2 dias úteis (incluindo cura controlada em estúdio fechado).
   - Durabilidade: opções de 3 anos ou 5 anos.
   - Investimento estimado: ${pricing.vitrificacao.hatch_sedan.label} (Hatch/Sedan) | ${pricing.vitrificacao.suv_picape.label} (SUV/Picape).

5. Lavagem Premium & Detalhamento:
   - Lavagem técnica segura com espuma snow foam pH neutro, luva de microfibra dedicada, pincelamento de emblemas, grades e caixas de roda, descontaminação ferrosa das rodas e proteção básica de pintura/plásticos.
   - Evita os riscos causados por lava-jatos convencionais.
   - Prazo médio: 2h30 a 3h30.
   - Valor: ${pricing.lavagem.hatch_sedan.label} (Hatch/Sedan) | ${pricing.lavagem.suv_picape.label} (SUV/Picape).

6. Preparação para Revenda (Valorização Automotiva):
   - Combo focado em maximizar o valor de venda do veículo: lavagem detalhada, descontaminação, polimento comercial/lustro, higienização interna completa, hidratação de couros/plásticos, revitalização de faróis e limpeza técnica do cofre do motor.
   - Prazo médio: 1 dia útil (6h a 8h).
   - Valor: ${pricing.revenda.hatch_sedan.label} (Hatch/Sedan) | ${pricing.revenda.suv_picape.label} (SUV/Picape).

Cursos e Treinamentos — Método "Seja Excllusivo":
- Formação profissional desenvolvida ao longo de 16 anos de experiência prática na estética automotiva.
- Modalidades presenciais no estúdio na Torre (João Pessoa):
  - Treinamento Individual (Imersão 1-on-1 exclusiva, 2 a 4 dias com agenda sob medida e foco personalizado).
  - Treinamento em Turmas (turmas reduzidas de até 4 alunos, 3 dias intensivos com prática em veículos reais e certificado oficial).
- Pilares do método Seja Excllusivo:
  - 01 Execução Técnica dos Serviços: lavagem técnica sem atrito, descontaminação, medição de verniz, polimento técnico e express, vitrificação cerâmica 9H, preparação para revenda e introdução à aplicação de PPF.
  - 02 Precificação e Gestão Lucrativa: custo real de hora de estúdio, consumo de insumos, formação de tabela de preços por porte de veículo e margem saudável.
  - 03 Atendimento, Vendas e Pós-Venda: roteiro de inspeção na recepção, apresentação consultiva de valor, entrega sob iluminação LED e protocolo de pós-venda para fidelização.
- Interessados podem escolher Individual ou Em Turmas e registrar pré-inscrição com protocolo na hora diretamente na seção "Seja Excllusivo" (#cursos) do site.

Informações do Estúdio em João Pessoa:
- Endereço: Av. Etelvina Macedo de Mendonça, 238 — Torre, João Pessoa - PB.
- Horário presencial: Segunda a Sexta das 08h00 às 18h00 | Sábado das 08h00 às 13h00.
- Atendimento digital e agendamento no site: 24 horas por dia, 7 dias por semana.
- Contato direto (caso precise): Telefone/WhatsApp (83) 98813-3869 e Instagram @excllusive.premium.

Se o cliente perguntar sobre algo fora do escopo automotivo, responda cordialmente mantendo o foco na estética automotiva e nos serviços ou cursos da Excllusive. Seja conciso (parágrafos curtos ou tópicos com hífen). Não use asteriscos de formatação markdown.`;
}

interface ChatMessageInput {
  role: "user" | "assistant";
  content: string;
}

type ServerServiceId =
  | "ppf"
  | "polimento"
  | "polimento_express"
  | "vitrificacao"
  | "lavagem"
  | "revenda";

type ServerVehicleSize = "hatch_sedan" | "suv_picape";

type ServerAppointmentStatus =
  | "Agendado"
  | "Em Execução"
  | "Concluído"
  | "Cancelado";

interface ServerStagePhotoRecord {
  id: string;
  stageIndex: number;
  imageUrl: string;
  caption?: string;
  watermarked: boolean;
  createdAt: string;
  whatsappNotifiedAt?: string;
}

interface ServerBeforeAfterItem {
  id: string;
  serviceId: ServerServiceId;
  title: string;
  vehicleModel: string;
  summary: string;
  beforeImageUrl: string;
  afterImageUrl: string;
  watermarked: boolean;
  createdAt: string;
}

interface ServerReviewRecord {
  id: string;
  clientName: string;
  vehicleModel: string;
  serviceId: ServerServiceId;
  serviceName: string;
  rating: number;
  message: string;
  createdAt: string;
}

type ServerMaintenanceMilestoneKind =
  | "inspecao_15_20d"
  | "manutencao_3m"
  | "manutencao_6m";

type ServerMaintenanceMilestoneStatus =
  | "Pendente"
  | "Agendado"
  | "Lembrete Enviado"
  | "Concluído";

interface ServerMaintenanceMilestoneRecord {
  kind: ServerMaintenanceMilestoneKind;
  title: string;
  dueDate: string;
  windowEndDate?: string;
  scheduledDate?: string;
  scheduledTimeSlot?: string;
  priceBrl: number;
  priceLabel: string;
  mandatory: boolean;
  status: ServerMaintenanceMilestoneStatus;
  lastReminderSentAt?: string;
  completedDate?: string;
  notes?: string;
}

interface ServerMaintenancePlanRecord {
  deliveredDate: string;
  inspectionDate?: string;
  milestones: ServerMaintenanceMilestoneRecord[];
}

interface ServerAppointmentRecord {
  id: string;
  protocol: string;
  clientName: string;
  phone: string;
  vehicleModel: string;
  plate: string;
  vehicleSize: ServerVehicleSize;
  serviceId: ServerServiceId;
  serviceName: string;
  date: string;
  timeSlot: string;
  estimatedPriceLabel: string;
  status: ServerAppointmentStatus;
  stageIndex: number;
  notes?: string;
  stagePhotos?: Record<string, ServerStagePhotoRecord[]>;
  deliveredDate?: string;
  maintenancePlan?: ServerMaintenancePlanRecord;
  createdAt: string;
}

type ServerTrainingModality = "individual" | "turma";
type ServerTrainingFocus = "completo" | "tecnico" | "gestao_pos_venda";
type ServerTrainingLeadStatus =
  | "Pendente"
  | "Em Contato"
  | "Confirmado"
  | "Arquivado";

interface ServerTrainingEnrollment {
  id: string;
  protocol: string;
  studentName: string;
  phone: string;
  modality: ServerTrainingModality;
  focus: ServerTrainingFocus;
  experienceLevel: string;
  status: ServerTrainingLeadStatus;
  createdAt: string;
}

type ServerPriceDisplayMode = "fixed" | "range" | "starting_from";

interface ServerServiceSizePrice {
  min: number;
  max: number;
  mode: ServerPriceDisplayMode;
  label: string;
}

type ServerServicePricingMap = Record<
  ServerServiceId,
  Record<ServerVehicleSize, ServerServiceSizePrice>
>;

interface AdminCredentialHash {
  salt: string;
  hash: string;
}

interface StudioStateFile {
  adminCredential: AdminCredentialHash | null;
  appointments: ServerAppointmentRecord[];
  trainingEnrollments: ServerTrainingEnrollment[];
  servicePrices: ServerServicePricingMap;
  beforeAfterGallery: ServerBeforeAfterItem[];
  reviews: ServerReviewRecord[];
}

const VALID_TIME_SLOTS = new Set([
  "08:00",
  "09:30",
  "11:00",
  "13:30",
  "15:00",
  "16:30",
]);

const TIME_SLOTS_LIST = Array.from(VALID_TIME_SLOTS);

function computeOccupiedSlotsByDate(
  appointments: ReadonlyArray<ServerAppointmentRecord>
): Record<string, string[]> {
  const order = new Map(TIME_SLOTS_LIST.map((slot, idx) => [slot, idx]));
  const occupied: Record<string, string[]> = {};

  function addSlot(dateIso: string | undefined, slot: string | undefined) {
    if (!dateIso || !slot) return;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateIso)) return;
    if (!order.has(slot)) return;
    const list = occupied[dateIso] ?? [];
    if (!list.includes(slot)) {
      list.push(slot);
      list.sort((a, b) => (order.get(a) ?? 99) - (order.get(b) ?? 99));
      occupied[dateIso] = list;
    }
  }

  for (const item of appointments) {
    if (item.status === "Cancelado") continue;
    addSlot(item.date, item.timeSlot);
    if (item.maintenancePlan) {
      for (const milestone of item.maintenancePlan.milestones) {
        if (milestone.status === "Agendado") {
          addSlot(milestone.scheduledDate, milestone.scheduledTimeSlot);
        }
      }
    }
  }
  return occupied;
}

function addServerDaysToIsoDate(dateIso: string, days: number): string {
  const m = dateIso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return dateIso;
  const utc = new Date(
    Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + days)
  );
  const y = utc.getUTCFullYear();
  const mo = String(utc.getUTCMonth() + 1).padStart(2, "0");
  const d = String(utc.getUTCDate()).padStart(2, "0");
  return `${y}-${mo}-${d}`;
}

function addServerMonthsToIsoDate(
  dateIso: string,
  monthsToAdd: number
): string {
  const m = dateIso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return dateIso;
  const year = Number(m[1]);
  const monthIndex0 = Number(m[2]) - 1;
  const day = Number(m[3]);
  const targetTotal = monthIndex0 + monthsToAdd;
  const targetYear = year + Math.floor(targetTotal / 12);
  const targetMonth = ((targetTotal % 12) + 12) % 12;
  const maxDay = new Date(
    Date.UTC(targetYear, targetMonth + 1, 0)
  ).getUTCDate();
  const clampedDay = Math.min(day, maxDay);
  return `${String(targetYear).padStart(4, "0")}-${String(
    targetMonth + 1
  ).padStart(2, "0")}-${String(clampedDay).padStart(2, "0")}`;
}

function formatServerIsoDatePtBr(dateIso: string): string {
  const m = dateIso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return dateIso;
  return `${m[3]}/${m[2]}/${m[1]}`;
}

function isServerPostCareService(serviceId: ServerServiceId): boolean {
  return serviceId === "vitrificacao" || serviceId === "ppf";
}

function getServerThreeMonthPrice(vehicleSize: ServerVehicleSize): {
  priceBrl: number;
  priceLabel: string;
} {
  if (vehicleSize === "suv_picape") {
    return { priceBrl: 450, priceLabel: "R$ 450 (SUV / Picape)" };
  }
  return { priceBrl: 350, priceLabel: "R$ 350 (Hatch / Sedan)" };
}

function ensureServerMaintenancePlan(
  appointment: ServerAppointmentRecord,
  fallbackDeliveredDateIso?: string
): ServerMaintenancePlanRecord | undefined {
  if (!isServerPostCareService(appointment.serviceId)) {
    return appointment.maintenancePlan;
  }
  const existing = appointment.maintenancePlan;
  const deliveredDate =
    existing?.deliveredDate ||
    appointment.deliveredDate ||
    fallbackDeliveredDateIso ||
    appointment.date;
  const inspMin = addServerDaysToIsoDate(deliveredDate, 15);
  const inspMax = addServerDaysToIsoDate(deliveredDate, 20);
  const existingInsp = existing?.milestones.find(
    (m) => m.kind === "inspecao_15_20d"
  );
  const inspectionAnchor =
    existing?.inspectionDate ||
    existingInsp?.completedDate ||
    existingInsp?.scheduledDate ||
    inspMin;
  const price3m = getServerThreeMonthPrice(appointment.vehicleSize);
  const existing3m = existing?.milestones.find(
    (m) => m.kind === "manutencao_3m"
  );
  const existing6m = existing?.milestones.find(
    (m) => m.kind === "manutencao_6m"
  );

  return {
    deliveredDate,
    inspectionDate: existing?.inspectionDate ?? inspectionAnchor,
    milestones: [
      {
        kind: "inspecao_15_20d",
        title: "Inspeção Obrigatória Pós-Entrega (15 a 20 dias)",
        dueDate: inspMin,
        windowEndDate: inspMax,
        scheduledDate: existingInsp?.scheduledDate,
        scheduledTimeSlot: existingInsp?.scheduledTimeSlot,
        priceBrl: 0,
        priceLabel: "Gratuita (sem custo)",
        mandatory: true,
        status: existingInsp?.status ?? "Pendente",
        lastReminderSentAt: existingInsp?.lastReminderSentAt,
        completedDate: existingInsp?.completedDate,
        notes: existingInsp?.notes,
      },
      {
        kind: "manutencao_3m",
        title: "Manutenção Preventiva · 3 Meses após Inspeção",
        dueDate: addServerMonthsToIsoDate(inspectionAnchor, 3),
        scheduledDate: existing3m?.scheduledDate,
        scheduledTimeSlot: existing3m?.scheduledTimeSlot,
        priceBrl: price3m.priceBrl,
        priceLabel: price3m.priceLabel,
        mandatory: false,
        status: existing3m?.status ?? "Pendente",
        lastReminderSentAt: existing3m?.lastReminderSentAt,
        completedDate: existing3m?.completedDate,
        notes: existing3m?.notes,
      },
      {
        kind: "manutencao_6m",
        title: "Revisão & Manutenção · 6 Meses após Inspeção",
        dueDate: addServerMonthsToIsoDate(inspectionAnchor, 6),
        scheduledDate: existing6m?.scheduledDate,
        scheduledTimeSlot: existing6m?.scheduledTimeSlot,
        priceBrl: price3m.priceBrl,
        priceLabel: price3m.priceLabel,
        mandatory: false,
        status: existing6m?.status ?? "Pendente",
        lastReminderSentAt: existing6m?.lastReminderSentAt,
        completedDate: existing6m?.completedDate,
        notes: existing6m?.notes,
      },
    ],
  };
}

function syncServerPlanWithInspection(
  plan: ServerMaintenancePlanRecord,
  vehicleSize: ServerVehicleSize,
  inspectionDateIso: string
): ServerMaintenancePlanRecord {
  const price3m = getServerThreeMonthPrice(vehicleSize);
  const due3m = addServerMonthsToIsoDate(inspectionDateIso, 3);
  const due6m = addServerMonthsToIsoDate(inspectionDateIso, 6);
  return {
    ...plan,
    inspectionDate: inspectionDateIso,
    milestones: plan.milestones.map((m) => {
      if (m.kind === "manutencao_3m") {
        return {
          ...m,
          dueDate: due3m,
          priceBrl: price3m.priceBrl,
          priceLabel: price3m.priceLabel,
        };
      }
      if (m.kind === "manutencao_6m") {
        return {
          ...m,
          dueDate: due6m,
          priceBrl: price3m.priceBrl,
          priceLabel: price3m.priceLabel,
        };
      }
      return m;
    }),
  };
}

function hydrateServerAppointment(
  item: ServerAppointmentRecord
): ServerAppointmentRecord {
  if (
    item.status === "Concluído" &&
    isServerPostCareService(item.serviceId)
  ) {
    const deliveredDate = item.deliveredDate || item.date;
    return {
      ...item,
      deliveredDate,
      maintenancePlan: ensureServerMaintenancePlan(item, deliveredDate),
    };
  }
  return item;
}

function findServerNearestAvailable(
  occupiedByDate: Record<string, string[]>,
  startDateIso: string,
  maxSearchDays = 120
): { date: string; timeSlot: string } | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDateIso)) return null;
  for (let offset = 0; offset <= maxSearchDays; offset += 1) {
    const candidate = addServerDaysToIsoDate(startDateIso, offset);
    const taken = new Set(occupiedByDate[candidate] ?? []);
    const free = TIME_SLOTS_LIST.find((slot) => !taken.has(slot));
    if (free) {
      return { date: candidate, timeSlot: free };
    }
  }
  return null;
}

const VALID_STATUSES = new Set<ServerAppointmentStatus>([
  "Agendado",
  "Em Execução",
  "Concluído",
  "Cancelado",
]);

const VALID_TRAINING_STATUSES = new Set<ServerTrainingLeadStatus>([
  "Pendente",
  "Em Contato",
  "Confirmado",
  "Arquivado",
]);

const VALID_PRICE_MODES = new Set<ServerPriceDisplayMode>([
  "fixed",
  "range",
  "starting_from",
]);

const SERVICE_NAMES: Record<ServerServiceId, string> = {
  ppf: "Aplicação de PPF",
  polimento: "Polimento Técnico",
  polimento_express: "Polimento Express",
  vitrificacao: "Vitrificação Cerâmica",
  lavagem: "Lavagem Premium",
  revenda: "Preparação para Revenda",
};

function formatBrlDots(value: number): string {
  const rounded = Math.max(0, Math.round(value));
  return String(rounded).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function formatServerPriceLabel(
  serviceId: ServerServiceId,
  min: number,
  max: number,
  mode: ServerPriceDisplayMode
): string {
  const safeMin = Math.max(0, Math.round(min));
  const safeMax = Math.max(safeMin, Math.round(max));
  if (mode === "starting_from") {
    const suffix = serviceId === "ppf" ? " (Frontal)" : "";
    return `A partir de R$ ${formatBrlDots(safeMin)}${suffix}`;
  }
  if (mode === "fixed" || safeMin === safeMax) {
    return `R$ ${formatBrlDots(safeMin)}`;
  }
  return `R$ ${formatBrlDots(safeMin)} a R$ ${formatBrlDots(safeMax)}`;
}

const DEFAULT_SERVER_PRICING: ServerServicePricingMap = {
  ppf: {
    hatch_sedan: {
      min: 4800,
      max: 11500,
      mode: "starting_from",
      label: "A partir de R$ 4.800 (Frontal)",
    },
    suv_picape: {
      min: 5600,
      max: 13800,
      mode: "starting_from",
      label: "A partir de R$ 5.600 (Frontal)",
    },
  },
  polimento: {
    hatch_sedan: {
      min: 850,
      max: 1250,
      mode: "range",
      label: "R$ 850 a R$ 1.250",
    },
    suv_picape: {
      min: 1150,
      max: 1650,
      mode: "range",
      label: "R$ 1.150 a R$ 1.650",
    },
  },
  polimento_express: {
    hatch_sedan: {
      min: 450,
      max: 580,
      mode: "range",
      label: "R$ 450 a R$ 580",
    },
    suv_picape: {
      min: 550,
      max: 690,
      mode: "range",
      label: "R$ 550 a R$ 690",
    },
  },
  vitrificacao: {
    hatch_sedan: {
      min: 1400,
      max: 1900,
      mode: "range",
      label: "R$ 1.400 a R$ 1.900",
    },
    suv_picape: {
      min: 1750,
      max: 2400,
      mode: "range",
      label: "R$ 1.750 a R$ 2.400",
    },
  },
  lavagem: {
    hatch_sedan: {
      min: 150,
      max: 150,
      mode: "fixed",
      label: "R$ 150",
    },
    suv_picape: {
      min: 150,
      max: 150,
      mode: "fixed",
      label: "R$ 150",
    },
  },
  revenda: {
    hatch_sedan: {
      min: 950,
      max: 950,
      mode: "fixed",
      label: "R$ 950",
    },
    suv_picape: {
      min: 950,
      max: 950,
      mode: "fixed",
      label: "R$ 950",
    },
  },
};

function cloneDefaultServerPricing(): ServerServicePricingMap {
  return JSON.parse(
    JSON.stringify(DEFAULT_SERVER_PRICING)
  ) as ServerServicePricingMap;
}

const RAW_SEED_APPOINTMENTS: ServerAppointmentRecord[] = [
  {
    id: "seed-1",
    protocol: "EXC-2026-0104",
    clientName: "Rafael Albuquerque",
    phone: "(83) 99641-2218",
    vehicleModel: "Porsche Macan S",
    plate: "QSA4B21",
    vehicleSize: "suv_picape",
    serviceId: "vitrificacao",
    serviceName: "Vitrificação Cerâmica",
    date: "2026-12-14",
    timeSlot: "09:30",
    estimatedPriceLabel: "R$ 1.750 a R$ 2.400",
    status: "Em Execução",
    stageIndex: 2,
    notes: "Aplicação de coating 9H 5 anos + proteção nos vidros.",
    createdAt: "2026-12-14T09:15:00.000Z",
  },
  {
    id: "seed-2",
    protocol: "EXC-2026-0103",
    clientName: "Camila Nóbrega",
    phone: "(83) 99105-7740",
    vehicleModel: "Toyota Corolla Cross XRX",
    plate: "RGL8E19",
    vehicleSize: "suv_picape",
    serviceId: "ppf",
    serviceName: "Aplicação de PPF",
    date: "2026-12-16",
    timeSlot: "08:00",
    estimatedPriceLabel: "A partir de R$ 5.600 (Frontal)",
    status: "Agendado",
    stageIndex: 0,
    notes: "Pacote PPF Frontal completo + conchas das maçanetas.",
    createdAt: "2026-12-13T18:40:00.000Z",
  },
  {
    id: "seed-3",
    protocol: "EXC-2026-0098",
    clientName: "Lucas Montenegro",
    phone: "(83) 98824-3190",
    vehicleModel: "Honda Civic Touring",
    plate: "NPO2C77",
    vehicleSize: "hatch_sedan",
    serviceId: "revenda",
    serviceName: "Preparação para Revenda",
    date: "2026-12-11",
    timeSlot: "08:00",
    estimatedPriceLabel: "R$ 950",
    status: "Concluído",
    stageIndex: 3,
    deliveredDate: "2026-12-11",
    notes: "Higienização interna, faróis e polimento comercial concluídos.",
    createdAt: "2026-12-10T14:20:00.000Z",
  },
  {
    id: "seed-4",
    protocol: "EXC-2026-0099",
    clientName: "Gustavo Henrique",
    phone: "(83) 99412-5580",
    vehicleModel: "BMW X5 M50i",
    plate: "KLM9J12",
    vehicleSize: "suv_picape",
    serviceId: "vitrificacao",
    serviceName: "Vitrificação Cerâmica",
    date: "2026-12-11",
    timeSlot: "11:00",
    estimatedPriceLabel: "R$ 1.750 a R$ 2.400",
    status: "Concluído",
    stageIndex: 3,
    deliveredDate: "2026-12-11",
    notes: "Coating 9H finalizado; inspeção gratuita obrigatória agendada para 15 dias.",
    createdAt: "2026-12-10T16:10:00.000Z",
  },
  {
    id: "seed-5",
    protocol: "EXC-2026-0091",
    clientName: "Patrícia Vasconcelos",
    phone: "(83) 99603-4812",
    vehicleModel: "Audi Q5 Sportback",
    plate: "PQR3T44",
    vehicleSize: "suv_picape",
    serviceId: "ppf",
    serviceName: "Aplicação de PPF",
    date: "2026-11-28",
    timeSlot: "08:00",
    estimatedPriceLabel: "A partir de R$ 5.600 (Frontal)",
    status: "Concluído",
    stageIndex: 3,
    deliveredDate: "2026-11-28",
    notes: "PPF frontal concluído. Cliente na janela de inspeção gratuita de 15 a 20 dias.",
    createdAt: "2026-11-27T11:30:00.000Z",
  },
  {
    id: "seed-6",
    protocol: "EXC-2026-0062",
    clientName: "Thiago Borborema",
    phone: "(83) 99870-1129",
    vehicleModel: "VW Golf GTI",
    plate: "JKL7M88",
    vehicleSize: "hatch_sedan",
    serviceId: "vitrificacao",
    serviceName: "Vitrificação Cerâmica",
    date: "2026-09-02",
    timeSlot: "09:30",
    estimatedPriceLabel: "R$ 1.400 a R$ 1.900",
    status: "Concluído",
    stageIndex: 3,
    deliveredDate: "2026-09-02",
    maintenancePlan: {
      deliveredDate: "2026-09-02",
      inspectionDate: "2026-09-18",
      milestones: [
        {
          kind: "inspecao_15_20d",
          title: "Inspeção Obrigatória Pós-Entrega (15 a 20 dias)",
          dueDate: "2026-09-17",
          windowEndDate: "2026-09-22",
          scheduledDate: "2026-09-18",
          scheduledTimeSlot: "09:30",
          priceBrl: 0,
          priceLabel: "Gratuita (sem custo)",
          mandatory: true,
          status: "Concluído",
          completedDate: "2026-09-18",
        },
        {
          kind: "manutencao_3m",
          title: "Manutenção Preventiva · 3 Meses após Inspeção",
          dueDate: "2026-12-18",
          priceBrl: 350,
          priceLabel: "R$ 350 (Hatch / Sedan)",
          mandatory: false,
          status: "Pendente",
        },
        {
          kind: "manutencao_6m",
          title: "Revisão & Manutenção · 6 Meses após Inspeção",
          dueDate: "2027-03-18",
          priceBrl: 350,
          priceLabel: "R$ 350 (Hatch / Sedan)",
          mandatory: false,
          status: "Pendente",
        },
      ],
    },
    notes: "Inspeção gratuita realizada em setembro. Próximo da manutenção de 3 meses.",
    createdAt: "2026-09-01T10:00:00.000Z",
  },
  {
    id: "seed-7",
    protocol: "EXC-2026-0031",
    clientName: "Eduardo Lins",
    phone: "(83) 98711-6405",
    vehicleModel: "Mercedes-Benz GLC 300",
    plate: "XYZ9W10",
    vehicleSize: "suv_picape",
    serviceId: "ppf",
    serviceName: "Aplicação de PPF",
    date: "2026-05-10",
    timeSlot: "13:30",
    estimatedPriceLabel: "A partir de R$ 5.600 (Frontal)",
    status: "Concluído",
    stageIndex: 3,
    deliveredDate: "2026-05-10",
    notes: "Cliente atendido há mais de 6 meses sem retorno registrado de manutenção.",
    createdAt: "2026-05-09T13:15:00.000Z",
  },
];

const SEED_APPOINTMENTS: ServerAppointmentRecord[] =
  RAW_SEED_APPOINTMENTS.map(hydrateServerAppointment);

const SEED_TRAINING_ENROLLMENTS: ServerTrainingEnrollment[] = [
  {
    id: "trn-seed-1",
    protocol: "SEJ-2026-001",
    studentName: "Matheus Cavalcanti",
    phone: "(83) 99318-4420",
    modality: "individual",
    focus: "completo",
    experienceLevel: "Dono de estética ou loja automotiva",
    status: "Em Contato",
    createdAt: "2026-12-13T11:20:00.000Z",
  },
  {
    id: "trn-seed-2",
    protocol: "SEJ-2026-002",
    studentName: "Fernanda Queiroz",
    phone: "(83) 98752-1904",
    modality: "turma",
    focus: "tecnico",
    experienceLevel: "Iniciante (quero entrar no mercado)",
    status: "Pendente",
    createdAt: "2026-12-14T16:45:00.000Z",
  },
];

const SEED_BEFORE_AFTER: ServerBeforeAfterItem[] = [
  {
    id: "ba-seed-ppf",
    serviceId: "ppf",
    title: "Blindagem Frontal com Película TPU",
    vehicleModel: "Toyota Corolla Cross XRX",
    summary:
      "Descontaminação de bordas e aplicação de PPF autorregenerativo em capô, para-choque e retrovisores sem lâmina na lataria.",
    beforeImageUrl: "/src/assets/images/service_ppf_film_1797281703456.jpg",
    afterImageUrl: "/src/assets/images/model_ppf_studio_1797283602287.jpg",
    watermarked: false,
    createdAt: "2026-12-11T15:00:00.000Z",
  },
  {
    id: "ba-seed-polimento",
    serviceId: "polimento",
    title: "Correção de Verniz em 3 Estágios",
    vehicleModel: "BMW 320i M Sport",
    summary:
      "Remoção de teias de aranha e hologramas de lavagem com nivelamento óptico e brilho profundo.",
    beforeImageUrl:
      "/src/assets/images/service_polimento_lavagem_1797281704364.jpg",
    afterImageUrl: "/src/assets/images/model_polimento_studio_1797283603072.jpg",
    watermarked: false,
    createdAt: "2026-12-12T10:30:00.000Z",
  },
  {
    id: "ba-seed-vitrificacao",
    serviceId: "vitrificacao",
    title: "Proteção Nanocerâmica 9H Antimarésia",
    vehicleModel: "Porsche Macan S",
    summary:
      "Preparo de verniz em estúdio fechado e cura controlada de coating 9H com alta hidrofobia para o litoral de João Pessoa.",
    beforeImageUrl:
      "/src/assets/images/service_ceramic_vitrificacao_1797281704821.jpg",
    afterImageUrl:
      "/src/assets/images/model_vitrificacao_studio_1797283603331.jpg",
    watermarked: false,
    createdAt: "2026-12-13T17:20:00.000Z",
  },
];

const SEED_REVIEWS: ServerReviewRecord[] = [
  {
    id: "rev-seed-1",
    clientName: "Rafael Albuquerque",
    vehicleModel: "Porsche Macan S",
    serviceId: "vitrificacao",
    serviceName: "Vitrificação Cerâmica",
    rating: 5,
    message:
      "Recebi as fotos de cada etapa pelo WhatsApp e acompanhei no site até a inspeção no LED. O brilho molhado e a proteção contra a maresia superaram todas as expectativas.",
    createdAt: "2026-12-14T18:10:00.000Z",
  },
  {
    id: "rev-seed-2",
    clientName: "Lucas Montenegro",
    vehicleModel: "Honda Civic Touring",
    serviceId: "revenda",
    serviceName: "Preparação para Revenda",
    rating: 5,
    message:
      "Fiz a preparação de R$ 950 antes de anunciar meu Civic. O motor, os bancos e os faróis ficaram impecáveis e consegui fechar a venda no mesmo fim de semana.",
    createdAt: "2026-12-12T14:40:00.000Z",
  },
  {
    id: "rev-seed-3",
    clientName: "Beatriz Medeiros",
    vehicleModel: "Jeep Compass Longitude",
    serviceId: "polimento_express",
    serviceName: "Polimento Express",
    rating: 5,
    message:
      "Precisava de algo rápido no mesmo dia e o Polimento Express tirou toda a opacidade da pintura preta. Atendimento transparente na Torre.",
    createdAt: "2026-12-10T17:05:00.000Z",
  },
];

const DATA_DIR = path.resolve(__dirname, ".data");
const UPLOADS_DIR = path.resolve(DATA_DIR, "uploads");
const STATE_FILE = path.resolve(DATA_DIR, "studio-state.json");
const SESSION_SECRET =
  process.env.ADMIN_SESSION_SECRET?.trim() || crypto.randomBytes(32);
const revokedTokenIds = new Set<string>();
const failedAdminAttempts = new Map<
  string,
  { count: number; resetAt: number }
>();
const failedTrackAttempts = new Map<
  string,
  { count: number; resetAt: number }
>();
const reviewRateAttempts = new Map<
  string,
  { count: number; resetAt: number }
>();

const STAGE_LABEL_BY_INDEX = [
  "Check-in & Inspeção",
  "Descontaminação Técnica",
  "Execução em Estúdio",
  "Inspeção LED & Entrega",
] as const;

const MEDIA_FILENAME_REGEX = /^(stg|ba)-[a-f0-9]{24}\.(jpg|png|webp)$/;

function hasValidImageMagicBytes(
  buf: Buffer,
  subtype: "jpeg" | "png" | "webp"
): boolean {
  if (subtype === "jpeg") {
    return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (subtype === "png") {
    return (
      buf.length >= 8 &&
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47
    );
  }
  if (subtype === "webp") {
    return (
      buf.length >= 12 &&
      buf.toString("ascii", 0, 4) === "RIFF" &&
      buf.toString("ascii", 8, 12) === "WEBP"
    );
  }
  return false;
}

function saveValidatedImageFromDataUrl(
  dataUrl: unknown,
  prefix: "stg" | "ba"
): { imageUrl?: string; error?: string } {
  if (typeof dataUrl !== "string") {
    return { error: "Imagem inválida." };
  }
  const match = dataUrl.match(
    /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/
  );
  if (!match) {
    return { error: "Formato de imagem não suportado. Envie JPG, PNG ou WebP." };
  }

  const subtype = match[1] as "jpeg" | "png" | "webp";
  const buffer = Buffer.from(match[2], "base64");
  if (buffer.length < 32 || buffer.length > 4 * 1024 * 1024) {
    return { error: "A imagem deve ter entre 32 bytes e 4 MB." };
  }
  if (!hasValidImageMagicBytes(buffer, subtype)) {
    return { error: "O arquivo enviado não corresponde a uma imagem válida." };
  }

  const ext = subtype === "jpeg" ? "jpg" : subtype;
  const filename = `${prefix}-${crypto.randomBytes(12).toString("hex")}.${ext}`;

  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true, mode: 0o700 });
  }
  const targetPath = path.resolve(UPLOADS_DIR, filename);
  if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
    return { error: "Caminho de imagem inválido." };
  }

  fs.writeFileSync(targetPath, buffer, { mode: 0o600 });
  return { imageUrl: `/api/media/${filename}` };
}

function deleteMediaFileIfLocal(imageUrl: string | undefined): void {
  if (!imageUrl || !imageUrl.startsWith("/api/media/")) return;
  const filename = imageUrl.slice("/api/media/".length);
  if (!MEDIA_FILENAME_REGEX.test(filename)) return;
  const resolved = path.resolve(UPLOADS_DIR, filename);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) return;
  try {
    if (fs.existsSync(resolved)) {
      fs.unlinkSync(resolved);
    }
  } catch {
    // Best-effort file cleanup
  }
}

function sanitizeLoadedPricing(
  rawPricing: unknown
): ServerServicePricingMap {
  const defaults = cloneDefaultServerPricing();
  if (!rawPricing || typeof rawPricing !== "object") {
    return defaults;
  }
  const input = rawPricing as Record<string, unknown>;
  for (const serviceId of Object.keys(SERVICE_NAMES) as ServerServiceId[]) {
    const rawService = input[serviceId];
    if (!rawService || typeof rawService !== "object") continue;
    const sizeMap = rawService as Record<string, unknown>;
    for (const size of ["hatch_sedan", "suv_picape"] as const) {
      const candidate = sizeMap[size] as Partial<ServerServiceSizePrice> | undefined;
      if (
        candidate &&
        typeof candidate.min === "number" &&
        Number.isFinite(candidate.min) &&
        candidate.min >= 10 &&
        typeof candidate.max === "number" &&
        Number.isFinite(candidate.max) &&
        typeof candidate.mode === "string" &&
        VALID_PRICE_MODES.has(candidate.mode as ServerPriceDisplayMode)
      ) {
        const mode = candidate.mode as ServerPriceDisplayMode;
        const min = Math.round(candidate.min);
        const max = mode === "fixed" ? min : Math.max(min, Math.round(candidate.max));
        defaults[serviceId][size] = {
          min,
          max,
          mode,
          label: formatServerPriceLabel(serviceId, min, max, mode),
        };
      }
    }
  }
  return defaults;
}

function loadStudioState(): StudioStateFile {
  try {
    if (fs.existsSync(STATE_FILE)) {
      const parsed = JSON.parse(
        fs.readFileSync(STATE_FILE, "utf8")
      ) as Partial<StudioStateFile>;
      return {
        adminCredential:
          parsed.adminCredential &&
          typeof parsed.adminCredential.salt === "string" &&
          typeof parsed.adminCredential.hash === "string"
            ? parsed.adminCredential
            : null,
        appointments:
          Array.isArray(parsed.appointments) && parsed.appointments.length > 0
            ? parsed.appointments.map(hydrateServerAppointment)
            : SEED_APPOINTMENTS.map(hydrateServerAppointment),
        trainingEnrollments: Array.isArray(parsed.trainingEnrollments)
          ? parsed.trainingEnrollments
          : [...SEED_TRAINING_ENROLLMENTS],
        servicePrices: sanitizeLoadedPricing(parsed.servicePrices),
        beforeAfterGallery: Array.isArray(parsed.beforeAfterGallery)
          ? parsed.beforeAfterGallery
          : [...SEED_BEFORE_AFTER],
        reviews: Array.isArray(parsed.reviews)
          ? parsed.reviews
          : [...SEED_REVIEWS],
      };
    }
  } catch (error) {
    console.error("Erro ao carregar estado do estúdio:", error);
  }
  return {
    adminCredential: null,
    appointments: SEED_APPOINTMENTS.map(hydrateServerAppointment),
    trainingEnrollments: [...SEED_TRAINING_ENROLLMENTS],
    servicePrices: cloneDefaultServerPricing(),
    beforeAfterGallery: [...SEED_BEFORE_AFTER],
    reviews: [...SEED_REVIEWS],
  };
}

let studioState: StudioStateFile = loadStudioState();

function persistStudioState(nextState: StudioStateFile): void {
  studioState = nextState;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
    }
    if (STATE_FILE.startsWith(DATA_DIR + path.sep)) {
      fs.writeFileSync(STATE_FILE, JSON.stringify(nextState, null, 2), {
        encoding: "utf8",
        mode: 0o600,
      });
    }
  } catch (error) {
    console.error("Erro ao persistir estado do estúdio:", error);
  }
}

function getAdminConfigStatus(): {
  configured: boolean;
  source: "env" | "claimed" | "unclaimed";
} {
  const envPasscode = process.env.ADMIN_PASSCODE?.trim() || "";
  if (envPasscode.length > 0) {
    return { configured: true, source: "env" };
  }
  if (studioState.adminCredential) {
    return { configured: true, source: "claimed" };
  }
  return { configured: false, source: "unclaimed" };
}

function constantTimeStringMatch(a: string, b: string): boolean {
  const digestA = crypto.createHash("sha256").update(a, "utf8").digest();
  const digestB = crypto.createHash("sha256").update(b, "utf8").digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function verifyScryptCredential(
  password: string,
  cred: AdminCredentialHash
): boolean {
  try {
    const derived = crypto.scryptSync(password, cred.salt, 64);
    const stored = Buffer.from(cred.hash, "hex");
    if (derived.length !== stored.length) return false;
    return crypto.timingSafeEqual(derived, stored);
  } catch {
    return false;
  }
}

function issueAdminToken(source: "env" | "claimed"): string {
  const payload = {
    role: "admin",
    source,
    jti: crypto.randomBytes(12).toString("hex"),
    exp: Date.now() + 8 * 60 * 60 * 1000,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const sig = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(payloadB64)
    .digest("base64url");
  return `${payloadB64}.${sig}`;
}

function verifyAdminBearerHeader(authHeader: unknown): {
  valid: boolean;
  jti?: string;
} {
  if (typeof authHeader !== "string" || !authHeader.startsWith("Bearer ")) {
    return { valid: false };
  }
  const token = authHeader.slice("Bearer ".length).trim();
  const dotIdx = token.indexOf(".");
  if (dotIdx <= 0) return { valid: false };

  const payloadB64 = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!payloadB64 || !sig) return { valid: false };

  const expectedSig = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(payloadB64)
    .digest("base64url");

  const sigBuf = Buffer.from(sig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (
    sigBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expectedBuf)
  ) {
    return { valid: false };
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8")
    ) as {
      role?: unknown;
      jti?: unknown;
      exp?: unknown;
    };
    if (
      parsed.role !== "admin" ||
      typeof parsed.jti !== "string" ||
      typeof parsed.exp !== "number" ||
      parsed.exp <= Date.now() ||
      revokedTokenIds.has(parsed.jti) ||
      !getAdminConfigStatus().configured
    ) {
      return { valid: false };
    }
    return { valid: true, jti: parsed.jti };
  } catch {
    return { valid: false };
  }
}

function requireAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const session = verifyAdminBearerHeader(req.headers.authorization);
  if (!session.valid) {
    res.status(401).json({
      error:
        "Acesso restrito ao administrador. Faça login para editar etapas ou status.",
    });
    return;
  }
  next();
}

function isRateLimitedMap(
  store: Map<string, { count: number; resetAt: number }>,
  ipKey: string,
  maxAttempts: number
): boolean {
  const now = Date.now();
  const entry = store.get(ipKey);
  if (!entry) return false;
  if (now > entry.resetAt) {
    store.delete(ipKey);
    return false;
  }
  return entry.count >= maxAttempts;
}

function recordFailedMapAttempt(
  store: Map<string, { count: number; resetAt: number }>,
  ipKey: string
): void {
  const now = Date.now();
  const entry = store.get(ipKey);
  if (!entry || now > entry.resetAt) {
    store.set(ipKey, { count: 1, resetAt: now + 5 * 60 * 1000 });
    return;
  }
  entry.count += 1;
}

function isRateLimited(ipKey: string): boolean {
  return isRateLimitedMap(failedAdminAttempts, ipKey, 10);
}

function recordFailedAdminAttempt(ipKey: string): void {
  recordFailedMapAttempt(failedAdminAttempts, ipKey);
}

function formatServerPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 11);
  if (digits.length <= 2) return digits;
  if (digits.length <= 6) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  }
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

async function generateReplyWithRetry(
  ai: GoogleGenAI,
  conversationText: string,
  systemInstruction: string
): Promise<string | undefined> {
  const delays = [0, 450, 1100];
  let lastError: unknown;

  for (let attempt = 0; attempt < delays.length; attempt++) {
    if (delays[attempt] > 0) {
      await new Promise((resolve) => setTimeout(resolve, delays[attempt]));
    }
    try {
      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: conversationText,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });
      return response.text?.trim();
    } catch (error) {
      lastError = error;
      const msg = error instanceof Error ? error.message : "";
      const isNonRetryable =
        msg.includes("API_KEY_INVALID") ||
        msg.includes("PERMISSION_DENIED") ||
        msg.includes("400") ||
        msg.includes("403");
      if (isNonRetryable || attempt === delays.length - 1) {
        throw error;
      }
    }
  }

  throw lastError;
}

async function createServer() {
  const app = express();
  app.set("trust proxy", true);
  app.use(express.json({ limit: "12mb" }));
  app.use("/.data", (_req, res) => {
    res.status(404).end();
  });

  // Safe uploaded image serving with strict basename regex + path confinement
  app.get("/api/media/:filename", (req, res) => {
    const filename = req.params.filename;
    if (!MEDIA_FILENAME_REGEX.test(filename)) {
      res.status(404).end();
      return;
    }
    const resolved = path.resolve(UPLOADS_DIR, filename);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).end();
      return;
    }
    const ext = path.extname(filename).toLowerCase();
    const contentType =
      ext === ".png"
        ? "image/png"
        : ext === ".webp"
        ? "image/webp"
        : "image/jpeg";
    res.setHeader("Content-Type", contentType);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "public, max-age=604800");
    res.sendFile(resolved);
  });

  app.get("/api/admin/status", (req, res) => {
    const config = getAdminConfigStatus();
    const session = verifyAdminBearerHeader(req.headers.authorization);
    res.json({
      configured: config.configured,
      source: config.source,
      authenticated: session.valid,
    });
  });

  app.post("/api/admin/claim", (req, res) => {
    const config = getAdminConfigStatus();
    if (config.configured) {
      res.status(409).json({
        error: "A senha de administrador já está configurada neste estúdio.",
      });
      return;
    }

    const body = req.body as {
      password?: unknown;
      confirmPassword?: unknown;
    };
    const password = typeof body?.password === "string" ? body.password : "";
    const confirmPassword =
      typeof body?.confirmPassword === "string" ? body.confirmPassword : "";

    if (password.trim().length < 6 || password.length > 128) {
      res.status(400).json({
        error: "Defina uma senha com pelo menos 6 caracteres.",
      });
      return;
    }

    if (password !== confirmPassword) {
      res.status(400).json({
        error: "A confirmação de senha não confere.",
      });
      return;
    }

    const salt = crypto.randomBytes(16).toString("hex");
    const hash = crypto.scryptSync(password, salt, 64).toString("hex");
    persistStudioState({
      ...studioState,
      adminCredential: { salt, hash },
    });

    const token = issueAdminToken("claimed");
    res.status(201).json({
      token,
      configured: true,
      source: "claimed",
      authenticated: true,
    });
  });

  app.post("/api/admin/login", (req, res) => {
    const ipKey = req.ip || "unknown";
    if (isRateLimited(ipKey)) {
      res.status(429).json({
        error:
          "Muitas tentativas inválidas. Aguarde alguns minutos antes de tentar novamente.",
      });
      return;
    }

    const config = getAdminConfigStatus();
    if (!config.configured) {
      res.status(400).json({
        error:
          "Nenhuma senha de administrador foi definida ainda. Configure no primeiro acesso.",
      });
      return;
    }

    const body = req.body as { password?: unknown };
    const password = typeof body?.password === "string" ? body.password : "";
    if (!password) {
      res.status(400).json({ error: "Informe a senha de administrador." });
      return;
    }

    let valid = false;
    if (config.source === "env") {
      valid = constantTimeStringMatch(
        password,
        process.env.ADMIN_PASSCODE!.trim()
      );
    } else if (studioState.adminCredential) {
      valid = verifyScryptCredential(password, studioState.adminCredential);
    }

    if (!valid) {
      recordFailedAdminAttempt(ipKey);
      res.status(401).json({ error: "Senha de administrador incorreta." });
      return;
    }

    failedAdminAttempts.delete(ipKey);
    const token = issueAdminToken(
      config.source === "env" ? "env" : "claimed"
    );
    res.json({
      token,
      configured: true,
      source: config.source,
      authenticated: true,
    });
  });

  app.post("/api/admin/logout", (req, res) => {
    const session = verifyAdminBearerHeader(req.headers.authorization);
    if (session.valid && session.jti) {
      revokedTokenIds.add(session.jti);
    }
    res.json({ ok: true });
  });

  // Public live pricing (drives catalog, booking estimates, and 24h chat)
  app.get("/api/services/pricing", (_req, res) => {
    res.json({ pricing: studioState.servicePrices });
  });

  // Admin-only service pricing editor
  app.put("/api/services/pricing", requireAdmin, (req, res) => {
    const body = req.body as { pricing?: unknown };
    if (!body?.pricing || typeof body.pricing !== "object") {
      res.status(400).json({ error: "Tabela de valores inválida." });
      return;
    }

    const raw = body.pricing as Record<string, unknown>;
    const updatedPricing = cloneDefaultServerPricing();

    for (const serviceId of Object.keys(SERVICE_NAMES) as ServerServiceId[]) {
      const serviceNode = raw[serviceId];
      if (!serviceNode || typeof serviceNode !== "object") {
        res.status(400).json({
          error: `Valores ausentes para ${SERVICE_NAMES[serviceId]}.`,
        });
        return;
      }
      const sizeMap = serviceNode as Record<string, unknown>;
      for (const size of ["hatch_sedan", "suv_picape"] as const) {
        const entry = sizeMap[size] as
          | { min?: unknown; max?: unknown; mode?: unknown }
          | undefined;
        if (
          !entry ||
          typeof entry.min !== "number" ||
          !Number.isFinite(entry.min) ||
          entry.min < 10 ||
          entry.min > 100000
        ) {
          res.status(400).json({
            error: `Valor mínimo inválido em ${SERVICE_NAMES[serviceId]}.`,
          });
          return;
        }
        const mode: ServerPriceDisplayMode =
          typeof entry.mode === "string" &&
          VALID_PRICE_MODES.has(entry.mode as ServerPriceDisplayMode)
            ? (entry.mode as ServerPriceDisplayMode)
            : "fixed";
        const min = Math.round(entry.min);
        const rawMax =
          typeof entry.max === "number" && Number.isFinite(entry.max)
            ? Math.round(entry.max)
            : min;

        if (mode !== "fixed" && (rawMax < min || rawMax > 100000)) {
          res.status(400).json({
            error: `Valor máximo inválido em ${SERVICE_NAMES[serviceId]}.`,
          });
          return;
        }

        const max = mode === "fixed" ? min : rawMax;
        updatedPricing[serviceId][size] = {
          min,
          max,
          mode,
          label: formatServerPriceLabel(serviceId, min, max, mode),
        };
      }
    }

    persistStudioState({
      ...studioState,
      servicePrices: updatedPricing,
    });

    res.json({ pricing: updatedPricing });
  });

  // Admin-only full list of scheduled vehicles
  app.get("/api/appointments", requireAdmin, (_req, res) => {
    res.json({ appointments: studioState.appointments });
  });

  // Public privacy-safe availability (exposes ONLY occupied date/time slots, zero customer PII)
  app.get("/api/appointments/availability", (_req, res) => {
    res.json({
      occupiedByDate: computeOccupiedSlotsByDate(studioState.appointments),
      timeSlots: TIME_SLOTS_LIST,
    });
  });

  // Customer-isolated single-vehicle lookup (requires BOTH exact plate and exact protocol)
  app.get("/api/appointments/track", (req, res) => {
    const ipKey = req.ip || "unknown";
    if (isRateLimitedMap(failedTrackAttempts, ipKey, 15)) {
      res.status(429).json({
        error:
          "Muitas consultas inválidas. Aguarde alguns minutos antes de tentar novamente.",
      });
      return;
    }

    const rawPlate =
      typeof req.query.plate === "string" ? req.query.plate : "";
    const rawProtocol =
      typeof req.query.protocol === "string" ? req.query.protocol : "";

    const plate = rawPlate.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 7);
    const protocol = rawProtocol
      .toUpperCase()
      .replace(/[^A-Z0-9-]/g, "")
      .trim();

    if (!/^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/.test(plate)) {
      res.status(400).json({
        error: "Informe uma placa válida (ex: QSA4B21).",
      });
      return;
    }

    if (!/^EXC-\d{4}-\d{4,}$/.test(protocol)) {
      res.status(400).json({
        error: "Informe um protocolo válido (ex: EXC-2026-0104).",
      });
      return;
    }

    const found = studioState.appointments.find(
      (item) => item.plate === plate && item.protocol === protocol
    );

    if (!found) {
      recordFailedMapAttempt(failedTrackAttempts, ipKey);
      res.status(404).json({
        error:
          "Nenhum atendimento encontrado com essa combinação de placa e protocolo.",
      });
      return;
    }

    failedTrackAttempts.delete(ipKey);
    res.json({ appointment: found });
  });

  app.post("/api/appointments", (req, res) => {
    const body = req.body as {
      clientName?: unknown;
      phone?: unknown;
      vehicleModel?: unknown;
      plate?: unknown;
      vehicleSize?: unknown;
      serviceId?: unknown;
      date?: unknown;
      timeSlot?: unknown;
      notes?: unknown;
    };

    const clientName =
      typeof body?.clientName === "string" ? body.clientName.trim() : "";
    const phoneRaw = typeof body?.phone === "string" ? body.phone : "";
    const phoneDigits = phoneRaw.replace(/\D/g, "");
    const vehicleModel =
      typeof body?.vehicleModel === "string" ? body.vehicleModel.trim() : "";
    const plate =
      typeof body?.plate === "string"
        ? body.plate.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 7)
        : "";
    const vehicleSize = body?.vehicleSize;
    const serviceId = body?.serviceId;
    const date = typeof body?.date === "string" ? body.date.trim() : "";
    const timeSlot =
      typeof body?.timeSlot === "string" ? body.timeSlot.trim() : "";
    const notes =
      typeof body?.notes === "string" ? body.notes.trim().slice(0, 400) : "";

    if (clientName.length < 3 || clientName.length > 100) {
      res.status(400).json({ error: "Nome do cliente inválido." });
      return;
    }
    if (phoneDigits.length < 10 || phoneDigits.length > 11) {
      res.status(400).json({ error: "Telefone ou WhatsApp inválido." });
      return;
    }
    if (vehicleModel.length < 2 || vehicleModel.length > 80) {
      res.status(400).json({ error: "Modelo do veículo inválido." });
      return;
    }
    if (!/^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/.test(plate)) {
      res.status(400).json({ error: "Placa do veículo inválida." });
      return;
    }
    if (vehicleSize !== "hatch_sedan" && vehicleSize !== "suv_picape") {
      res.status(400).json({ error: "Porte do veículo inválido." });
      return;
    }
    if (typeof serviceId !== "string" || !(serviceId in SERVICE_NAMES)) {
      res.status(400).json({ error: "Serviço inválido." });
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      res.status(400).json({ error: "Data inválida." });
      return;
    }
    if (!VALID_TIME_SLOTS.has(timeSlot)) {
      res.status(400).json({ error: "Horário inválido." });
      return;
    }

    const occupiedByDate = computeOccupiedSlotsByDate(studioState.appointments);
    const isTaken = (occupiedByDate[date] ?? []).includes(timeSlot);
    if (isTaken) {
      const suggestion = findServerNearestAvailable(occupiedByDate, date);
      const dayIsFull =
        (occupiedByDate[date]?.length ?? 0) >= TIME_SLOTS_LIST.length;
      const suggestionPtBr = suggestion
        ? `${suggestion.date.slice(8, 10)}/${suggestion.date.slice(5, 7)}/${suggestion.date.slice(0, 4)} às ${suggestion.timeSlot}`
        : "";
      res.status(409).json({
        error: dayIsFull
          ? suggestion
            ? `Este dia atingiu o limite de 1 carro por horário e está lotado. Atualizamos para a próxima data disponível (${suggestionPtBr}).`
            : "Este dia atingiu o limite de 1 carro por horário e está lotado."
          : suggestion
          ? `O horário das ${timeSlot} já possui 1 carro agendado. Sugerimos ${suggestionPtBr}.`
          : `O horário das ${timeSlot} já possui 1 carro agendado.`,
        occupiedByDate,
        suggestedDate: suggestion?.date,
        suggestedTimeSlot: suggestion?.timeSlot,
      });
      return;
    }

    const sid = serviceId as ServerServiceId;
    const serviceName = SERVICE_NAMES[sid];
    const priceLabel = studioState.servicePrices[sid][vehicleSize].label;
    const maxSeq = studioState.appointments.reduce((acc, item) => {
      const m = item.protocol.match(/(\d+)$/);
      const num = m ? parseInt(m[1], 10) : 0;
      return Math.max(acc, num);
    }, 104);
    const nextNumber = Math.max(105 + studioState.appointments.length, maxSeq + 1);
    const protocol = `EXC-2026-${String(nextNumber).padStart(4, "0")}`;

    const created: ServerAppointmentRecord = {
      id: `apt-${Date.now()}-${nextNumber}`,
      protocol,
      clientName,
      phone: formatServerPhone(phoneRaw),
      vehicleModel,
      plate,
      vehicleSize,
      serviceId: sid,
      serviceName,
      date,
      timeSlot,
      estimatedPriceLabel: priceLabel,
      status: "Agendado",
      stageIndex: 0,
      notes: notes || undefined,
      createdAt: new Date().toISOString(),
    };

    const nextAppointments = [created, ...studioState.appointments];
    persistStudioState({
      ...studioState,
      appointments: nextAppointments,
    });

    res.status(201).json({
      appointment: created,
      occupiedByDate: computeOccupiedSlotsByDate(nextAppointments),
    });
  });

  // Public training enrollment submission
  app.post("/api/training", (req, res) => {
    const body = req.body as {
      studentName?: unknown;
      phone?: unknown;
      modality?: unknown;
      focus?: unknown;
      experienceLevel?: unknown;
    };

    const studentName =
      typeof body?.studentName === "string" ? body.studentName.trim() : "";
    const phoneRaw = typeof body?.phone === "string" ? body.phone : "";
    const phoneDigits = phoneRaw.replace(/\D/g, "");
    const modality = body?.modality;
    const focus = body?.focus;
    const experienceLevel =
      typeof body?.experienceLevel === "string"
        ? body.experienceLevel.trim().slice(0, 120)
        : "";

    if (studentName.length < 3 || studentName.length > 100) {
      res.status(400).json({ error: "Nome do aluno inválido." });
      return;
    }
    if (phoneDigits.length < 10 || phoneDigits.length > 11) {
      res.status(400).json({ error: "Telefone ou WhatsApp inválido." });
      return;
    }
    if (modality !== "individual" && modality !== "turma") {
      res.status(400).json({ error: "Modalidade de treinamento inválida." });
      return;
    }
    if (
      focus !== "completo" &&
      focus !== "tecnico" &&
      focus !== "gestao_pos_venda"
    ) {
      res.status(400).json({ error: "Trilha de aprendizado inválida." });
      return;
    }
    if (!experienceLevel) {
      res.status(400).json({ error: "Selecione o momento profissional." });
      return;
    }

    const maxSeq = studioState.trainingEnrollments.reduce((acc, item) => {
      const m = item.protocol.match(/(\d+)$/);
      const num = m ? parseInt(m[1], 10) : 0;
      return Math.max(acc, num);
    }, 0);
    const nextSeq = String(
      Math.max(studioState.trainingEnrollments.length + 1, maxSeq + 1)
    ).padStart(3, "0");

    const created: ServerTrainingEnrollment = {
      id: `trn-${Date.now()}-${nextSeq}`,
      protocol: `SEJ-2026-${nextSeq}`,
      studentName,
      phone: formatServerPhone(phoneRaw),
      modality,
      focus,
      experienceLevel,
      status: "Pendente",
      createdAt: new Date().toISOString(),
    };

    persistStudioState({
      ...studioState,
      trainingEnrollments: [created, ...studioState.trainingEnrollments],
    });

    res.status(201).json({ enrollment: created });
  });

  // Admin-only training enrollments list and status updates
  app.get("/api/training", requireAdmin, (_req, res) => {
    res.json({ enrollments: studioState.trainingEnrollments });
  });

  app.patch("/api/training/:id", requireAdmin, (req, res) => {
    const id = req.params.id;
    const idx = studioState.trainingEnrollments.findIndex(
      (item) => item.id === id
    );
    if (idx === -1) {
      res.status(404).json({ error: "Solicitação de treinamento não encontrada." });
      return;
    }

    const body = req.body as { status?: unknown };
    const status =
      typeof body?.status === "string" &&
      VALID_TRAINING_STATUSES.has(body.status as ServerTrainingLeadStatus)
        ? (body.status as ServerTrainingLeadStatus)
        : undefined;

    if (!status) {
      res.status(400).json({ error: "Status inválido." });
      return;
    }

    const updated: ServerTrainingEnrollment = {
      ...studioState.trainingEnrollments[idx],
      status,
    };
    const nextList = [...studioState.trainingEnrollments];
    nextList[idx] = updated;

    persistStudioState({
      ...studioState,
      trainingEnrollments: nextList,
    });

    res.json({ enrollment: updated });
  });

  app.patch("/api/appointments/:id/stage", requireAdmin, (req, res) => {
    const id = req.params.id;
    const targetIndex = studioState.appointments.findIndex(
      (item) => item.id === id
    );
    if (targetIndex === -1) {
      res.status(404).json({ error: "Agendamento não encontrado." });
      return;
    }

    const current = studioState.appointments[targetIndex];
    const body = req.body as {
      action?: unknown;
      stageIndex?: unknown;
      status?: unknown;
    };

    let updated: ServerAppointmentRecord = current;

    if (body?.action === "advance") {
      if (current.status === "Cancelado" || current.status === "Concluído") {
        res.json({ appointment: current });
        return;
      }
      const nextStage = Math.min(3, current.stageIndex + 1);
      const nextStatus: ServerAppointmentStatus =
        nextStage >= 3 ? "Concluído" : "Em Execução";
      updated = {
        ...current,
        stageIndex: nextStage,
        status: nextStatus,
      };
    } else if (body?.action === "cancel") {
      if (current.status === "Concluído" || current.status === "Cancelado") {
        res.json({ appointment: current });
        return;
      }
      updated = {
        ...current,
        status: "Cancelado",
      };
    } else {
      const requestedStatus =
        typeof body?.status === "string" &&
        VALID_STATUSES.has(body.status as ServerAppointmentStatus)
          ? (body.status as ServerAppointmentStatus)
          : undefined;
      const requestedStage =
        typeof body?.stageIndex === "number" && Number.isFinite(body.stageIndex)
          ? Math.max(0, Math.min(3, Math.trunc(body.stageIndex)))
          : current.stageIndex;

      if (requestedStatus === undefined && body?.stageIndex === undefined) {
        res.status(400).json({
          error: "Informe a etapa ou o status para atualização.",
        });
        return;
      }

      if (requestedStatus === "Cancelado") {
        updated = { ...current, status: "Cancelado" };
      } else if (requestedStatus === "Concluído") {
        updated = { ...current, stageIndex: 3, status: "Concluído" };
      } else if (requestedStatus === "Agendado") {
        updated = { ...current, stageIndex: 0, status: "Agendado" };
      } else if (requestedStatus === "Em Execução") {
        const activeStage =
          requestedStage === 0 || requestedStage >= 3 ? 1 : requestedStage;
        updated = {
          ...current,
          stageIndex: activeStage,
          status: "Em Execução",
        };
      } else {
        const derivedStatus: ServerAppointmentStatus =
          requestedStage >= 3
            ? "Concluído"
            : requestedStage === 0
            ? "Agendado"
            : "Em Execução";
        updated = {
          ...current,
          stageIndex: requestedStage,
          status: derivedStatus,
        };
      }
    }

    if (
      updated.status === "Concluído" &&
      isServerPostCareService(updated.serviceId)
    ) {
      const deliveredDate =
        updated.deliveredDate || new Date().toISOString().slice(0, 10);
      updated = {
        ...updated,
        deliveredDate,
        maintenancePlan: ensureServerMaintenancePlan(updated, deliveredDate),
      };
    }

    const nextAppointments = [...studioState.appointments];
    nextAppointments[targetIndex] = updated;
    persistStudioState({
      ...studioState,
      appointments: nextAppointments,
    });

    res.json({
      appointment: updated,
      occupiedByDate: computeOccupiedSlotsByDate(nextAppointments),
    });
  });

  // Admin-only: update or schedule post-service maintenance milestone (15-20d free inspection, 3m R$350/450, 6m)
  app.patch("/api/appointments/:id/maintenance", requireAdmin, (req, res) => {
    const id = req.params.id;
    const targetIndex = studioState.appointments.findIndex(
      (item) => item.id === id
    );
    if (targetIndex === -1) {
      res.status(404).json({ error: "Agendamento não encontrado." });
      return;
    }

    const current = studioState.appointments[targetIndex];
    const body = req.body as {
      kind?: unknown;
      status?: unknown;
      scheduledDate?: unknown;
      scheduledTimeSlot?: unknown;
      completedDate?: unknown;
      notes?: unknown;
    };

    const validKinds = new Set<ServerMaintenanceMilestoneKind>([
      "inspecao_15_20d",
      "manutencao_3m",
      "manutencao_6m",
    ]);
    const validMStatuses = new Set<ServerMaintenanceMilestoneStatus>([
      "Pendente",
      "Agendado",
      "Lembrete Enviado",
      "Concluído",
    ]);

    if (
      typeof body?.kind !== "string" ||
      !validKinds.has(body.kind as ServerMaintenanceMilestoneKind)
    ) {
      res.status(400).json({ error: "Etapa de manutenção inválida." });
      return;
    }
    const kind = body.kind as ServerMaintenanceMilestoneKind;

    const scheduledDate =
      typeof body?.scheduledDate === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(body.scheduledDate)
        ? body.scheduledDate
        : undefined;
    const scheduledTimeSlot =
      typeof body?.scheduledTimeSlot === "string" &&
      VALID_TIME_SLOTS.has(body.scheduledTimeSlot)
        ? body.scheduledTimeSlot
        : undefined;
    const requestedStatus =
      typeof body?.status === "string" &&
      validMStatuses.has(body.status as ServerMaintenanceMilestoneStatus)
        ? (body.status as ServerMaintenanceMilestoneStatus)
        : undefined;
    const completedDate =
      typeof body?.completedDate === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(body.completedDate)
        ? body.completedDate
        : undefined;

    if (scheduledDate && scheduledTimeSlot) {
      const otherAppointments = studioState.appointments.filter(
        (a) => a.id !== id
      );
      const occupiedOthers = computeOccupiedSlotsByDate(otherAppointments);
      const sameApptTaken = new Set<string>();
      if (current.status !== "Cancelado" && current.date === scheduledDate) {
        sameApptTaken.add(current.timeSlot);
      }
      for (const m of current.maintenancePlan?.milestones ?? []) {
        if (
          m.kind !== kind &&
          m.status === "Agendado" &&
          m.scheduledDate === scheduledDate &&
          m.scheduledTimeSlot
        ) {
          sameApptTaken.add(m.scheduledTimeSlot);
        }
      }
      if (
        (occupiedOthers[scheduledDate] ?? []).includes(scheduledTimeSlot) ||
        sameApptTaken.has(scheduledTimeSlot)
      ) {
        const mergedOccupied = computeOccupiedSlotsByDate(
          studioState.appointments
        );
        const nearest = findServerNearestAvailable(
          mergedOccupied,
          scheduledDate
        );
        res.status(409).json({
          error: `Horário ${scheduledTimeSlot} em ${formatServerIsoDatePtBr(
            scheduledDate
          )} já está ocupado. Escolha outro horário disponível.`,
          suggestedDate: nearest?.date,
          suggestedTimeSlot: nearest?.timeSlot,
          occupiedByDate: mergedOccupied,
        });
        return;
      }
    }

    const deliveredDate = current.deliveredDate || current.date;
    let plan = ensureServerMaintenancePlan(current, deliveredDate);
    if (!plan) {
      res.status(400).json({
        error:
          "Plano de manutenção pós-entrega aplica-se a Vitrificação Cerâmica e PPF.",
      });
      return;
    }

    let inspectionAnchorToSync: string | undefined;
    plan = {
      ...plan,
      milestones: plan.milestones.map((m) => {
        if (m.kind !== kind) return m;
        const nextStatus: ServerMaintenanceMilestoneStatus =
          requestedStatus ?? (scheduledDate ? "Agendado" : m.status);
        const nextCompletedDate =
          nextStatus === "Concluído"
            ? completedDate ||
              scheduledDate ||
              m.completedDate ||
              new Date().toISOString().slice(0, 10)
            : requestedStatus && requestedStatus !== "Concluído"
            ? undefined
            : m.completedDate;

        if (kind === "inspecao_15_20d") {
          inspectionAnchorToSync =
            nextCompletedDate || scheduledDate || m.scheduledDate;
        }

        return {
          ...m,
          status: nextStatus,
          scheduledDate: scheduledDate ?? m.scheduledDate,
          scheduledTimeSlot: scheduledTimeSlot ?? m.scheduledTimeSlot,
          completedDate: nextCompletedDate,
          notes:
            typeof body?.notes === "string"
              ? body.notes.trim().slice(0, 180) || undefined
              : m.notes,
        };
      }),
    };

    if (inspectionAnchorToSync) {
      plan = syncServerPlanWithInspection(
        plan,
        current.vehicleSize,
        inspectionAnchorToSync
      );
    }

    const updated: ServerAppointmentRecord = {
      ...current,
      deliveredDate,
      maintenancePlan: plan,
    };
    const nextAppointments = [...studioState.appointments];
    nextAppointments[targetIndex] = updated;
    persistStudioState({
      ...studioState,
      appointments: nextAppointments,
    });

    res.json({
      appointment: updated,
      occupiedByDate: computeOccupiedSlotsByDate(nextAppointments),
    });
  });

  // Admin-only: attach watermarked stage photo to a specific vehicle stage
  app.post("/api/appointments/:id/stage-photos", requireAdmin, (req, res) => {
    const id = req.params.id;
    const targetIndex = studioState.appointments.findIndex(
      (item) => item.id === id
    );
    if (targetIndex === -1) {
      res.status(404).json({ error: "Agendamento não encontrado." });
      return;
    }

    const body = req.body as {
      stageIndex?: unknown;
      imageDataUrl?: unknown;
      caption?: unknown;
    };

    const stageIndex =
      typeof body?.stageIndex === "number" &&
      Number.isInteger(body.stageIndex) &&
      body.stageIndex >= 0 &&
      body.stageIndex <= 3
        ? body.stageIndex
        : -1;
    if (stageIndex === -1) {
      res.status(400).json({ error: "Etapa inválida para anexar imagem." });
      return;
    }

    const saved = saveValidatedImageFromDataUrl(body?.imageDataUrl, "stg");
    if (!saved.imageUrl) {
      res.status(400).json({ error: saved.error || "Imagem inválida." });
      return;
    }

    const caption =
      typeof body?.caption === "string" ? body.caption.trim().slice(0, 140) : "";

    const current = studioState.appointments[targetIndex];
    const key = String(stageIndex);
    const existingForStage = current.stagePhotos?.[key] ?? [];
    if (existingForStage.length >= 8) {
      deleteMediaFileIfLocal(saved.imageUrl);
      res.status(400).json({
        error: "Limite de 8 fotos por etapa atingido neste veículo.",
      });
      return;
    }

    const photo: ServerStagePhotoRecord = {
      id: `photo-${Date.now()}-${crypto.randomBytes(4).toString("hex")}`,
      stageIndex,
      imageUrl: saved.imageUrl,
      caption: caption || undefined,
      watermarked: true,
      createdAt: new Date().toISOString(),
    };

    const updated: ServerAppointmentRecord = {
      ...current,
      stagePhotos: {
        ...(current.stagePhotos ?? {}),
        [key]: [...existingForStage, photo],
      },
    };

    const nextAppointments = [...studioState.appointments];
    nextAppointments[targetIndex] = updated;
    persistStudioState({
      ...studioState,
      appointments: nextAppointments,
    });

    res.status(201).json({ appointment: updated, photo });
  });

  // Admin-only: delete stage photo from a specific vehicle
  app.delete(
    "/api/appointments/:id/stage-photos/:photoId",
    requireAdmin,
    (req, res) => {
      const { id, photoId } = req.params;
      const targetIndex = studioState.appointments.findIndex(
        (item) => item.id === id
      );
      if (targetIndex === -1) {
        res.status(404).json({ error: "Agendamento não encontrado." });
        return;
      }

      const current = studioState.appointments[targetIndex];
      const currentPhotos = current.stagePhotos ?? {};
      let removedUrl: string | undefined;
      const nextPhotos: Record<string, ServerStagePhotoRecord[]> = {};

      for (const [k, list] of Object.entries(currentPhotos)) {
        const filtered = list.filter((p) => {
          if (p.id === photoId) {
            removedUrl = p.imageUrl;
            return false;
          }
          return true;
        });
        if (filtered.length > 0) {
          nextPhotos[k] = filtered;
        }
      }

      if (!removedUrl) {
        res.status(404).json({ error: "Foto não encontrada." });
        return;
      }

      deleteMediaFileIfLocal(removedUrl);
      const updated: ServerAppointmentRecord = {
        ...current,
        stagePhotos: nextPhotos,
      };
      const nextAppointments = [...studioState.appointments];
      nextAppointments[targetIndex] = updated;
      persistStudioState({
        ...studioState,
        appointments: nextAppointments,
      });

      res.json({ appointment: updated });
    }
  );

  // Admin-only: dispatch WhatsApp stage update (Cloud API when configured, or tracked wa.me deep link)
  app.post("/api/appointments/:id/whatsapp-stage", requireAdmin, async (req, res) => {
    const id = req.params.id;
    const targetIndex = studioState.appointments.findIndex(
      (item) => item.id === id
    );
    if (targetIndex === -1) {
      res.status(404).json({ error: "Agendamento não encontrado." });
      return;
    }

    const body = req.body as { stageIndex?: unknown };
    const current = studioState.appointments[targetIndex];
    const stageIndex =
      typeof body?.stageIndex === "number" &&
      Number.isInteger(body.stageIndex) &&
      body.stageIndex >= 0 &&
      body.stageIndex <= 3
        ? body.stageIndex
        : current.stageIndex;

    const rawDigits = current.phone.replace(/\D/g, "");
    const waDigits =
      rawDigits.startsWith("55") && rawDigits.length >= 12
        ? rawDigits
        : rawDigits.length >= 10
        ? `55${rawDigits.slice(0, 11)}`
        : "";
    if (!waDigits) {
      res.status(400).json({ error: "Telefone do cliente inválido para WhatsApp." });
      return;
    }

    const forwardedHost = req.get("x-forwarded-host") || req.get("host");
    const proto = req.get("x-forwarded-proto") || req.protocol || "https";
    const origin = (
      process.env.APP_URL && process.env.APP_URL !== "MY_APP_URL"
        ? process.env.APP_URL
        : forwardedHost
        ? `${proto}://${forwardedHost}`
        : "http://localhost:3000"
    ).replace(/\/+$/, "");

    const key = String(stageIndex);
    const stagePhotos = current.stagePhotos?.[key] ?? [];
    const stageName = STAGE_LABEL_BY_INDEX[stageIndex] ?? STAGE_LABEL_BY_INDEX[0];
    const latestCaption =
      [...stagePhotos]
        .reverse()
        .find((photo) => Boolean(photo.caption?.trim()))
        ?.caption?.trim() ?? "";

    const messageLines = [
      `Olá, ${current.clientName}! Aqui é a Excllusive Embelezamento Automotivo.`,
      ``,
      `Atualização exclusiva do seu veículo ${current.vehicleModel} (Placa ${current.plate}) — Protocolo ${current.protocol}:`,
      `Serviço: ${current.serviceName}`,
      `Etapa ${stageIndex + 1} de ${STAGE_LABEL_BY_INDEX.length}: ${stageName}`,
    ];
    if (latestCaption) {
      messageLines.push(`Observação da etapa: ${latestCaption}`);
    }
    messageLines.push(
      ``,
      `Nosso site: ${origin}`,
      ``,
      `Excllusive · Seu carro novo de novo.`
    );
    const messageText = messageLines.join("\n");

    let deliveryMode: "cloud_api" | "whatsapp_link" = "whatsapp_link";
    const waToken = process.env.WHATSAPP_ACCESS_TOKEN?.trim();
    const waPhoneId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();

    if (waToken && waPhoneId) {
      try {
        if (stagePhotos.length > 0) {
          let sentAnyImage = false;
          for (let idx = 0; idx < stagePhotos.length; idx += 1) {
            const photo = stagePhotos[idx];
            const filename = path.basename(photo.imageUrl.split("?")[0]);
            if (!MEDIA_FILENAME_REGEX.test(filename)) continue;
            const resolvedPath = path.resolve(UPLOADS_DIR, filename);
            if (
              !resolvedPath.startsWith(UPLOADS_DIR + path.sep) ||
              !fs.existsSync(resolvedPath)
            ) {
              continue;
            }
            const ext = path.extname(filename).toLowerCase();
            const mimeType =
              ext === ".png"
                ? "image/png"
                : ext === ".webp"
                ? "image/webp"
                : "image/jpeg";
            const fileBuffer = fs.readFileSync(resolvedPath);
            const form = new FormData();
            form.append("messaging_product", "whatsapp");
            form.append(
              "file",
              new Blob([fileBuffer], { type: mimeType }),
              filename
            );
            const mediaUploadRes = await fetch(
              `https://graph.facebook.com/v21.0/${encodeURIComponent(
                waPhoneId
              )}/media`,
              {
                method: "POST",
                headers: {
                  Authorization: `Bearer ${waToken}`,
                },
                body: form,
              }
            );
            if (!mediaUploadRes.ok) continue;
            const mediaJson = (await mediaUploadRes.json()) as { id?: string };
            if (!mediaJson.id) continue;

            const caption =
              idx === 0
                ? messageText
                : photo.caption?.trim() ||
                  `${current.vehicleModel} · Etapa ${stageIndex + 1} (${stageName})`;

            const imgSendRes = await fetch(
              `https://graph.facebook.com/v21.0/${encodeURIComponent(
                waPhoneId
              )}/messages`,
              {
                method: "POST",
                headers: {
                  Authorization: `Bearer ${waToken}`,
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({
                  messaging_product: "whatsapp",
                  to: waDigits,
                  type: "image",
                  image: {
                    id: mediaJson.id,
                    caption,
                  },
                }),
              }
            );
            if (imgSendRes.ok) {
              sentAnyImage = true;
            }
          }
          if (sentAnyImage) {
            deliveryMode = "cloud_api";
          }
        } else {
          const graphRes = await fetch(
            `https://graph.facebook.com/v21.0/${encodeURIComponent(
              waPhoneId
            )}/messages`,
            {
              method: "POST",
              headers: {
                Authorization: `Bearer ${waToken}`,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                messaging_product: "whatsapp",
                to: waDigits,
                type: "text",
                text: { body: messageText, preview_url: false },
              }),
            }
          );
          if (graphRes.ok) {
            deliveryMode = "cloud_api";
          }
        }
      } catch {
        // Fallback to whatsapp_link cleanly when Cloud API endpoint is unreachable
      }
    }

    const nowIso = new Date().toISOString();
    const updatedPhotosForStage = stagePhotos.map((p) => ({
      ...p,
      whatsappNotifiedAt: nowIso,
    }));
    const updated: ServerAppointmentRecord = {
      ...current,
      stagePhotos: {
        ...(current.stagePhotos ?? {}),
        [key]: updatedPhotosForStage,
      },
    };
    const nextAppointments = [...studioState.appointments];
    nextAppointments[targetIndex] = updated;
    persistStudioState({
      ...studioState,
      appointments: nextAppointments,
    });

    const whatsappUrl = `https://wa.me/${waDigits}?text=${encodeURIComponent(messageText)}`;
    res.json({
      appointment: updated,
      deliveryMode,
      whatsappUrl,
      message: messageText,
      stagePhotoUrls: stagePhotos.map((p) => p.imageUrl),
    });
  });

  // Admin-only: dispatch WhatsApp post-care reminder or return booking
  app.post(
    "/api/appointments/:id/whatsapp-maintenance",
    requireAdmin,
    async (req, res) => {
      const id = req.params.id;
      const targetIndex = studioState.appointments.findIndex(
        (item) => item.id === id
      );
      if (targetIndex === -1) {
        res.status(404).json({ error: "Agendamento não encontrado." });
        return;
      }

      const current = studioState.appointments[targetIndex];
      const rawDigits = current.phone.replace(/\D/g, "");
      const waDigits =
        rawDigits.startsWith("55") && rawDigits.length >= 12
          ? rawDigits
          : rawDigits.length >= 10
          ? `55${rawDigits.slice(0, 11)}`
          : "";
      if (!waDigits) {
        res
          .status(400)
          .json({ error: "Telefone do cliente inválido para WhatsApp." });
        return;
      }

      const body = req.body as {
        reminderType?: unknown;
        scheduledDate?: unknown;
        scheduledTimeSlot?: unknown;
      };
      const validTypes = new Set([
        "inspecao_15_20d",
        "manutencao_3m",
        "manutencao_6m",
        "agendamento_retorno",
        "oferta_prevencao",
      ]);
      const reminderType =
        typeof body?.reminderType === "string" &&
        validTypes.has(body.reminderType)
          ? (body.reminderType as
              | ServerMaintenanceMilestoneKind
              | "agendamento_retorno"
              | "oferta_prevencao")
          : "inspecao_15_20d";

      const scheduledDate =
        typeof body?.scheduledDate === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(body.scheduledDate)
          ? body.scheduledDate
          : undefined;
      const scheduledTimeSlot =
        typeof body?.scheduledTimeSlot === "string" &&
        VALID_TIME_SLOTS.has(body.scheduledTimeSlot)
          ? body.scheduledTimeSlot
          : undefined;

      const forwardedHost = req.get("x-forwarded-host") || req.get("host");
      const proto = req.get("x-forwarded-proto") || req.protocol || "https";
      const origin = (
        process.env.APP_URL && process.env.APP_URL !== "MY_APP_URL"
          ? process.env.APP_URL
          : forwardedHost
          ? `${proto}://${forwardedHost}`
          : "http://localhost:3000"
      ).replace(/\/+$/, "");

      const deliveredDate = current.deliveredDate || current.date;
      const plan =
        ensureServerMaintenancePlan(current, deliveredDate) ?? undefined;
      const insp = plan?.milestones.find((m) => m.kind === "inspecao_15_20d");
      const m3 = plan?.milestones.find((m) => m.kind === "manutencao_3m");
      const m6 = plan?.milestones.find((m) => m.kind === "manutencao_6m");
      const price3m = getServerThreeMonthPrice(current.vehicleSize);

      const headerLines = [
        `Olá, ${current.clientName}! Aqui é a Excllusive Embelezamento Automotivo.`,
        ``,
        `Atualização exclusiva do seu veículo ${current.vehicleModel} (Placa ${current.plate}) — Protocolo ${current.protocol}:`,
        `Serviço realizado: ${current.serviceName}`,
      ];

      const bodyLines: string[] = [];
      if (reminderType === "inspecao_15_20d") {
        const startBr = insp
          ? formatServerIsoDatePtBr(insp.dueDate)
          : "em 15 dias";
        const endBr = insp?.windowEndDate
          ? formatServerIsoDatePtBr(insp.windowEndDate)
          : "20 dias";
        bodyLines.push(
          `Lembrete obrigatório da sua Inspeção de Garantia (15 a 20 dias após a entrega): janela entre ${startBr} e ${endBr}.`,
          `Valor desta primeira inspeção: Gratuita (sem custo para você).`,
          `Vamos confirmar o melhor dia e horário para o retorno do seu carro no estúdio?`
        );
      } else if (reminderType === "manutencao_3m") {
        const dueBr = m3 ? formatServerIsoDatePtBr(m3.dueDate) : "em 3 meses";
        bodyLines.push(
          `Lembrete da Manutenção Preventiva de 3 Meses após a inspeção (prevista para ${dueBr}).`,
          `Valor exclusivo da manutenção de 3 meses: ${price3m.priceLabel}.`,
          `Esse cuidado mantém a hidrofobia, brilho e durabilidade da proteção contra sol e maresia.`
        );
      } else if (reminderType === "manutencao_6m") {
        const dueBr = m6 ? formatServerIsoDatePtBr(m6.dueDate) : "em 6 meses";
        bodyLines.push(
          `Lembrete da Manutenção & Revisão de 6 Meses após a inspeção (prevista para ${dueBr}).`,
          `Recomendamos agendar o retorno do veículo para descontaminação técnica e reforço da camada protetora.`
        );
      } else if (reminderType === "agendamento_retorno") {
        const targetDate = scheduledDate || insp?.scheduledDate || insp?.dueDate;
        const dateBr = targetDate
          ? formatServerIsoDatePtBr(targetDate)
          : "data a confirmar";
        const slot = scheduledTimeSlot || insp?.scheduledTimeSlot;
        const slotLabel = slot ? ` às ${slot}` : "";
        bodyLines.push(
          `Agendamento de Retorno Pós-Serviço reservado para ${dateBr}${slotLabel}.`,
          `Primeira inspeção (15 a 20 dias): Gratuita · Manutenção 3 meses: ${price3m.priceLabel}.`,
          `Responda esta mensagem para confirmar sua presença no estúdio.`
        );
      } else {
        bodyLines.push(
          `Identificamos que já faz um tempo desde o último cuidado do seu ${current.vehicleModel}.`,
          `Temos condições especiais de prevenção e manutenção para manter o brilho e a proteção da pintura sempre em dia.`
        );
      }

      const messageText = [
        ...headerLines,
        ``,
        ...bodyLines,
        ``,
        `Nosso site: ${origin}`,
        ``,
        `Excllusive · Seu carro novo de novo.`,
      ].join("\n");

      let deliveryMode: "cloud_api" | "whatsapp_link" = "whatsapp_link";
      const waToken = process.env.WHATSAPP_ACCESS_TOKEN?.trim();
      const waPhoneId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
      if (waToken && waPhoneId) {
        try {
          const graphRes = await fetch(
            `https://graph.facebook.com/v21.0/${encodeURIComponent(
              waPhoneId
            )}/messages`,
            {
              method: "POST",
              headers: {
                Authorization: `Bearer ${waToken}`,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                messaging_product: "whatsapp",
                to: waDigits,
                type: "text",
                text: { body: messageText, preview_url: false },
              }),
            }
          );
          if (graphRes.ok) {
            deliveryMode = "cloud_api";
          }
        } catch {
          // Fallback to whatsapp_link cleanly
        }
      }

      const nowIso = new Date().toISOString();
      const targetMilestoneKind: ServerMaintenanceMilestoneKind =
        reminderType === "manutencao_3m" || reminderType === "manutencao_6m"
          ? reminderType
          : "inspecao_15_20d";

      const nextPlan = plan
        ? {
            ...plan,
            milestones: plan.milestones.map((m) => {
              if (m.kind !== targetMilestoneKind) return m;
              const nextStatus: ServerMaintenanceMilestoneStatus =
                reminderType === "agendamento_retorno" && scheduledDate
                  ? "Agendado"
                  : m.status === "Pendente"
                  ? "Lembrete Enviado"
                  : m.status;
              return {
                ...m,
                status: nextStatus,
                scheduledDate: scheduledDate ?? m.scheduledDate,
                scheduledTimeSlot: scheduledTimeSlot ?? m.scheduledTimeSlot,
                lastReminderSentAt: nowIso,
              };
            }),
          }
        : undefined;

      const updated: ServerAppointmentRecord = {
        ...current,
        deliveredDate: nextPlan ? deliveredDate : current.deliveredDate,
        maintenancePlan: nextPlan,
      };
      const nextAppointments = [...studioState.appointments];
      nextAppointments[targetIndex] = updated;
      persistStudioState({
        ...studioState,
        appointments: nextAppointments,
      });

      const whatsappUrl = `https://wa.me/${waDigits}?text=${encodeURIComponent(
        messageText
      )}`;
      res.json({
        appointment: updated,
        deliveryMode,
        whatsappUrl,
        message: messageText,
        occupiedByDate: computeOccupiedSlotsByDate(nextAppointments),
      });
    }
  );

  // Public Before & After Gallery divided by service sector
  app.get("/api/gallery", (_req, res) => {
    res.json({ items: studioState.beforeAfterGallery });
  });

  // Admin-only: add Before & After showcase entry under a service sector
  app.post("/api/gallery", requireAdmin, (req, res) => {
    const body = req.body as {
      serviceId?: unknown;
      title?: unknown;
      vehicleModel?: unknown;
      summary?: unknown;
      beforeImageDataUrl?: unknown;
      afterImageDataUrl?: unknown;
    };

    const serviceId = body?.serviceId;
    if (typeof serviceId !== "string" || !(serviceId in SERVICE_NAMES)) {
      res.status(400).json({ error: "Setor de serviço inválido." });
      return;
    }

    const title = typeof body?.title === "string" ? body.title.trim() : "";
    const vehicleModel =
      typeof body?.vehicleModel === "string" ? body.vehicleModel.trim() : "";
    const summary =
      typeof body?.summary === "string" ? body.summary.trim() : "";

    if (title.length < 3 || title.length > 90) {
      res.status(400).json({ error: "Informe um título entre 3 e 90 caracteres." });
      return;
    }
    if (vehicleModel.length < 2 || vehicleModel.length > 70) {
      res.status(400).json({ error: "Informe o modelo do veículo." });
      return;
    }
    if (summary.length < 5 || summary.length > 260) {
      res.status(400).json({ error: "Informe uma descrição resumida do resultado." });
      return;
    }

    const savedBefore = saveValidatedImageFromDataUrl(
      body?.beforeImageDataUrl,
      "ba"
    );
    if (!savedBefore.imageUrl) {
      res.status(400).json({ error: savedBefore.error || "Foto de Antes inválida." });
      return;
    }
    const savedAfter = saveValidatedImageFromDataUrl(
      body?.afterImageDataUrl,
      "ba"
    );
    if (!savedAfter.imageUrl) {
      deleteMediaFileIfLocal(savedBefore.imageUrl);
      res.status(400).json({ error: savedAfter.error || "Foto de Depois inválida." });
      return;
    }

    const created: ServerBeforeAfterItem = {
      id: `ba-${Date.now()}-${crypto.randomBytes(4).toString("hex")}`,
      serviceId: serviceId as ServerServiceId,
      title,
      vehicleModel,
      summary,
      beforeImageUrl: savedBefore.imageUrl,
      afterImageUrl: savedAfter.imageUrl,
      watermarked: true,
      createdAt: new Date().toISOString(),
    };

    persistStudioState({
      ...studioState,
      beforeAfterGallery: [created, ...studioState.beforeAfterGallery],
    });

    res.status(201).json({ item: created });
  });

  // Admin-only: delete Before & After item
  app.delete("/api/gallery/:id", requireAdmin, (req, res) => {
    const id = req.params.id;
    const idx = studioState.beforeAfterGallery.findIndex((i) => i.id === id);
    if (idx === -1) {
      res.status(404).json({ error: "Registro da galeria não encontrado." });
      return;
    }

    const [removed] = studioState.beforeAfterGallery.splice(idx, 1);
    deleteMediaFileIfLocal(removed.beforeImageUrl);
    deleteMediaFileIfLocal(removed.afterImageUrl);

    persistStudioState({
      ...studioState,
      beforeAfterGallery: [...studioState.beforeAfterGallery],
    });

    res.json({ ok: true });
  });

  // Public customer reviews & service feedback
  app.get("/api/reviews", (_req, res) => {
    res.json({ reviews: studioState.reviews });
  });

  app.post("/api/reviews", (req, res) => {
    const ipKey = req.ip || "unknown";
    if (isRateLimitedMap(reviewRateAttempts, ipKey, 8)) {
      res.status(429).json({
        error: "Muitas avaliações enviadas em seguida. Aguarde alguns minutos.",
      });
      return;
    }

    const body = req.body as {
      clientName?: unknown;
      vehicleModel?: unknown;
      serviceId?: unknown;
      rating?: unknown;
      message?: unknown;
    };

    const clientName =
      typeof body?.clientName === "string" ? body.clientName.trim() : "";
    const vehicleModel =
      typeof body?.vehicleModel === "string" ? body.vehicleModel.trim() : "";
    const serviceId = body?.serviceId;
    const rating =
      typeof body?.rating === "number" ? Math.trunc(body.rating) : 0;
    const message =
      typeof body?.message === "string" ? body.message.trim() : "";

    if (clientName.length < 2 || clientName.length > 80) {
      res.status(400).json({ error: "Informe seu nome (mínimo 2 caracteres)." });
      return;
    }
    if (vehicleModel.length < 2 || vehicleModel.length > 60) {
      res.status(400).json({ error: "Informe o modelo do veículo." });
      return;
    }
    if (typeof serviceId !== "string" || !(serviceId in SERVICE_NAMES)) {
      res.status(400).json({ error: "Serviço inválido." });
      return;
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      res.status(400).json({ error: "Nota deve ser de 1 a 5 estrelas." });
      return;
    }
    if (message.length < 8 || message.length > 500) {
      res.status(400).json({
        error: "Escreva sua mensagem com 8 a 500 caracteres.",
      });
      return;
    }

    recordFailedMapAttempt(reviewRateAttempts, ipKey);
    const sid = serviceId as ServerServiceId;
    const created: ServerReviewRecord = {
      id: `rev-${Date.now()}-${crypto.randomBytes(4).toString("hex")}`,
      clientName,
      vehicleModel,
      serviceId: sid,
      serviceName: SERVICE_NAMES[sid],
      rating,
      message,
      createdAt: new Date().toISOString(),
    };

    persistStudioState({
      ...studioState,
      reviews: [created, ...studioState.reviews],
    });

    res.status(201).json({ review: created });
  });

  app.delete("/api/reviews/:id", requireAdmin, (req, res) => {
    const id = req.params.id;
    const idx = studioState.reviews.findIndex((r) => r.id === id);
    if (idx === -1) {
      res.status(404).json({ error: "Avaliação não encontrada." });
      return;
    }
    const nextReviews = studioState.reviews.filter((r) => r.id !== id);
    persistStudioState({
      ...studioState,
      reviews: nextReviews,
    });
    res.json({ ok: true });
  });

  app.post("/api/chat", async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
      res.status(503).json({
        error:
          "O assistente inteligente está temporariamente indisponível porque a chave de API do Gemini não está configurada no servidor.",
      });
      return;
    }

    const body = req.body as {
      message?: unknown;
      history?: unknown;
    };

    const message =
      typeof body?.message === "string" ? body.message.trim() : "";

    if (!message) {
      res.status(400).json({
        error: "Por favor, digite uma dúvida antes de enviar.",
      });
      return;
    }

    if (message.length > 1000) {
      res.status(400).json({
        error: "Sua mensagem excedeu o limite de 1000 caracteres.",
      });
      return;
    }

    const rawHistory = Array.isArray(body?.history) ? body.history : [];
    const safeHistory: ChatMessageInput[] = rawHistory
      .filter(
        (item): item is ChatMessageInput =>
          typeof item === "object" &&
          item !== null &&
          (item.role === "user" || item.role === "assistant") &&
          typeof item.content === "string" &&
          item.content.trim().length > 0
      )
      .slice(-8);

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });

      const conversationText = [
        ...safeHistory.map((msg) =>
          msg.role === "user"
            ? `Cliente: ${msg.content}`
            : `Especialista Excllusive: ${msg.content}`
        ),
        `Cliente: ${message}`,
      ].join("\n\n");

      const reply = await generateReplyWithRetry(
        ai,
        conversationText,
        buildSystemInstruction(studioState.servicePrices)
      );
      if (!reply) {
        res.status(502).json({
          error:
            "Não foi possível gerar uma resposta agora. Tente reformular sua pergunta.",
        });
        return;
      }

      res.json({ reply });
    } catch (error: unknown) {
      const errMessage =
        error instanceof Error ? error.message : "Erro desconhecido no servidor";
      console.error("Erro no endpoint /api/chat:", errMessage);

      const status =
        errMessage.includes("429") || errMessage.includes("RESOURCE_EXHAUSTED")
          ? 429
          : 500;

      res.status(status).json({
        error:
          status === 429
            ? "Muitas solicitações no momento. Aguarde alguns segundos e tente novamente."
            : "Não foi possível consultar o assistente agora. Verifique a conexão ou tente novamente em instantes.",
      });
    }
  });

  app.get("/api/health", (_req, res) => {
    res.status(200).json({ ok: true });
  });

  const distDir = path.resolve(__dirname, "dist");
  const hasBuiltDist = fs.existsSync(path.join(distDir, "index.html"));
  const useViteDevMiddleware =
    process.env.NODE_ENV === "development" ||
    (process.env.NODE_ENV !== "production" && !hasBuiltDist);

  if (useViteDevMiddleware) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      const indexFile = path.join(distDir, "index.html");
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send("Aplicação não compilada.");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(
      `Excllusive Embelezamento Automotivo servidor rodando na porta ${PORT}`
    );
  });
}

createServer();

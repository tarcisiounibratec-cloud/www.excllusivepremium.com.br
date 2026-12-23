import {
  AppointmentRecord,
  AppointmentStatus,
  DEFAULT_SERVICE_PRICING,
  SERVICES_CATALOG,
  SERVICE_STAGES,
  ServiceId,
  ServicePricingMap,
  TIME_SLOTS,
  VehicleSize,
} from "../data/studioData";

export type OccupiedSlotsByDate = Record<string, string[]>;

export interface BookingFormInput {
  clientName: string;
  phone: string;
  vehicleModel: string;
  plate: string;
  vehicleSize: VehicleSize;
  serviceId: ServiceId;
  date: string;
  timeSlot: string;
  notes?: string;
}

export interface ValidationErrors {
  clientName?: string;
  phone?: string;
  vehicleModel?: string;
  plate?: string;
  date?: string;
  timeSlot?: string;
  serviceId?: string;
}

export function normalizePlate(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 7);
}

export function isValidPlate(raw: string): boolean {
  const plate = normalizePlate(raw);
  // Accepts traditional Brazilian (ABC1234) or Mercosul (ABC1D23)
  return /^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/.test(plate);
}

export function isValidPhone(raw: string): boolean {
  const digits = raw.replace(/\D/g, "");
  return digits.length >= 10 && digits.length <= 11;
}

export function normalizeProtocol(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9-]/g, "").trim();
}

export function isValidProtocol(raw: string): boolean {
  return /^EXC-\d{4}-\d{4,}$/.test(normalizeProtocol(raw));
}

export function formatPhoneInput(raw: string): string {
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

export function calculateServiceEstimate(
  serviceId: ServiceId,
  vehicleSize: VehicleSize,
  pricingMap: ServicePricingMap = DEFAULT_SERVICE_PRICING
): {
  serviceName: string;
  durationLabel: string;
  priceLabel: string;
  minPrice: number;
  maxPrice: number;
} {
  const service = SERVICES_CATALOG.find((item) => item.id === serviceId);
  if (!service) {
    throw new Error(`Serviço inválido: ${serviceId}`);
  }
  const pricing =
    pricingMap[serviceId]?.[vehicleSize] ?? service.prices[vehicleSize];
  return {
    serviceName: service.name,
    durationLabel: service.durationLabel,
    priceLabel: pricing.label,
    minPrice: pricing.min,
    maxPrice: pricing.max,
  };
}

export function validateBookingInput(
  input: BookingFormInput,
  referenceDateIso?: string
): ValidationErrors {
  const errors: ValidationErrors = {};

  if (!input.clientName || input.clientName.trim().length < 3) {
    errors.clientName = "Informe seu nome completo (mínimo 3 caracteres).";
  }

  if (!isValidPhone(input.phone)) {
    errors.phone = "Informe um WhatsApp ou telefone válido com DDD.";
  }

  if (!input.vehicleModel || input.vehicleModel.trim().length < 2) {
    errors.vehicleModel = "Informe a marca e modelo do veículo.";
  }

  if (!isValidPlate(input.plate)) {
    errors.plate = "Placa inválida. Use o padrão ABC1234 ou Mercosul ABC1D23.";
  }

  if (!SERVICES_CATALOG.some((s) => s.id === input.serviceId)) {
    errors.serviceId = "Selecione um serviço válido.";
  }

  if (!input.date || !/^\d{4}-\d{2}-\d{2}$/.test(input.date)) {
    errors.date = "Escolha uma data válida para o atendimento.";
  } else if (referenceDateIso) {
    const todayIso = referenceDateIso.slice(0, 10);
    if (input.date < todayIso) {
      errors.date = "A data não pode ser anterior a hoje.";
    }
  }

  if (!input.timeSlot || input.timeSlot.trim().length === 0) {
    errors.timeSlot = "Selecione um horário disponível.";
  }

  return errors;
}

export function generateProtocolCode(sequenceNumber: number): string {
  const padded = String(Math.max(1, sequenceNumber)).padStart(4, "0");
  return `EXC-2026-${padded}`;
}

export function createAppointmentRecord(
  input: BookingFormInput,
  existingRecords: AppointmentRecord[],
  nowIso: string = new Date().toISOString()
): AppointmentRecord {
  const estimate = calculateServiceEstimate(input.serviceId, input.vehicleSize);
  const nextNumber = 105 + existingRecords.length;
  const protocol = generateProtocolCode(nextNumber);

  return {
    id: `apt-${Date.now()}-${nextNumber}`,
    protocol,
    clientName: input.clientName.trim(),
    phone: formatPhoneInput(input.phone),
    vehicleModel: input.vehicleModel.trim(),
    plate: normalizePlate(input.plate),
    vehicleSize: input.vehicleSize,
    serviceId: input.serviceId,
    serviceName: estimate.serviceName,
    date: input.date,
    timeSlot: input.timeSlot,
    estimatedPriceLabel: estimate.priceLabel,
    status: "Agendado",
    stageIndex: 0,
    notes: input.notes?.trim() || undefined,
    createdAt: nowIso,
  };
}

export function filterAppointments(
  records: AppointmentRecord[],
  searchQuery: string,
  statusFilter: AppointmentStatus | "Todos"
): AppointmentRecord[] {
  const query = searchQuery.trim().toLowerCase();
  const normalizedQueryPlate = query.replace(/[^a-z0-9]/g, "");

  return records.filter((record) => {
    const matchesStatus =
      statusFilter === "Todos" || record.status === statusFilter;
    if (!matchesStatus) return false;

    if (!query) return true;

    return (
      record.protocol.toLowerCase().includes(query) ||
      record.clientName.toLowerCase().includes(query) ||
      record.vehicleModel.toLowerCase().includes(query) ||
      record.serviceName.toLowerCase().includes(query) ||
      (normalizedQueryPlate.length > 0 &&
        record.plate.toLowerCase().includes(normalizedQueryPlate))
    );
  });
}

export function advanceAppointmentStage(
  record: AppointmentRecord
): AppointmentRecord {
  if (record.status === "Cancelado" || record.status === "Concluído") {
    return record;
  }

  const maxStage = SERVICE_STAGES.length - 1;
  const nextStage = Math.min(maxStage, record.stageIndex + 1);
  const nextStatus: AppointmentStatus =
    nextStage >= maxStage ? "Concluído" : "Em Execução";

  return {
    ...record,
    stageIndex: nextStage,
    status: nextStatus,
  };
}

export function cancelAppointment(
  record: AppointmentRecord
): AppointmentRecord {
  if (record.status === "Concluído" || record.status === "Cancelado") {
    return record;
  }
  return {
    ...record,
    status: "Cancelado",
  };
}

export function setAppointmentStage(
  record: AppointmentRecord,
  stageIndex: number,
  explicitStatus?: AppointmentStatus
): AppointmentRecord {
  const maxStage = SERVICE_STAGES.length - 1;
  const clampedStage = Math.max(0, Math.min(maxStage, Math.trunc(stageIndex)));

  if (explicitStatus === "Cancelado") {
    return {
      ...record,
      status: "Cancelado",
    };
  }

  if (explicitStatus === "Concluído") {
    return {
      ...record,
      stageIndex: maxStage,
      status: "Concluído",
    };
  }

  if (explicitStatus === "Agendado") {
    return {
      ...record,
      stageIndex: 0,
      status: "Agendado",
    };
  }

  if (explicitStatus === "Em Execução") {
    const activeStage =
      clampedStage === 0 || clampedStage >= maxStage ? 1 : clampedStage;
    return {
      ...record,
      stageIndex: activeStage,
      status: "Em Execução",
    };
  }

  const derivedStatus: AppointmentStatus =
    clampedStage >= maxStage
      ? "Concluído"
      : clampedStage === 0
      ? "Agendado"
      : "Em Execução";

  return {
    ...record,
    stageIndex: clampedStage,
    status: derivedStatus,
  };
}

export function buildOccupiedSlotsMap(
  appointments: ReadonlyArray<
    Pick<AppointmentRecord, "date" | "timeSlot" | "status">
  >,
  allSlots: readonly string[] = TIME_SLOTS
): OccupiedSlotsByDate {
  const slotOrder = new Map(allSlots.map((slot, idx) => [slot, idx]));
  const map: OccupiedSlotsByDate = {};

  for (const item of appointments) {
    if (item.status === "Cancelado") continue;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(item.date)) continue;
    if (!slotOrder.has(item.timeSlot)) continue;

    const current = map[item.date] ?? [];
    if (!current.includes(item.timeSlot)) {
      current.push(item.timeSlot);
      current.sort(
        (a, b) => (slotOrder.get(a) ?? 99) - (slotOrder.get(b) ?? 99)
      );
      map[item.date] = current;
    }
  }

  return map;
}

export function getAvailableSlotsForDate(
  occupiedByDate: OccupiedSlotsByDate,
  date: string,
  allSlots: readonly string[] = TIME_SLOTS
): string[] {
  const taken = new Set(occupiedByDate[date] ?? []);
  return allSlots.filter((slot) => !taken.has(slot));
}

export function isSlotAvailable(
  occupiedByDate: OccupiedSlotsByDate,
  date: string,
  timeSlot: string
): boolean {
  const taken = occupiedByDate[date] ?? [];
  return !taken.includes(timeSlot);
}

export function addDaysToIsoDate(dateIso: string, daysToAdd: number): string {
  const match = dateIso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return dateIso;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utc = new Date(Date.UTC(year, month - 1, day + daysToAdd));
  const y = utc.getUTCFullYear();
  const m = String(utc.getUTCMonth() + 1).padStart(2, "0");
  const d = String(utc.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatIsoDatePtBr(dateIso: string): string {
  const match = dateIso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return dateIso;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export interface NearestScheduleSuggestion {
  date: string;
  timeSlot: string;
  jumpedFromFullDate: boolean;
  freeSlotsCount: number;
}

export function findNearestAvailableSchedule(
  occupiedByDate: OccupiedSlotsByDate,
  startDateIso: string,
  minDateIso?: string,
  allSlots: readonly string[] = TIME_SLOTS,
  maxSearchDays = 120
): NearestScheduleSuggestion | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDateIso)) {
    return null;
  }

  const effectiveStart =
    minDateIso &&
    /^\d{4}-\d{2}-\d{2}$/.test(minDateIso) &&
    startDateIso < minDateIso
      ? minDateIso
      : startDateIso;

  for (let offset = 0; offset <= maxSearchDays; offset += 1) {
    const candidateDate = addDaysToIsoDate(effectiveStart, offset);
    const freeSlots = getAvailableSlotsForDate(
      occupiedByDate,
      candidateDate,
      allSlots
    );
    if (freeSlots.length > 0) {
      return {
        date: candidateDate,
        timeSlot: freeSlots[0],
        jumpedFromFullDate: candidateDate !== effectiveStart,
        freeSlotsCount: freeSlots.length,
      };
    }
  }

  return null;
}



import { FormEvent, useEffect, useState } from "react";
import {
  CalendarCheck,
  Camera,
  Car,
  CheckCircle2,
  Clock,
  Expand,
  Lock,
  MessageCircle,
  Search,
  Shield,
  Wrench,
  X,
  XCircle,
} from "lucide-react";
import {
  AppointmentRecord,
  AppointmentStatus,
  SERVICES_CATALOG,
  SERVICE_STAGES,
  STUDIO_INFO,
  ServiceId,
  ServicePricingMap,
  TIME_SLOTS,
  VehicleSize,
} from "../data/studioData";
import {
  buildDefaultMaintenancePlan,
  getThreeMonthMaintenancePrice,
  isPostCareEligibleService,
} from "../utils/maintenance";
import {
  BookingFormInput,
  OccupiedSlotsByDate,
  ValidationErrors,
  calculateServiceEstimate,
  findNearestAvailableSchedule,
  formatIsoDatePtBr,
  formatPhoneInput,
  getAvailableSlotsForDate,
  normalizePlate,
  normalizeProtocol,
  validateBookingInput,
} from "../utils/booking";

interface BookingAndHistorySectionProps {
  servicePricing: ServicePricingMap;
  occupiedByDate: OccupiedSlotsByDate;
  preselectedServiceId: ServiceId;
  preselectedVehicleSize: VehicleSize;
  trackedAppointment: AppointmentRecord | null;
  trackError: string | null;
  isTracking: boolean;
  isAdmin: boolean;
  mobileMode?: "book" | "track";
  onChangeMobileMode?: (mode: "book" | "track") => void;
  onCreateAppointment: (
    input: BookingFormInput
  ) => Promise<{
    ok: boolean;
    appointment?: AppointmentRecord;
    error?: string;
    suggestedDate?: string;
    suggestedTimeSlot?: string;
  }>;
  onTrackAppointment: (plate: string, protocol: string) => Promise<void>;
  onClearTrackedAppointment: () => void;
  onOpenAdminWorkspace: () => void;
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function StatusLabel({ status }: { status: AppointmentStatus }) {
  if (status === "Concluído") {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
        Concluído
      </span>
    );
  }
  if (status === "Em Execução") {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F5B800]">
        <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
        Em Execução
      </span>
    );
  }
  if (status === "Cancelado") {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-400">
        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
        Cancelado
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-200">
      <Clock className="h-3.5 w-3.5 text-[#F5B800]" aria-hidden="true" />
      Agendado
    </span>
  );
}

export function BookingAndHistorySection({
  servicePricing,
  occupiedByDate,
  preselectedServiceId,
  preselectedVehicleSize,
  trackedAppointment,
  trackError,
  isTracking,
  isAdmin,
  mobileMode,
  onChangeMobileMode,
  onCreateAppointment,
  onTrackAppointment,
  onClearTrackedAppointment,
  onOpenAdminWorkspace,
}: BookingAndHistorySectionProps) {
  const [internalMobileMode, setInternalMobileMode] = useState<"book" | "track">(
    "book"
  );
  const activeMobileMode = mobileMode ?? internalMobileMode;
  const setActiveMobileMode = onChangeMobileMode ?? setInternalMobileMode;

  const [serviceId, setServiceId] = useState<ServiceId>(preselectedServiceId);
  const [vehicleSize, setVehicleSize] = useState<VehicleSize>(
    preselectedVehicleSize
  );
  const [clientName, setClientName] = useState("");
  const [phone, setPhone] = useState("");
  const [vehicleModel, setVehicleModel] = useState("");
  const [plate, setPlate] = useState("");
  const [date, setDate] = useState(getTodayIso());
  const [timeSlot, setTimeSlot] = useState<string>(TIME_SLOTS[0]);
  const [autoDateNotice, setAutoDateNotice] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [bookingSubmitError, setBookingSubmitError] = useState<string | null>(
    null
  );
  const [isSubmittingBooking, setIsSubmittingBooking] = useState(false);
  const [createdBooking, setCreatedBooking] =
    useState<AppointmentRecord | null>(null);

  const [trackPlate, setTrackPlate] = useState("");
  const [trackProtocol, setTrackProtocol] = useState("");
  const [localTrackError, setLocalTrackError] = useState<string | null>(null);
  const [lightboxPhoto, setLightboxPhoto] = useState<{
    url: string;
    title: string;
    caption?: string;
  } | null>(null);

  useEffect(() => {
    setServiceId(preselectedServiceId);
  }, [preselectedServiceId]);

  useEffect(() => {
    setVehicleSize(preselectedVehicleSize);
  }, [preselectedVehicleSize]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const qPlate = normalizePlate(params.get("placa") || "");
    const qProtocol = normalizeProtocol(params.get("protocolo") || "");
    if (
      /^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/.test(qPlate) &&
      /^EXC-\d{4}-\d{4,}$/.test(qProtocol)
    ) {
      setTrackPlate(qPlate);
      setTrackProtocol(qProtocol);
      setActiveMobileMode("track");
      onTrackAppointment(qPlate, qProtocol);
    }
    // Run once on initial mount for WhatsApp direct tracking links
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!lightboxPhoto) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setLightboxPhoto(null);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxPhoto]);

  useEffect(() => {
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
    const todayIso = getTodayIso();
    const freeSlots = getAvailableSlotsForDate(occupiedByDate, date, TIME_SLOTS);
    if (freeSlots.length === 0) {
      const nearest = findNearestAvailableSchedule(
        occupiedByDate,
        date,
        todayIso,
        TIME_SLOTS
      );
      if (nearest && nearest.date !== date) {
        setAutoDateNotice(
          `O dia ${formatIsoDatePtBr(date)} atingiu o limite de 1 carro por horário e está lotado. Data atualizada automaticamente para ${formatIsoDatePtBr(nearest.date)} às ${nearest.timeSlot}.`
        );
        setDate(nearest.date);
        setTimeSlot(nearest.timeSlot);
      }
      return;
    }

    if (!freeSlots.includes(timeSlot)) {
      setTimeSlot(freeSlots[0]);
    }
  }, [occupiedByDate, date, timeSlot]);

  function handleDateChange(nextDate: string) {
    setBookingSubmitError(null);
    setErrors((prev) => ({ ...prev, date: undefined, timeSlot: undefined }));

    if (!nextDate || !/^\d{4}-\d{2}-\d{2}$/.test(nextDate)) {
      setDate(nextDate);
      setAutoDateNotice(null);
      return;
    }

    const todayIso = getTodayIso();
    if (nextDate < todayIso) {
      setDate(nextDate);
      setAutoDateNotice(null);
      return;
    }

    const freeSlots = getAvailableSlotsForDate(
      occupiedByDate,
      nextDate,
      TIME_SLOTS
    );
    if (freeSlots.length === 0) {
      const nearest = findNearestAvailableSchedule(
        occupiedByDate,
        nextDate,
        todayIso,
        TIME_SLOTS
      );
      if (nearest) {
        setDate(nearest.date);
        setTimeSlot(nearest.timeSlot);
        setAutoDateNotice(
          `O dia ${formatIsoDatePtBr(nextDate)} atingiu o limite de 1 carro por horário e está lotado. Atualizamos automaticamente para a data mais próxima possível: ${formatIsoDatePtBr(nearest.date)} às ${nearest.timeSlot}.`
        );
        return;
      }
    }

    setAutoDateNotice(null);
    setDate(nextDate);
    if (freeSlots.length > 0 && !freeSlots.includes(timeSlot)) {
      setTimeSlot(freeSlots[0]);
    }
  }

  const availableSlotsForDate = getAvailableSlotsForDate(
    occupiedByDate,
    date,
    TIME_SLOTS
  );

  const estimate = calculateServiceEstimate(
    serviceId,
    vehicleSize,
    servicePricing
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formValues: BookingFormInput = {
      clientName,
      phone,
      vehicleModel,
      plate,
      vehicleSize,
      serviceId,
      date,
      timeSlot,
      notes,
    };

    const validation = validateBookingInput(
      formValues,
      new Date().toISOString()
    );
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      setCreatedBooking(null);
      setBookingSubmitError(null);
      return;
    }

    setIsSubmittingBooking(true);
    setBookingSubmitError(null);
    const result = await onCreateAppointment(formValues);
    setIsSubmittingBooking(false);

    if (!result.ok || !result.appointment) {
      setBookingSubmitError(
        result.error || "Não foi possível confirmar o agendamento."
      );
      if (result.suggestedDate && result.suggestedTimeSlot) {
        setDate(result.suggestedDate);
        setTimeSlot(result.suggestedTimeSlot);
        setAutoDateNotice(
          `Agenda atualizada automaticamente para o próximo horário disponível: ${formatIsoDatePtBr(result.suggestedDate)} às ${result.suggestedTimeSlot}.`
        );
      }
      return;
    }

    setCreatedBooking(result.appointment);
    setTrackPlate(result.appointment.plate);
    setTrackProtocol(result.appointment.protocol);
    setLocalTrackError(null);
    setErrors({});
    setClientName("");
    setPhone("");
    setVehicleModel("");
    setPlate("");
    setNotes("");
  }

  async function handleTrackSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanPlate = normalizePlate(trackPlate);
    const cleanProtocol = normalizeProtocol(trackProtocol);

    if (!/^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/.test(cleanPlate)) {
      setLocalTrackError("Informe uma placa válida (ex: QSA4B21).");
      return;
    }
    if (!/^EXC-\d{4}-\d{4,}$/.test(cleanProtocol)) {
      setLocalTrackError(
        "Informe o código de protocolo completo (ex: EXC-2026-0104)."
      );
      return;
    }

    setLocalTrackError(null);
    await onTrackAppointment(cleanPlate, cleanProtocol);
  }

  const displayedTrackError = localTrackError || trackError;

  return (
    <section
      id="agendamento"
      className="scroll-mt-16 py-10 lg:py-20 border-b border-zinc-800/80 bg-[#09090B]"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs sm:text-sm font-medium text-[#F5B800]">
            Autoatendimento Completo
          </p>
          <h2
            className="mt-1.5 sm:mt-2 font-display text-2xl sm:text-4xl font-bold tracking-tight text-zinc-50"
            style={{ textWrap: "balance" }}
          >
            Agende seu serviço e acompanhe exclusivamente o seu carro
          </h2>
          <p className="mt-2 sm:mt-3 text-sm sm:text-base text-zinc-400">
            Reserve dia e horário no estúdio de João Pessoa ou acompanhe cada
            etapa apenas do seu veículo usando placa e protocolo.
          </p>
        </div>

        {/* Mobile Tab Switcher: eliminates scrolling past the full booking form to track a car */}
        <div
          role="tablist"
          aria-label="Alternar entre agendamento e acompanhamento do veículo"
          className="lg:hidden mt-5 grid grid-cols-2 gap-1.5 rounded-xl border border-zinc-800 bg-[#121216] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeMobileMode === "book"}
            onClick={() => setActiveMobileMode("book")}
            className={`min-h-[44px] rounded-lg px-3 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              activeMobileMode === "book"
                ? "bg-[#F5B800] text-zinc-950"
                : "text-zinc-300 hover:text-white"
            }`}
          >
            Agendar Serviço
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeMobileMode === "track"}
            onClick={() => setActiveMobileMode("track")}
            className={`min-h-[44px] rounded-lg px-3 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              activeMobileMode === "track"
                ? "bg-[#F5B800] text-zinc-950"
                : "text-zinc-300 hover:text-white"
            }`}
          >
            Acompanhar Meu Carro
          </button>
        </div>

        <div
          id="historico"
          className="scroll-mt-20 mt-5 lg:mt-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start"
        >
          {/* Direct Booking Form */}
          <div
            className={`${
              activeMobileMode === "book" ? "block" : "hidden lg:block"
            } lg:col-span-5 rounded-2xl border border-zinc-800 bg-[#101014] p-4 sm:p-7`}
          >
            <div className="flex items-center justify-between gap-3 border-b border-zinc-800 pb-4">
              <div>
                <h3 className="font-display text-lg sm:text-xl font-bold text-zinc-50">
                  Agendar Serviço
                </h3>
                <p className="mt-0.5 text-xs text-zinc-400">
                  Confirmação imediata com código de protocolo
                </p>
              </div>
              <CalendarCheck
                className="h-5 w-5 text-[#F5B800] shrink-0"
                aria-hidden="true"
              />
            </div>

            {createdBooking && (
              <div
                role="status"
                className="mt-4 rounded-xl border border-emerald-500/40 bg-emerald-950/30 p-4 text-sm text-emerald-200"
              >
                <p className="font-semibold text-emerald-300">
                  Agendamento confirmado com sucesso
                </p>
                <p className="mt-1 text-zinc-200">
                  Protocolo gerado:{" "}
                  <strong className="font-mono text-[#F5B800] tabular-nums">
                    {createdBooking.protocol}
                  </strong>{" "}
                  (Placa{" "}
                  <strong className="font-mono text-zinc-100">
                    {createdBooking.plate}
                  </strong>
                  ). Guarde estes dados para consultar o andamento do seu carro a
                  qualquer momento.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveMobileMode("track")}
                  className="lg:hidden mt-3 inline-flex min-h-[40px] items-center justify-center rounded-lg bg-[#F5B800] px-3.5 py-2 text-xs font-semibold text-zinc-950 hover:bg-[#FACC15] transition-colors cursor-pointer"
                >
                  Acompanhar Meu Veículo Agora
                </button>
              </div>
            )}

            {bookingSubmitError && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-rose-500/40 bg-rose-950/30 p-3.5 text-xs text-rose-200"
              >
                {bookingSubmitError}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="booking-service"
                  className="block text-xs font-medium text-zinc-300 mb-1.5"
                >
                  Serviço desejado
                </label>
                <select
                  id="booking-service"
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
                {errors.serviceId && (
                  <p className="mt-1 text-xs text-rose-400">
                    {errors.serviceId}
                  </p>
                )}
              </div>

              <div>
                <span className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Porte do veículo
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setVehicleSize("hatch_sedan")}
                    aria-pressed={vehicleSize === "hatch_sedan"}
                    className={`min-h-[42px] rounded-lg border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      vehicleSize === "hatch_sedan"
                        ? "border-[#F5B800] bg-[#1B180B] text-[#F5B800]"
                        : "border-zinc-700 bg-[#09090B] text-zinc-300 hover:border-zinc-600"
                    }`}
                  >
                    Hatch / Sedan
                  </button>
                  <button
                    type="button"
                    onClick={() => setVehicleSize("suv_picape")}
                    aria-pressed={vehicleSize === "suv_picape"}
                    className={`min-h-[42px] rounded-lg border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      vehicleSize === "suv_picape"
                        ? "border-[#F5B800] bg-[#1B180B] text-[#F5B800]"
                        : "border-zinc-700 bg-[#09090B] text-zinc-300 hover:border-zinc-600"
                    }`}
                  >
                    SUV / Picape
                  </button>
                </div>
              </div>

              <div className="rounded-lg border border-zinc-800 bg-[#0B0B0E] px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                <span className="text-zinc-400">
                  Prazo:{" "}
                  <strong className="text-zinc-200">
                    {estimate.durationLabel}
                  </strong>
                </span>
                <span
                  data-testid="booking-estimate-price"
                  className="font-mono font-semibold text-[#F5B800] tabular-nums"
                >
                  {estimate.priceLabel}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                <div>
                  <label
                    htmlFor="booking-name"
                    className="block text-xs font-medium text-zinc-300 mb-1.5"
                  >
                    Seu nome completo
                  </label>
                  <input
                    id="booking-name"
                    type="text"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="Ex: João Henrique"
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
                    htmlFor="booking-phone"
                    className="block text-xs font-medium text-zinc-300 mb-1.5"
                  >
                    WhatsApp / Telefone
                  </label>
                  <input
                    id="booking-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(formatPhoneInput(e.target.value))}
                    placeholder="(83) 99999-9999"
                    className="w-full min-h-[44px] rounded-lg border border-zinc-700 bg-[#09090B] px-3 py-2 text-sm font-mono tabular-nums text-zinc-100 placeholder:text-zinc-500 focus:border-[#F5B800] focus:outline-none"
                  />
                  {errors.phone && (
                    <p className="mt-1 text-xs text-rose-400">{errors.phone}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                <div>
                  <label
                    htmlFor="booking-model"
                    className="block text-xs font-medium text-zinc-300 mb-1.5"
                  >
                    Modelo do carro
                  </label>
                  <input
                    id="booking-model"
                    type="text"
                    value={vehicleModel}
                    onChange={(e) => setVehicleModel(e.target.value)}
                    placeholder="Ex: BYD Song Plus"
                    className="w-full min-h-[44px] rounded-lg border border-zinc-700 bg-[#09090B] px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-[#F5B800] focus:outline-none"
                  />
                  {errors.vehicleModel && (
                    <p className="mt-1 text-xs text-rose-400">
                      {errors.vehicleModel}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="booking-plate"
                    className="block text-xs font-medium text-zinc-300 mb-1.5"
                  >
                    Placa do veículo
                  </label>
                  <input
                    id="booking-plate"
                    type="text"
                    value={plate}
                    onChange={(e) => setPlate(normalizePlate(e.target.value))}
                    placeholder="ABC1D23"
                    maxLength={7}
                    className="w-full min-h-[44px] rounded-lg border border-zinc-700 bg-[#09090B] px-3 py-2 text-sm font-mono uppercase tabular-nums text-zinc-100 placeholder:text-zinc-500 focus:border-[#F5B800] focus:outline-none"
                  />
                  {errors.plate && (
                    <p className="mt-1 text-xs text-rose-400">{errors.plate}</p>
                  )}
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="grid grid-cols-2 gap-3 sm:gap-4">
                  <div>
                    <label
                      htmlFor="booking-date"
                      className="block text-xs font-medium text-zinc-300 mb-1.5"
                    >
                      Data preferida
                    </label>
                    <input
                      id="booking-date"
                      type="date"
                      min={getTodayIso()}
                      value={date}
                      onChange={(e) => handleDateChange(e.target.value)}
                      className="w-full min-h-[44px] rounded-lg border border-zinc-700 bg-[#09090B] px-2.5 sm:px-3 py-2 text-xs sm:text-sm font-mono tabular-nums text-zinc-100 focus:border-[#F5B800] focus:outline-none"
                    />
                    {errors.date && (
                      <p className="mt-1 text-xs text-rose-400">{errors.date}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="booking-time"
                      className="block text-xs font-medium text-zinc-300 mb-1.5"
                    >
                      Horário de entrada
                    </label>
                    <select
                      id="booking-time"
                      value={timeSlot}
                      onChange={(e) => setTimeSlot(e.target.value)}
                      className="w-full min-h-[44px] rounded-lg border border-zinc-700 bg-[#09090B] px-2.5 sm:px-3 py-2 text-xs sm:text-sm font-mono tabular-nums text-zinc-100 focus:border-[#F5B800] focus:outline-none"
                    >
                      {TIME_SLOTS.map((slot) => {
                        const occupied = !availableSlotsForDate.includes(slot);
                        return (
                          <option key={slot} value={slot} disabled={occupied}>
                            {occupied ? `${slot} · Ocupado` : slot}
                          </option>
                        );
                      })}
                    </select>
                    {errors.timeSlot && (
                      <p className="mt-1 text-xs text-rose-400">
                        {errors.timeSlot}
                      </p>
                    )}
                  </div>
                </div>

                <p
                  data-testid="booking-slot-availability"
                  className="text-[11px] text-zinc-400 font-mono tabular-nums"
                >
                  Limite de 1 carro por horário · {availableSlotsForDate.length} de{" "}
                  {TIME_SLOTS.length} horários livres em{" "}
                  {formatIsoDatePtBr(date)}
                </p>

                {autoDateNotice && (
                  <div
                    role="status"
                    data-testid="auto-date-notice"
                    className="rounded-lg border border-[#F5B800]/45 bg-[#1B180B] px-3 py-2.5 text-xs text-[#FACC15] leading-relaxed"
                  >
                    {autoDateNotice}
                  </div>
                )}
              </div>

              <div>
                <label
                  htmlFor="booking-notes"
                  className="block text-xs font-medium text-zinc-300 mb-1.5"
                >
                  Observações (opcional)
                </label>
                <textarea
                  id="booking-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ex: Foco em riscos no para-choque ou remoção de mancha no banco."
                  className="w-full rounded-lg border border-zinc-700 bg-[#09090B] px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-[#F5B800] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmittingBooking}
                className="w-full min-h-[46px] rounded-lg bg-[#F5B800] px-5 py-3 text-sm font-semibold text-zinc-950 hover:bg-[#FACC15] disabled:opacity-60 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                {isSubmittingBooking
                  ? "Confirmando agendamento..."
                  : "Confirmar Agendamento"}
              </button>
            </form>
          </div>

          {/* Customer-Private Single Vehicle Tracker */}
          <div
            data-testid="service-history-panel"
            className={`${
              activeMobileMode === "track" ? "block" : "hidden lg:block"
            } lg:col-span-7 rounded-2xl border border-zinc-800 bg-[#101014] p-4 sm:p-7 space-y-5`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-4">
              <div>
                <h3 className="font-display text-xl font-bold text-zinc-50">
                  Acompanhar Meu Veículo
                </h3>
                <p className="mt-0.5 text-xs text-zinc-400">
                  Consulta individual com placa e protocolo do seu atendimento
                </p>
              </div>

              <button
                type="button"
                onClick={onOpenAdminWorkspace}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-zinc-700 bg-[#09090B] px-3.5 py-1.5 text-xs font-medium text-zinc-200 hover:border-[#F5B800] hover:text-[#F5B800] transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
              >
                <Lock className="h-3.5 w-3.5 text-[#F5B800]" aria-hidden="true" />
                {isAdmin ? "Abrir Painel Admin" : "Área Admin"}
              </button>
            </div>

            <div className="rounded-xl border border-zinc-800/90 bg-[#0B0B0E] px-4 py-3 flex items-start gap-2.5 text-xs text-zinc-400">
              <Shield
                className="h-4 w-4 text-[#F5B800] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>
                Por privacidade, cada cliente visualiza apenas as etapas do seu
                próprio carro. Os serviços de outros clientes não são exibidos.
              </span>
            </div>

            <form
              onSubmit={handleTrackSubmit}
              noValidate
              className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
            >
              <div className="sm:col-span-4">
                <label
                  htmlFor="track-plate"
                  className="block text-xs font-medium text-zinc-300 mb-1.5"
                >
                  Placa do veículo
                </label>
                <input
                  id="track-plate"
                  type="text"
                  value={trackPlate}
                  onChange={(e) => setTrackPlate(normalizePlate(e.target.value))}
                  placeholder="Ex: QSA4B21"
                  maxLength={7}
                  className="w-full min-h-[44px] rounded-lg border border-zinc-700 bg-[#09090B] px-3 py-2 text-sm font-mono uppercase tabular-nums text-zinc-100 placeholder:text-zinc-500 focus:border-[#F5B800] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-4">
                <label
                  htmlFor="track-protocol"
                  className="block text-xs font-medium text-zinc-300 mb-1.5"
                >
                  Código de protocolo
                </label>
                <input
                  id="track-protocol"
                  type="text"
                  value={trackProtocol}
                  onChange={(e) =>
                    setTrackProtocol(normalizeProtocol(e.target.value))
                  }
                  placeholder="EXC-2026-0104"
                  className="w-full min-h-[44px] rounded-lg border border-zinc-700 bg-[#09090B] px-3 py-2 text-sm font-mono uppercase tabular-nums text-zinc-100 placeholder:text-zinc-500 focus:border-[#F5B800] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-4">
                <button
                  type="submit"
                  disabled={isTracking}
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-[#F5B800] px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-[#FACC15] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Search className="h-3.5 w-3.5" aria-hidden="true" />
                  {isTracking ? "Consultando..." : "Consultar Meu Veículo"}
                </button>
              </div>
            </form>

            {displayedTrackError && (
              <div
                role="alert"
                className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-3.5 text-xs text-rose-200"
              >
                {displayedTrackError}
              </div>
            )}

            {trackedAppointment ? (
              <article
                data-testid="tracked-vehicle-card"
                className="rounded-xl border border-[#F5B800]/35 bg-[#0B0B0E] p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                      <span className="font-mono font-semibold text-[#F5B800] tabular-nums">
                        {trackedAppointment.protocol}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono uppercase tabular-nums text-zinc-200">
                        {trackedAppointment.plate}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {trackedAppointment.date} às{" "}
                        {trackedAppointment.timeSlot}
                      </span>
                    </div>

                    <h4 className="mt-1.5 font-display text-lg font-semibold text-zinc-100">
                      {trackedAppointment.serviceName} —{" "}
                      {trackedAppointment.vehicleModel}
                    </h4>

                    <p className="mt-0.5 text-xs text-zinc-400">
                      Titular: {trackedAppointment.clientName} ·{" "}
                      <span className="font-mono tabular-nums text-zinc-300">
                        {trackedAppointment.estimatedPriceLabel}
                      </span>
                    </p>
                  </div>

                  <StatusLabel status={trackedAppointment.status} />
                </div>

                {trackedAppointment.notes && (
                  <p className="mt-3 text-xs text-zinc-400 border-t border-zinc-800/80 pt-2.5">
                    Obs.: {trackedAppointment.notes}
                  </p>
                )}

                {trackedAppointment.status !== "Cancelado" && (
                  <div
                    className="mt-4 pt-3 border-t border-zinc-800/80"
                    data-testid={`stages-area-${trackedAppointment.protocol}`}
                  >
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {SERVICE_STAGES.map((stage, idx) => {
                        const done = idx <= trackedAppointment.stageIndex;
                        return (
                          <div key={stage} className="space-y-1.5 select-none">
                            <div
                              className={`h-1.5 rounded-full ${
                                done ? "bg-[#F5B800]" : "bg-zinc-800"
                              }`}
                            />
                            <p
                              className={`text-[11px] leading-tight ${
                                done
                                  ? "text-zinc-200 font-medium"
                                  : "text-zinc-500"
                              }`}
                            >
                              {idx + 1}. {stage}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Customer-private stage photos attached by the studio */}
                {(() => {
                  const stageEntries = SERVICE_STAGES.map((stageName, idx) => ({
                    stageIndex: idx,
                    stageName,
                    photos:
                      trackedAppointment.stagePhotos?.[String(idx)] ?? [],
                  })).filter((entry) => entry.photos.length > 0);

                  if (stageEntries.length === 0) {
                    return null;
                  }

                  return (
                    <div
                      data-testid={`tracked-stage-photos-${trackedAppointment.protocol}`}
                      className="mt-4 pt-4 border-t border-zinc-800/80 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h5 className="text-xs font-semibold text-zinc-100 inline-flex items-center gap-1.5">
                          <Camera
                            className="h-3.5 w-3.5 text-[#F5B800]"
                            aria-hidden="true"
                          />
                          Registro Fotográfico do Seu Veículo
                        </h5>
                        <span className="text-[11px] text-zinc-400">
                          Imagens exclusivas deste veículo com marca d&apos;água Excllusive
                        </span>
                      </div>

                      <div className="space-y-3">
                        {stageEntries.map((group) => (
                          <div key={group.stageIndex} className="space-y-2">
                            <p className="text-xs font-medium text-[#F5B800]">
                              Etapa {group.stageIndex + 1} · {group.stageName}
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              {group.photos.map((photo, pIdx) => {
                                const title = `Etapa ${group.stageIndex + 1}: ${group.stageName} (${trackedAppointment.vehicleModel})`;
                                return (
                                  <div
                                    key={photo.id}
                                    data-testid={`tracked-photo-${photo.id}`}
                                    className="rounded-lg border border-zinc-800 bg-[#09090B] overflow-hidden"
                                  >
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setLightboxPhoto({
                                          url: photo.imageUrl,
                                          title,
                                          caption: photo.caption,
                                        })
                                      }
                                      aria-label={`Ampliar foto ${pIdx + 1} da etapa ${group.stageName}`}
                                      className="group relative block w-full aspect-[16/10] overflow-hidden bg-black cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B800]"
                                    >
                                      <img
                                        src={photo.imageUrl}
                                        alt={`${title}${photo.caption ? ` — ${photo.caption}` : ""}`}
                                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                                      />
                                      <span className="pointer-events-none absolute top-2 right-2 inline-flex h-7 w-7 items-center justify-center rounded-md bg-black/75 text-zinc-200 group-hover:text-[#F5B800]">
                                        <Expand
                                          className="h-3.5 w-3.5"
                                          aria-hidden="true"
                                        />
                                      </span>
                                    </button>
                                    {(photo.caption || photo.whatsappNotifiedAt) && (
                                      <div className="px-3 py-2 text-[11px] text-zinc-300 space-y-0.5">
                                        {photo.caption && (
                                          <p className="leading-snug">
                                            {photo.caption}
                                          </p>
                                        )}
                                        {photo.whatsappNotifiedAt && (
                                          <p className="text-emerald-400">
                                            Enviada ao WhatsApp do titular
                                          </p>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}

                {/* Customer Post-Care Maintenance Timeline for PPF & Vitrificação Cerâmica */}
                {isPostCareEligibleService(trackedAppointment.serviceId) &&
                  (() => {
                    const price3m = getThreeMonthMaintenancePrice(
                      trackedAppointment.vehicleSize
                    );
                    const plan =
                      trackedAppointment.maintenancePlan ??
                      buildDefaultMaintenancePlan(
                        trackedAppointment,
                        trackedAppointment.deliveredDate ||
                          trackedAppointment.date
                      );
                    if (!plan) return null;
                    const siteOrigin =
                      typeof window !== "undefined"
                        ? window.location.origin
                        : "";
                    const customerWaText = [
                      `Olá, equipe Excllusive! Gostaria de agendar o retorno de manutenção do meu veículo.`,
                      ``,
                      `Veículo: ${trackedAppointment.vehicleModel} (Placa ${trackedAppointment.plate})`,
                      `Protocolo: ${trackedAppointment.protocol}`,
                      `Serviço: ${trackedAppointment.serviceName}`,
                      `Inspeção 15–20 dias: Gratuita | Manutenção 3 meses: ${price3m.priceLabel}`,
                      ...(siteOrigin ? [``, `Nosso site: ${siteOrigin}`] : []),
                    ].join("\n");
                    const customerWaUrl = `https://wa.me/${
                      STUDIO_INFO.whatsappNumber
                    }?text=${encodeURIComponent(customerWaText)}`;

                    return (
                      <div
                        data-testid={`tracked-maintenance-plan-${trackedAppointment.protocol}`}
                        className="mt-4 pt-4 border-t border-zinc-800/80 space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h5 className="text-xs font-semibold text-zinc-100 inline-flex items-center gap-1.5">
                              <Shield
                                className="h-3.5 w-3.5 text-[#F5B800]"
                                aria-hidden="true"
                              />
                              Plano de Manutenção &amp; Retorno Pós-Serviço
                            </h5>
                            <p className="mt-0.5 text-[11px] text-zinc-400">
                              Retorno obrigatório em 15 a 20 dias (sem custo) e
                              lembretes de 3 e 6 meses após a inspeção.
                            </p>
                          </div>

                          <a
                            href={customerWaUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#F5B800] px-3 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-[#FACC15] transition-colors whitespace-nowrap"
                          >
                            <MessageCircle
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            Agendar Retorno via WhatsApp
                          </a>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          {plan.milestones.map((m) => (
                            <div
                              key={m.kind}
                              className="rounded-lg border border-zinc-800 bg-[#09090B] p-3 space-y-1"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <span className="text-[11px] font-semibold text-zinc-100 leading-snug">
                                  {m.title}
                                </span>
                                <span
                                  className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold border ${
                                    m.status === "Concluído"
                                      ? "border-emerald-500/40 bg-emerald-950/40 text-emerald-300"
                                      : m.status === "Agendado"
                                      ? "border-[#F5B800]/45 bg-[#1B180B] text-[#FACC15]"
                                      : "border-zinc-700 bg-zinc-900 text-zinc-300"
                                  }`}
                                >
                                  {m.status}
                                </span>
                              </div>

                              <p className="font-mono text-[11px] text-zinc-400 tabular-nums">
                                {trackedAppointment.status !== "Concluído"
                                  ? m.kind === "inspecao_15_20d"
                                    ? "15 a 20 dias após a entrega"
                                    : m.kind === "manutencao_3m"
                                    ? "3 meses após a inspeção"
                                    : "6 meses após a inspeção"
                                  : m.windowEndDate
                                  ? `${formatIsoDatePtBr(
                                      m.dueDate
                                    )} a ${formatIsoDatePtBr(m.windowEndDate)}`
                                  : `Prevista: ${formatIsoDatePtBr(m.dueDate)}`}
                              </p>

                              <p className="font-mono text-[11px] font-bold text-[#F5B800] tabular-nums">
                                {m.priceLabel}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })()}

                <div className="mt-4 pt-3 border-t border-zinc-800/80 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-zinc-500">
                    Etapas atualizadas exclusivamente pelo estúdio Excllusive.
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onClearTrackedAppointment();
                      setTrackPlate("");
                      setTrackProtocol("");
                      setLocalTrackError(null);
                    }}
                    className="text-zinc-400 hover:text-[#F5B800] transition-colors cursor-pointer"
                  >
                    Limpar consulta
                  </button>
                </div>
              </article>
            ) : (
              <div
                data-testid="empty-tracking-state"
                className="rounded-xl border border-dashed border-zinc-800 bg-[#0B0B0E] p-8 text-center"
              >
                <Car
                  className="mx-auto h-7 w-7 text-zinc-600"
                  aria-hidden="true"
                />
                <p className="mt-3 text-sm font-medium text-zinc-200">
                  Informe placa e protocolo para acompanhar seu carro
                </p>
                <p className="mt-1 text-xs text-zinc-400 max-w-md mx-auto">
                  Assim que você confirma um agendamento ao lado ou digita a
                  placa junto com o protocolo de atendimento, as 4 etapas do seu
                  veículo aparecem aqui com exclusividade.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {lightboxPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxPhoto.title}
          onClick={() => setLightboxPhoto(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-3xl rounded-2xl border border-zinc-700 bg-[#101014] overflow-hidden shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3 border-b border-zinc-800 px-4 py-3">
              <div className="min-w-0">
                <h4 className="font-display text-sm font-bold text-zinc-100 truncate">
                  {lightboxPhoto.title}
                </h4>
                {lightboxPhoto.caption && (
                  <p className="text-xs text-zinc-400 truncate">
                    {lightboxPhoto.caption}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setLightboxPhoto(null)}
                aria-label="Fechar ampliação da foto"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-700 text-zinc-300 hover:border-[#F5B800] hover:text-[#F5B800] transition-colors cursor-pointer shrink-0"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="bg-black flex items-center justify-center max-h-[75vh] overflow-hidden">
              <img
                src={lightboxPhoto.url}
                alt={lightboxPhoto.title}
                className="max-h-[75vh] w-auto max-w-full object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

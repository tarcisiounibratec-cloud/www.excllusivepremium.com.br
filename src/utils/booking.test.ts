import test from "node:test";
import assert from "node:assert/strict";
import {
  INITIAL_APPOINTMENTS,
  TIME_SLOTS,
  DEFAULT_SERVICE_PRICING,
} from "../data/studioData";
import {
  addDaysToIsoDate,
  advanceAppointmentStage,
  buildOccupiedSlotsMap,
  calculateServiceEstimate,
  cancelAppointment,
  createAppointmentRecord,
  filterAppointments,
  findNearestAvailableSchedule,
  formatIsoDatePtBr,
  formatPhoneInput,
  generateProtocolCode,
  getAvailableSlotsForDate,
  isSlotAvailable,
  isValidPhone,
  isValidPlate,
  isValidProtocol,
  normalizePlate,
  normalizeProtocol,
  setAppointmentStage,
  validateBookingInput,
} from "./booking";
import { buildSizePriceEntry } from "./pricing";

test("calculateServiceEstimate returns accurate pricing per vehicle size and supports live overrides", () => {
  const ppfHatch = calculateServiceEstimate("ppf", "hatch_sedan");
  const ppfSuv = calculateServiceEstimate("ppf", "suv_picape");
  const express = calculateServiceEstimate("polimento_express", "hatch_sedan");
  const lavagem = calculateServiceEstimate("lavagem", "suv_picape");
  const revenda = calculateServiceEstimate("revenda", "hatch_sedan");
  assert.equal(ppfHatch.minPrice, 4800);
  assert.equal(ppfSuv.minPrice, 5600);
  assert.equal(ppfHatch.serviceName, "Aplicação de PPF");
  assert.equal(express.serviceName, "Polimento Express");
  assert.equal(express.minPrice, 450);
  assert.equal(lavagem.minPrice, 150);
  assert.equal(revenda.minPrice, 950);

  const customPricing = {
    ...DEFAULT_SERVICE_PRICING,
    lavagem: {
      hatch_sedan: buildSizePriceEntry("lavagem", 190, 190, "fixed"),
      suv_picape: buildSizePriceEntry("lavagem", 220, 220, "fixed"),
    },
  };
  const updatedLavagem = calculateServiceEstimate(
    "lavagem",
    "suv_picape",
    customPricing
  );
  assert.equal(updatedLavagem.minPrice, 220);
  assert.equal(updatedLavagem.priceLabel, "R$ 220");
});

test("plate and protocol normalization/validation work strictly", () => {
  assert.equal(normalizePlate("qsa-4b21"), "QSA4B21");
  assert.equal(isValidPlate("QSA4B21"), true);
  assert.equal(isValidPlate("ABC-1234"), true);
  assert.equal(isValidPlate("1234ABC"), false);
  assert.equal(isValidPlate("AB12"), false);

  assert.equal(normalizeProtocol(" exc-2026-0104 "), "EXC-2026-0104");
  assert.equal(isValidProtocol("EXC-2026-0104"), true);
  assert.equal(isValidProtocol("EXC-2026"), false);
});

test("phone validation and formatting work for Brazilian mobile and landline numbers", () => {
  assert.equal(isValidPhone("(83) 98813-3869"), true);
  assert.equal(isValidPhone("83988133869"), true);
  assert.equal(isValidPhone("12345"), false);
  assert.equal(formatPhoneInput("83988133869"), "(83) 98813-3869");
});

test("validateBookingInput rejects missing fields and past dates", () => {
  const errors = validateBookingInput(
    {
      clientName: "Jo",
      phone: "123",
      vehicleModel: "",
      plate: "INVALID",
      vehicleSize: "hatch_sedan",
      serviceId: "vitrificacao",
      date: "2026-12-10",
      timeSlot: "",
    },
    "2026-12-14T12:00:00.000Z"
  );

  assert.ok(errors.clientName);
  assert.ok(errors.phone);
  assert.ok(errors.vehicleModel);
  assert.ok(errors.plate);
  assert.ok(errors.date);
  assert.ok(errors.timeSlot);
});

test("createAppointmentRecord builds valid record with deterministic protocol", () => {
  assert.equal(generateProtocolCode(108), "EXC-2026-0108");

  const created = createAppointmentRecord(
    {
      clientName: "Marina Tavares",
      phone: "83991234567",
      vehicleModel: "Jeep Compass Limited",
      plate: "qsa-9d12",
      vehicleSize: "suv_picape",
      serviceId: "polimento",
      date: "2026-12-18",
      timeSlot: "13:30",
      notes: "Foco nos micro-riscos do capô.",
    },
    INITIAL_APPOINTMENTS,
    "2026-12-14T15:00:00.000Z"
  );

  assert.equal(created.protocol, "EXC-2026-0108");
  assert.equal(created.plate, "QSA9D12");
  assert.equal(created.phone, "(83) 99123-4567");
  assert.equal(created.status, "Agendado");
  assert.equal(created.stageIndex, 0);
});

test("filterAppointments filters by plate, protocol, and status", () => {
  const byPlate = filterAppointments(INITIAL_APPOINTMENTS, "qsa-4b21", "Todos");
  assert.equal(byPlate.length, 1);
  assert.equal(byPlate[0].protocol, "EXC-2026-0104");

  const byStatus = filterAppointments(INITIAL_APPOINTMENTS, "", "Concluído");
  assert.equal(byStatus.length, 1);
  assert.equal(byStatus[0].serviceId, "revenda");
});

test("advanceAppointmentStage and cancelAppointment enforce valid state transitions", () => {
  const scheduled = INITIAL_APPOINTMENTS[1]; // Agendado, stage 0
  const stage1 = advanceAppointmentStage(scheduled);
  assert.equal(stage1.status, "Em Execução");
  assert.equal(stage1.stageIndex, 1);

  const stage2 = advanceAppointmentStage(stage1);
  assert.equal(stage2.status, "Em Execução");
  assert.equal(stage2.stageIndex, 2);

  const stage3 = advanceAppointmentStage(stage2);
  assert.equal(stage3.status, "Concluído");
  assert.equal(stage3.stageIndex, 3);

  // Completed record should not cancel or advance further
  assert.equal(cancelAppointment(stage3).status, "Concluído");
  assert.equal(cancelAppointment(scheduled).status, "Cancelado");
});

test("setAppointmentStage supports admin stage jumps and status changes", () => {
  const scheduled = INITIAL_APPOINTMENTS[1]; // Agendado, stage 0
  const jumpedTo3 = setAppointmentStage(scheduled, 3);
  assert.equal(jumpedTo3.stageIndex, 3);
  assert.equal(jumpedTo3.status, "Concluído");

  const revertedTo1 = setAppointmentStage(jumpedTo3, 1);
  assert.equal(revertedTo1.stageIndex, 1);
  assert.equal(revertedTo1.status, "Em Execução");

  const resetTo0 = setAppointmentStage(revertedTo1, 0, "Agendado");
  assert.equal(resetTo0.stageIndex, 0);
  assert.equal(resetTo0.status, "Agendado");

  const canceled = setAppointmentStage(resetTo0, 0, "Cancelado");
  assert.equal(canceled.status, "Cancelado");
});

test("buildOccupiedSlotsMap enforces 1 car per slot and ignores canceled bookings", () => {
  const occupied = buildOccupiedSlotsMap([
    { date: "2026-12-20", timeSlot: "09:30", status: "Agendado" },
    { date: "2026-12-20", timeSlot: "08:00", status: "Em Execução" },
    { date: "2026-12-20", timeSlot: "11:00", status: "Cancelado" },
  ]);

  assert.deepEqual(occupied["2026-12-20"], ["08:00", "09:30"]);
  assert.equal(isSlotAvailable(occupied, "2026-12-20", "08:00"), false);
  assert.equal(isSlotAvailable(occupied, "2026-12-20", "11:00"), true);

  const free = getAvailableSlotsForDate(occupied, "2026-12-20");
  assert.deepEqual(free, ["11:00", "13:30", "15:00", "16:30"]);
});

test("findNearestAvailableSchedule automatically advances full days to the nearest free date", () => {
  const occupied = buildOccupiedSlotsMap([
    ...TIME_SLOTS.map((slot) => ({
      date: "2026-12-20",
      timeSlot: slot,
      status: "Agendado" as const,
    })),
    ...TIME_SLOTS.map((slot) => ({
      date: "2026-12-21",
      timeSlot: slot,
      status: "Concluído" as const,
    })),
    { date: "2026-12-22", timeSlot: "08:00", status: "Agendado" },
  ]);

  assert.equal(addDaysToIsoDate("2026-12-20", 2), "2026-12-22");
  assert.equal(formatIsoDatePtBr("2026-12-22"), "22/12/2026");

  const next = findNearestAvailableSchedule(occupied, "2026-12-20", "2026-12-20");
  assert.ok(next);
  assert.equal(next.date, "2026-12-22");
  assert.equal(next.timeSlot, "09:30");
  assert.equal(next.jumpedFromFullDate, true);
  assert.equal(next.freeSlotsCount, 5);

  const sameDay = findNearestAvailableSchedule(occupied, "2026-12-23", "2026-12-20");
  assert.ok(sameDay);
  assert.equal(sameDay.date, "2026-12-23");
  assert.equal(sameDay.timeSlot, "08:00");
  assert.equal(sameDay.jumpedFromFullDate, false);
});


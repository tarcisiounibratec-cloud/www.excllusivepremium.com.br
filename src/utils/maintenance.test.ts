import test from "node:test";
import assert from "node:assert/strict";
import { AppointmentRecord } from "../data/studioData";
import {
  buildCalendarEventsMap,
  buildDefaultMaintenancePlan,
  buildMaintenanceWhatsAppMessage,
  buildMaintenanceWhatsAppUrl,
  classifyClientHealthStatus,
  getThreeMonthMaintenancePrice,
  syncMaintenancePlanWithInspection,
} from "./maintenance";

const baseVitrificacao: AppointmentRecord = {
  id: "apt-vit-1",
  protocol: "EXC-2026-0201",
  clientName: "Rafael Albuquerque",
  phone: "(83) 99641-2218",
  vehicleModel: "Porsche Macan S",
  plate: "QSA4B21",
  vehicleSize: "suv_picape",
  serviceId: "vitrificacao",
  serviceName: "Vitrificação Cerâmica",
  date: "2026-12-10",
  timeSlot: "09:30",
  estimatedPriceLabel: "R$ 1.750 a R$ 2.400",
  status: "Concluído",
  stageIndex: 3,
  deliveredDate: "2026-12-10",
  createdAt: "2026-12-09T10:00:00.000Z",
};

const basePpfHatch: AppointmentRecord = {
  id: "apt-ppf-1",
  protocol: "EXC-2026-0202",
  clientName: "Marina Tavares",
  phone: "(83) 99123-4567",
  vehicleModel: "Honda Civic Touring",
  plate: "NPO2C77",
  vehicleSize: "hatch_sedan",
  serviceId: "ppf",
  serviceName: "Aplicação de PPF",
  date: "2026-09-01",
  timeSlot: "08:00",
  estimatedPriceLabel: "A partir de R$ 4.800 (Frontal)",
  status: "Concluído",
  stageIndex: 3,
  deliveredDate: "2026-09-01",
  createdAt: "2026-08-30T10:00:00.000Z",
};

test("3-month maintenance price returns R$ 350 for Hatch/Sedan and R$ 450 for SUV/Picape", () => {
  assert.deepEqual(getThreeMonthMaintenancePrice("hatch_sedan"), {
    priceBrl: 350,
    priceLabel: "R$ 350 (Hatch / Sedan)",
  });
  assert.deepEqual(getThreeMonthMaintenancePrice("suv_picape"), {
    priceBrl: 450,
    priceLabel: "R$ 450 (SUV / Picape)",
  });
});

test("buildDefaultMaintenancePlan enforces free 15-20 day mandatory inspection and 3m/6m reminders", () => {
  const plan = buildDefaultMaintenancePlan(baseVitrificacao);
  assert.ok(plan);
  assert.equal(plan.deliveredDate, "2026-12-10");
  assert.equal(plan.milestones.length, 3);

  const insp = plan.milestones[0];
  assert.equal(insp.kind, "inspecao_15_20d");
  assert.equal(insp.mandatory, true);
  assert.equal(insp.priceBrl, 0);
  assert.equal(insp.dueDate, "2026-12-25");
  assert.equal(insp.windowEndDate, "2026-12-30");

  const m3 = plan.milestones[1];
  assert.equal(m3.kind, "manutencao_3m");
  assert.equal(m3.priceBrl, 450);
  assert.equal(m3.dueDate, "2027-03-25");

  const m6 = plan.milestones[2];
  assert.equal(m6.kind, "manutencao_6m");
  assert.equal(m6.dueDate, "2027-06-25");

  // Syncing actual inspection date to 2026-12-28 recalculates 3m and 6m from inspection
  const synced = syncMaintenancePlanWithInspection(
    plan,
    "suv_picape",
    "2026-12-28"
  );
  assert.equal(synced.inspectionDate, "2026-12-28");
  assert.equal(synced.milestones[1].dueDate, "2027-03-28");
  assert.equal(synced.milestones[2].dueDate, "2027-06-28");
});

test("classifyClientHealthStatus categorizes verde (recent), amarelo (prevention/maintenance), and vermelho (alert)", () => {
  // Recent delivery (< 14 days ago): verde
  const recent = classifyClientHealthStatus(baseVitrificacao, "2026-12-15");
  assert.equal(recent.status, "verde");

  // Prevention / upcoming inspection window (>= 14 days ago, no overdue alert yet): amarelo
  const inWindow = classifyClientHealthStatus(baseVitrificacao, "2026-12-26");
  assert.equal(inWindow.status, "amarelo");

  // Old PPF client delivered in June with unconfirmed overdue inspection/maintenance: vermelho
  const oldAlert = classifyClientHealthStatus(basePpfHatch, "2026-12-15");
  assert.equal(oldAlert.status, "vermelho");
});

test("buildCalendarEventsMap aggregates multiple clients on the same day with priority color", () => {
  const secondOnSameDay: AppointmentRecord = {
    ...basePpfHatch,
    id: "apt-ppf-2",
    protocol: "EXC-2026-0205",
    date: "2026-12-10",
    deliveredDate: "2026-12-10",
  };
  const map = buildCalendarEventsMap(
    [baseVitrificacao, secondOnSameDay],
    "2026-12-15"
  );
  const dec10 = map["2026-12-10"];
  assert.ok(dec10);
  assert.equal(dec10.uniqueClientCount, 2);
  assert.equal(dec10.dominantHealth, "verde");
});

test("buildMaintenanceWhatsAppMessage formats mandatory 15-20d free inspection, 3m pricing, and plain site URL only", () => {
  const msg15 = buildMaintenanceWhatsAppMessage(
    baseVitrificacao,
    "inspecao_15_20d",
    "https://excllusive.example.com/"
  );
  assert.match(msg15, /Olá, Rafael Albuquerque!/);
  assert.match(msg15, /15 a 20 dias/);
  assert.match(msg15, /Gratuita/);
  assert.match(msg15, /Nosso site: https:\/\/excllusive\.example\.com$/m);
  assert.equal(msg15.includes("?placa="), false);

  const msg3m = buildMaintenanceWhatsAppMessage(
    basePpfHatch,
    "manutencao_3m",
    "https://excllusive.example.com"
  );
  assert.match(msg3m, /3 Meses/);
  assert.match(msg3m, /R\$ 350/);

  const url = buildMaintenanceWhatsAppUrl(
    basePpfHatch,
    "agendamento_retorno",
    "https://excllusive.example.com",
    { scheduledDate: "2026-09-16", scheduledTimeSlot: "09:30" }
  );
  assert.ok(url?.startsWith("https://wa.me/5583991234567?text="));
});

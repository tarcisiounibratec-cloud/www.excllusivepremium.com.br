import test from "node:test";
import assert from "node:assert/strict";
import { AppointmentRecord } from "../data/studioData";
import {
  buildStageWhatsAppMessage,
  buildStageWhatsAppUrl,
  toBrazilWhatsAppDigits,
} from "./whatsapp";

const sampleAppointment: AppointmentRecord = {
  id: "apt-test-1",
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
  status: "Em Execução",
  stageIndex: 1,
  stagePhotos: {
    "1": [
      {
        id: "photo-1",
        stageIndex: 1,
        imageUrl: "/api/media/stg-abcdef123456.jpg",
        caption: "Descontaminação finalizada",
        watermarked: true,
        createdAt: "2026-12-16T09:00:00.000Z",
      },
    ],
  },
  createdAt: "2026-12-13T18:40:00.000Z",
};

test("toBrazilWhatsAppDigits normalizes Brazilian phone numbers", () => {
  assert.equal(toBrazilWhatsAppDigits("(83) 99105-7740"), "5583991057740");
  assert.equal(toBrazilWhatsAppDigits("5583988133869"), "5583988133869");
  assert.equal(toBrazilWhatsAppDigits("123"), "");
});

test("buildStageWhatsAppUrl keeps greeting, exclusive vehicle update, and plain site link only", () => {
  const msg = buildStageWhatsAppMessage(
    sampleAppointment,
    1,
    "https://excllusive.example.com/"
  );
  assert.match(msg, /Olá, Camila Nóbrega!/);
  assert.match(msg, /Atualização exclusiva do seu veículo/);
  assert.match(msg, /RGL8E19/);
  assert.match(msg, /EXC-2026-0103/);
  assert.match(msg, /Descontaminação Técnica/);
  assert.match(msg, /Descontaminação finalizada/);
  assert.match(msg, /Nosso site: https:\/\/excllusive\.example\.com$/m);

  // Image should be sent directly, not appended as /api/media/ link or query-string tracking link
  assert.equal(msg.includes("/api/media/"), false);
  assert.equal(msg.includes("placa=RGL8E19"), false);
  assert.equal(msg.includes("#historico"), false);

  const url = buildStageWhatsAppUrl(
    sampleAppointment,
    1,
    "https://excllusive.example.com"
  );
  assert.ok(url?.startsWith("https://wa.me/5583991057740?text="));
});


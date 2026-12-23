import test from "node:test";
import assert from "node:assert/strict";
import { INITIAL_REVIEWS } from "../data/studioData";
import {
  calculateReviewStats,
  filterReviewsByService,
  validateReviewInput,
} from "./reviews";

test("validateReviewInput rejects incomplete fields and out-of-range ratings", () => {
  const invalid = validateReviewInput({
    clientName: "A",
    vehicleModel: "",
    serviceId: "ppf",
    rating: 6,
    message: "Curto",
  });

  assert.ok(invalid.clientName);
  assert.ok(invalid.vehicleModel);
  assert.ok(invalid.rating);
  assert.ok(invalid.message);

  const valid = validateReviewInput({
    clientName: "Mariana Vasconcelos",
    vehicleModel: "BYD Seal",
    serviceId: "vitrificacao",
    rating: 5,
    message: "Serviço impecável com fotos de todas as etapas.",
  });
  assert.deepEqual(valid, {});
});

test("calculateReviewStats and filterReviewsByService compute accurate metrics", () => {
  const stats = calculateReviewStats(INITIAL_REVIEWS);
  assert.equal(stats.total, INITIAL_REVIEWS.length);
  assert.equal(stats.average, 5);
  assert.equal(stats.fiveStarShare, 100);

  const vitrificacaoOnly = filterReviewsByService(
    INITIAL_REVIEWS,
    "vitrificacao"
  );
  assert.ok(vitrificacaoOnly.length >= 1);
  assert.ok(vitrificacaoOnly.every((r) => r.serviceId === "vitrificacao"));
});

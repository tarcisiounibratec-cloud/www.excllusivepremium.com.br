import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_SERVICE_PRICING } from "../data/studioData";
import {
  applyPercentageToServicePricing,
  buildSizePriceEntry,
  formatServicePriceLabel,
  validateServicePricingMap,
} from "./pricing";

test("formatServicePriceLabel formats fixed, range, and starting_from labels in BRL", () => {
  assert.equal(formatServicePriceLabel("lavagem", 150, 150, "fixed"), "R$ 150");
  assert.equal(
    formatServicePriceLabel("polimento", 850, 1250, "range"),
    "R$ 850 a R$ 1.250"
  );
  assert.equal(
    formatServicePriceLabel("ppf", 4800, 11500, "starting_from"),
    "A partir de R$ 4.800 (Frontal)"
  );
});

test("applyPercentageToServicePricing adjusts values cleanly rounded to nearest 10 BRL", () => {
  const increased = applyPercentageToServicePricing(DEFAULT_SERVICE_PRICING, 10);
  assert.equal(increased.lavagem.hatch_sedan.min, 170); // 150 * 1.1 = 165 -> 170
  assert.equal(increased.lavagem.hatch_sedan.label, "R$ 170");
  assert.equal(increased.revenda.hatch_sedan.min, 1050); // 950 * 1.1 = 1045 -> 1050
  assert.equal(increased.ppf.hatch_sedan.min, 5280);
  assert.equal(
    increased.ppf.hatch_sedan.label,
    "A partir de R$ 5.280 (Frontal)"
  );
});

test("validateServicePricingMap catches invalid ranges and accepts valid defaults", () => {
  assert.equal(validateServicePricingMap(DEFAULT_SERVICE_PRICING), null);

  const invalid = {
    ...DEFAULT_SERVICE_PRICING,
    polimento: {
      ...DEFAULT_SERVICE_PRICING.polimento,
      hatch_sedan: buildSizePriceEntry("polimento", 1500, 1200, "range"),
    },
  };
  // buildSizePriceEntry clamps max >= min, so test direct invalid object
  invalid.polimento.hatch_sedan = {
    min: 1500,
    max: 900,
    mode: "range",
    label: "R$ 1.500 a R$ 900",
  };
  assert.ok(validateServicePricingMap(invalid));
});

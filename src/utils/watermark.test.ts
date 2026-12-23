import test from "node:test";
import assert from "node:assert/strict";
import { computeWatermarkPlacement } from "./watermark";

test("computeWatermarkPlacement keeps watermark scaled proportionally inside bottom-right margin", () => {
  const placement = computeWatermarkPlacement(1200, 800, 500, 200);
  assert.equal(placement.targetWidth, 320);
  assert.equal(placement.targetHeight, 128);
  assert.ok(placement.x > 0 && placement.x + placement.targetWidth < 1200);
  assert.ok(placement.y > 0 && placement.y + placement.targetHeight < 800);
  assert.ok(placement.opacity > 0.5 && placement.opacity <= 1);
});

test("computeWatermarkPlacement handles smaller mobile-sized images gracefully", () => {
  const placement = computeWatermarkPlacement(400, 300, 400, 400);
  assert.equal(placement.targetWidth, 112);
  assert.equal(placement.targetHeight, 112);
  assert.ok(placement.x >= 16);
  assert.ok(placement.y >= 16);
});

import test from "node:test";
import assert from "node:assert/strict";
import { checkLocation } from "./geo.ts";
import { routeByConfidence } from "./confidence.ts";

test("foto di titik yang sama lolos", () => {
  const p = { lat: -6.2441, lng: 106.8467, accuracyM: 10 };
  assert.equal(checkLocation(p, { ...p, accuracyM: 12 }).pass, true);
});

test("jarak + akurasi melewati 50 m ditolak", () => {
  const a = { lat: -6.2441, lng: 106.8467, accuracyM: 13 };
  const b = { lat: -6.2441, lng: 106.8472, accuracyM: 13 }; // ~55 m
  assert.equal(checkLocation(a, b).pass, false);
});

test("gerbang keyakinan", () => {
  assert.equal(routeByConfidence(0.8), "confirm");
  assert.equal(routeByConfidence(0.6), "helper_review");
  assert.equal(routeByConfidence(0.3), "engineer_review");
  assert.equal(routeByConfidence(0.4, true), "engineer_review");
});

// Run with: node --test
import { test } from "node:test";
import assert from "node:assert/strict";
import { formatModelLabel, publicConfig, imagesAllowed, FALLBACK_LABEL } from "./appConfig.js";

const ON = { GEMINI_ENABLED: "true", GEMINI_API_KEY: "k", GEMINI_MODEL: "gemini-3.8-flash" };

test("model label helper formats the env model name", () => {
  assert.equal(formatModelLabel("gemini-3.8-flash"), "Gemini 3.8 Flash");
  assert.equal(formatModelLabel("gemini-3.5-flash-lite"), "Gemini 3.5 Flash Lite");
  assert.equal(formatModelLabel("models/gemini-2.5-pro"), "Gemini 2.5 Pro");
  assert.equal(formatModelLabel(""), "");
  assert.equal(formatModelLabel(undefined), "");
});

test("label comes from the env; Fallback mode when Gemini is off or DEMO_ONLY", () => {
  assert.equal(publicConfig(ON).modelLabel, "Gemini 3.8 Flash");
  assert.equal(publicConfig({ ...ON, GEMINI_MODEL: "gemini-3.5-flash-lite" }).modelLabel, "Gemini 3.5 Flash Lite");
  assert.equal(publicConfig({ ...ON, GEMINI_ENABLED: "false" }).modelLabel, FALLBACK_LABEL);
  assert.equal(publicConfig({ ...ON, GEMINI_API_KEY: "" }).modelLabel, FALLBACK_LABEL);
  assert.equal(publicConfig({ ...ON, DEMO_ONLY: "true" }).modelLabel, FALLBACK_LABEL);
  assert.equal(publicConfig({}).modelLabel, FALLBACK_LABEL);
});

test("config never contains secrets", () => {
  const json = JSON.stringify(publicConfig({ ...ON, GEMINI_API_KEY: "SECRET-KEY-123", MONGODB_URI: "mongodb+srv://u:p@h" }));
  assert.ok(!json.includes("SECRET-KEY-123"));
  assert.ok(!json.includes("mongodb"));
  assert.deepEqual(Object.keys(publicConfig(ON)).sort(), ["allowImages", "demoOnly", "geminiEnabled", "modelLabel"]);
});

test("allowImages: only ALLOW_IMAGE_UPLOAD=true (trimmed, any case) and not DEMO_ONLY", () => {
  assert.equal(imagesAllowed({}), false);
  assert.equal(imagesAllowed({ ALLOW_IMAGE_UPLOAD: "true" }), true);
  assert.equal(imagesAllowed({ ALLOW_IMAGE_UPLOAD: "  TRUE " }), true);
  assert.equal(imagesAllowed({ ALLOW_IMAGE_UPLOAD: "yes" }), false);
  assert.equal(imagesAllowed({ ALLOW_IMAGE_UPLOAD: "true", DEMO_ONLY: "true" }), false);
  assert.equal(publicConfig({ ...ON, ALLOW_IMAGE_UPLOAD: "true", DEMO_ONLY: "true" }).allowImages, false);
});

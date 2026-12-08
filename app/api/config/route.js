// app/api/config/route.js
// GET -> { modelLabel, geminiEnabled, demoOnly, allowImages }. No secrets.
// Read per request (connection()), so env changes are not frozen at build time.

import { connection } from "next/server";
import { publicConfig } from "../../../lib/appConfig.js";
import { logConfigSummaryOnce } from "../../../lib/geminiConfig.js";

export async function GET() {
  await connection();
  logConfigSummaryOnce(); // once per cold start; no secrets
  return Response.json(publicConfig(), { headers: { "Cache-Control": "no-store" } });
}

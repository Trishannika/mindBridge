// app/api/config/route.js
// GET -> { modelLabel, geminiEnabled, demoOnly, allowImages }. No secrets.
// Read per request (connection()), so env changes are not frozen at build time.

import { connection } from "next/server";
import { publicConfig } from "../../../lib/appConfig.js";

export async function GET() {
  await connection();
  return Response.json(publicConfig(), { headers: { "Cache-Control": "no-store" } });
}

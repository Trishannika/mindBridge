// app/api/insights/route.js
// GET ?dataset=synthetic|optin -> { dataset, rows: [{ triggerId, action, count }] }
// Returns ONLY aggregated counts. Never raw documents or session ids.

import { getDb, COLLECTION } from "../../../lib/mongodb.js";
import { ACTIONS, TRIGGER_IDS } from "../../../lib/eventValidation.js";

export async function GET(request) {
  const dataset = new URL(request.url).searchParams.get("dataset");
  if (dataset !== "synthetic" && dataset !== "optin") {
    return Response.json({ error: "invalid_dataset" }, { status: 400 });
  }

  try {
    const db = await getDb();
    const grouped = await db
      .collection(COLLECTION)
      .aggregate([
        { $match: { synthetic: dataset === "synthetic" } },
        { $group: { _id: { triggerId: "$triggerId", action: "$action" }, count: { $sum: 1 } } },
      ])
      .toArray();

    // Keep only known ids/actions and copy nothing but the counts.
    const rows = grouped
      .filter((g) => TRIGGER_IDS.includes(g._id?.triggerId) && ACTIONS.includes(g._id?.action))
      .map((g) => ({ triggerId: g._id.triggerId, action: g._id.action, count: g.count }));

    return Response.json({ dataset, rows }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    const code = typeof err?.code === "string" || typeof err?.code === "number" ? ` ${err.code}` : "";
    console.error(`[insights] query failed: ${err?.name ?? "Error"}${code}`);
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
}

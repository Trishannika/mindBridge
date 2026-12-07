// app/api/insights/route.js
// GET ?dataset=synthetic|optin&days=7|14|30 (default 14)
//   -> { dataset, days, rows: [{ triggerId, action, count }], daily: [{ day, action, count }] }
// Returns ONLY aggregated counts. Never raw documents or session ids.
// Days are calendar days in Bangladesh time (lib/insights.js).
// If MongoDB is empty or unreachable the response is still 200 with empty
// data and `unavailable: true` (the page shows an empty state, not an error).

import { getDb, COLLECTION } from "../../../lib/mongodb.js";
import { INSIGHTS_TIME_ZONE, parseDays, splitGrouped, windowDays } from "../../../lib/insights.js";

const NO_STORE = { "Cache-Control": "no-store" };

export async function GET(request) {
  const params = new URL(request.url).searchParams;
  const dataset = params.get("dataset");
  if (dataset !== "synthetic" && dataset !== "optin") {
    return Response.json({ error: "invalid_dataset" }, { status: 400 });
  }
  const days = parseDays(params.get("days"));
  if (days === null) {
    return Response.json({ error: "invalid_days" }, { status: 400 });
  }

  const keys = windowDays(days);
  // Over-fetch by a day and a half, then keep only the exact Dhaka calendar days.
  const since = new Date(Date.now() - (days + 1.5) * 24 * 60 * 60 * 1000);

  try {
    const db = await getDb();
    const grouped = await db
      .collection(COLLECTION)
      .aggregate([
        { $match: { synthetic: dataset === "synthetic", createdAt: { $gte: since } } },
        {
          $group: {
            _id: {
              day: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: INSIGHTS_TIME_ZONE } },
              triggerId: "$triggerId",
              action: "$action",
            },
            count: { $sum: 1 },
          },
        },
      ])
      .toArray();

    // Known ids/actions, days inside the window, nothing but the counts.
    const { rows, daily } = splitGrouped(grouped, keys);
    return Response.json({ dataset, days, rows, daily }, { headers: NO_STORE });
  } catch (err) {
    const code = typeof err?.code === "string" || typeof err?.code === "number" ? ` ${err.code}` : "";
    console.error(`[insights] query failed: ${err?.name ?? "Error"}${code}`);
    return Response.json({ dataset, days, rows: [], daily: [], unavailable: true }, { headers: NO_STORE });
  }
}

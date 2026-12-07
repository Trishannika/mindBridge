# Adding a trigger

1. **Logic:** In `lib/triggers.js`, add an entry to the `triggers` array: `{ id, guideline, cooldownMinutes, detect(ctx) }`. Put any threshold in `CONFIG` and any word list in `KEYWORDS`. The array order is the priority order.
2. **Texts:** In `data/nudgeTexts.js`, add an entry with the same `id`: `bn`, `en`, `why: { bn, en }`, and an optional `link`.
3. **Test:** In `lib/rules.test.mjs`, add a test that the new trigger fires and one that it does not.
4. **Run tests:** `node --test`
5. **Try it:** Run `npm run dev` and open http://localhost:3000/?debug=1. Use the fake hour and session fields if your trigger depends on time.

No UI code changes are needed. `components/NudgeCard.js` reads texts by trigger id.

**Phase 4 (statistics):** `lib/eventValidation.js` reads the trigger ids from `lib/triggers.js`, so `/api/nudge-log` accepts the new id automatically. Also:

- add the id to `KNOWN_TRIGGERS` in `app/api/nudge/route.js` (rewording),
- add a BN/EN label in `TEXT.*.triggers` in `app/insights/page.js`,
- add a `CHOICE_MIX` entry in `scripts/seed-demo-events.mjs`,
- update the expected id list in `lib/eventValidation.test.mjs`.

**Safety categories (not nudge triggers):** self-harm, harm to others, weapons and harmful substances are patterns in `lib/safetyCategories.js`, not entries in the `triggers` array. To add wording, add a pattern to the right category and language list, add a positive (and, if needed, a negative control) to `lib/safetyCategories.test.mjs`, then run `node --test` and `node scripts/rules-inventory.mjs` and update the table in `docs/RULES.md`. Never add methods or instructions; patterns only detect wording.

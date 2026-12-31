# Edit a food

Entry point: select the food row named `Edit <food name>` in Food journal.

Check at desktop and phone widths with enough rows to scroll. Open a row below the fold. The editor must appear in that list item, leaving the row visible and the rest of the page interactive. Cancel or press Escape and check that focus and scroll position return to the row. Repeat with Save changes. No modal or overlay should appear.

Create a catalog food (for example 150 g of raw apple) and a manual food on `2026-09-25`. On `/`, choose `Edit <catalog food>` in the journal. The panel shows the name read-only and `#edit-food-amount`; change it to `100` and save. The row's grams and kcal change, the totals follow, and `GET /v1/days/2026-09-25` shows the recalculated nutrients and `revision` 2.

On My Day, choose `Edit <manual food>`. A manual food's name is editable in `#edit-food-name`. Change `#edit-food-amount` (labelled `Amount in grams`, `Amount in millilitres`, or `Number of servings` by unit) and check `#edit-food-kcal` and the other nutrient fields scale with it. Change the time with the `Time eaten` picker (`#edit-food-time`), clear `#edit-food-fatG`, and choose `Save changes`. The row moves to the new time on the same day, and the day readback shows `fatG: null` and a `null` fat total.

For a conflict, open the edit panel, change the same entry through the API with its current revision, then save in the panel. The API edit is `PATCH /v1/food-entries/<id>` with `If-Match: "<revision>"`, an `Idempotency-Key`, and a full body like the create body: `occurredAt`, `timeZone`, and `food` (for the apple, `{"kind":"catalog","ref":{"provider":"ciqual","id":"13039","version":"2025"},"quantity":{"amount":120,"unit":"g"}}`). A body with only `food` gets 400 and creates no conflict. The toast reads `Revision conflict`, the panel stays open and restarts from the API's change, and the row shows it. Saving again from there succeeds. If the entry is deleted through the API instead, saving closes the panel with `Food entry not found`.

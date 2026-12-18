# Log again

Open `/` and choose `2026-09-25` with the `Choose log date` picker. Log the catalog apple at 08:15 (see [catalog-log.md](catalog-log.md)) and the manual `Verification oats` at 13:30 (see [manual-log.md](manual-log.md)); pick the time with `#palette-time` before saving. Check the time on each row and `392 of 2,000 kcal` under the remaining calories.

Log again always lands today at the current time. On a past day, open `Actions for Apple, flesh and skin, raw` and choose `Log again today` (on today choose `Log again now` instead). Check that the toast reads `Food added to today's log.` and 2026-09-25 keeps its two entries. The page calls `POST /v1/food-entries/<id>/repeats`, and `GET /v1/days/<today>` shows the new apple with the same nutrients and Ciqual `catalogRef` as the original. Use the date picker’s `Today` shortcut and delete that apple through `Actions for Apple, flesh and skin, raw` → `Delete`; the API reports no entries for today.

The journal places and times entries in each entry's recorded `timeZone`, not the browser's. An entry logged through the API at 13:00 `Asia/Tokyo` shows `13:00` in a browser running on Lisbon time.

`/food` is gone; opening it lands on `/`.

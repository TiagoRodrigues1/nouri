# Wearable import (Google Health)

Choose `Settings` then `Wearables` to open a page with a `Google Health` panel. Its state badge reads `Not set up`, `Not connected`, `Connected`, or `Sign in again`. `Not set up` shows setup guidance without import counts or action buttons. The other states show `Last successful sync` and one row per kind (`Imported sleep`, `Imported workouts`, `Imported steps and active energy`, `Imported heart rate`) counting sleep sessions, workouts, days of activity, and days of heart rate, plus an error line after a failed attempt. `Not connected` offers `Connect`; `Connected` offers `Sync now` and `Disconnect` (plus `Connect again` and a `Nouri cannot read …` note when Google granted only some kinds); `Sign in again` offers `Connect again` and `Disconnect`.

The default `control-nouri launch` run has no Google settings. There, check that the page reads `Not set up` and explains that settings go in `.env`.

To drive Connect without a Google account, start the fixture-backed app on the run's database. This replaces only the Google and Open Food Facts HTTP boundaries, so check [barcode lookup](barcode.md) on the default run. At startup the fixture server moves the sample records into the 30-day sync window. Read the `Google Health fixture days` line in `fake-google.log`. Use the first date (seven UTC days before startup) for `<day>` and the third for `<day+2>`. The original UTC offsets are preserved. The times below assume the browser is on UTC. In Europe/Lisbon during summer time, add one hour to the displayed times.

Start it in a subshell, as `launch` starts the app. Backgrounding `setsid` from the top-level shell lets it fork, so `$!` would record a parent that exits at once while the server keeps running.

```sh
source "/tmp/nouri-verify-$RUN_ID/env"
PORT2=<free port>
(CLERK_AUTHORIZED_PARTIES="http://127.0.0.1:$PORT2" PORT=$PORT2 \
  setsid node --import tsx tests/fake-google-server.ts > "/tmp/nouri-verify-$RUN_ID/fake-google.log" 2>&1 &
  echo $! > "/tmp/nouri-verify-$RUN_ID/fake-google-pid")
```

Sign the browser in on that port; the sign-in link works on any origin the app is served from:

```sh
"$CONTROL" browser "$RUN_ID" open "$("$CONTROL" sign-in-url "$RUN_ID" | sed "s#$NOURI_BASE_URL#http://127.0.0.1:$PORT2#")"
```

In the browser, route `https://accounts.google.com/**` to a 302 back to the request's `redirect_uri`. The `run-code` sandbox has no `URL`, so split the query string by hand. Include the same `state` and `code=4/fake-approved-<code_challenge>`. Choosing `Connect` then lands on `/overview` with the toast `Connected. Importing your sleep, workouts, steps, active energy, and heart rate…`, and syncs: `Google Health synced: 2 new sleep sessions, 2 new workouts, 2 new days of activity, 3 new days of heart rate.` On `<day>` the list shows `02:40 – 10:25`, `7 h 45 min · Google Fitbit Air · Google Health`, and a 45-minute nap, both with an `Imported` badge and no delete button. Manual sleep keeps its `Delete sleep …` button. The Activity section's Workouts tile on the same date reads `2 logged · 752 kcal · 8.02 km` and lists `Evening Run` (`21:30 · 40 min · 8.02 km · 512 kcal · Google Fitbit Air · Google Health`) and `Weights` (`01:00 · 50 min · 240 kcal · …`), each with an `Imported` badge. The weights started at 21:00 at -04:00, so they belong to `<day>` even though Lisbon time is past midnight. `GET /v1/overview/<day>` shows `sports.entries[].source` with `kind: "wearable"` and `title`, and `sports.entryCount` 2. Its `sleep.sessions[]` show `source.kind: "wearable"`, `timeZone: "-04:00"`, and the night's stages. The fixture server also seeds daily totals. On `<day>` the Overview's `Activity` tab shows `9,037 steps` against the `10,000 goal`, `413 kcal` active energy, and `58 bpm resting` with `Average 72 bpm` and `Range 48–161 bpm`. On `<day+2>` only `60 bpm resting` shows, with `No average or range for this day.`, `No steps imported for this day.`, and `No active energy imported for this day.` A day with nothing reads `—` in each tile, with `No workouts logged for this day.` and a "No … imported" line for steps, active energy, and heart rate. `GET /v1/overview/<day>` shows `activity` and `heartRate` with `provider: "google-health"`. `Sync now` then toasts `Google Health synced. No changes.` `Disconnect` opens a `Disconnect Google Health?` dialog (role `dialog`, not `alertdialog`) listing every imported count; its `Disconnect` button removes the imported sleep, workouts, and daily totals, leaves manual ones, and turns `activity` and `heartRate` to `null`.

For CSRF, open `/oauth/google-health/callback?state=forged&code=x`. The page toasts `That sign-in link expired or was opened in another browser…` and `GET /v1/integrations/google-health` still reports `connection: "not-connected"` (the page badge reads `Not connected`).

Evidence from this path is fixture-backed; never report it as a live Google sync. Before `control-nouri cleanup`, stop the fixture server's process group with `kill -- "-$(cat "/tmp/nouri-verify-$RUN_ID/fake-google-pid")"` and check that nothing listens on `$PORT2`.

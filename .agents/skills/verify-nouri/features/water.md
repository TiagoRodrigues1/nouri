# Log water

Start with no drinks on today's date and capture a screenshot of `section[aria-label="Water"]`, which shows progress, three quick-add tiles, and a collapsible drinks list once a drink is logged. Press `Ctrl+K` and choose `Add water` (see [command-palette.md](command-palette.md)). Press Enter on `Glass` (250 ml). Open it again and choose `Bottle` (500 ml). Open it a third time, type `330`, and press Enter on `Add 330 ml`. Each save closes the palette and shows `Water saved.` Alternatively, type `330 water` at the palette's root instead of the third save; it logs the same 330 ml in one step. The meter should show `1,080 ml / 2,000 ml` with default targets. Expand `3 drinks` to see the three rows in `Logged water`. Read `GET /v1/days/<today>` and assert `water.entryCount` is 3 and `water.totalMl` is 1080.

Choose the delete button whose accessible name starts with `Delete 500 ml of water`, reload the page, and check that the meter shows `580 ml` and `2 drinks` expands to two rows. Read the day again and confirm `water.totalMl` is 580. An empty day returns `water.totalMl: null` and the meter shows `0 ml`.

## Quick-add tiles

Start with no drinks on today's date. If the palette recipe above has run, delete its remaining drinks and confirm the day readback has `water.entryCount` 0 before continuing.

The card has three tiles named `Log 250 ml of water`, `Log 500 ml of water`, and `Log 1000 ml of water`. Hover a tile to preview the extra fill on the horizontal meter. Move away and check that the saved total is unchanged. Choose the 250, 500, and 1000 tiles in turn, waiting for each save to finish. Check `Water saved.`, `1,750 ml`, and `3 drinks`. Read `GET /v1/days/<today>` and assert `water.entryCount` is 3 and `water.totalMl` is 1750.

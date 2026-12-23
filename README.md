# Algorithm Watch

<!-- coolcode:guide -->
Filter the register by institution, status or personal-information use and open the original fields before exporting your selection. An unknown impact level means no verified assessment join is available; blank source fields remain unreported.
<!-- /coolcode:guide -->

A static index of the Government of Canada AI Register MVP. Search systems and filter by institution, reported status, personal information and verified impact level. Open any record to see its source fields, then export the filtered results to CSV.

```sh
python3 scripts/build.py
python3 -m http.server --directory dist 8000
```

The build retrieves the documented official CSV, checks its schema and unique identifiers, and publishes a local JSON index to `dist/`. Build from a saved source file with `python3 scripts/build.py --register path/to/official.csv`. The register may not be comprehensive. The source supplies status dates and personal-information fields, with blanks left as unreported.

`data/assessments.json` contains individually reviewed Algorithmic Impact Assessment joins. Each join requires an exact normalized register ID, name and institution match. Its level is transcribed from the impact level explicitly published in the linked official PDF. Unmatched levels remain unknown. The match coverage can be expanded by reviewing new published assessments.

Source: [Treasury Board of Canada Secretariat, Government of Canada AI Register MVP](https://open.canada.ca/data/dataset/fcbc0200-79ba-4fa4-94a6-00e32facea6b). Contains information licensed under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).

<!-- schedule-reliability -->
## Schedule reliability

GitHub Actions schedules refreshes through [pages.yml](.github/workflows/pages.yml). GitHub can disable public schedules after 60 days of inactivity. The weekly [schedule guard](.github/workflows/schedule-guard.yml) asks GitHub to keep the listed workflows and the guard itself enabled. It can restore workflows disabled for inactivity, respects manual disables and never collects data.

The [CoolCode VPS watchdog](https://github.com/jsdyer/jsdyer.github.io/tree/main/services/refresh-watchdog) checks the central registry every five minutes. With GitHub App access, it can request an overdue run through GitHub Actions after a grace period. A dispatch alone does not confirm publication. Compare the [run history](https://github.com/jsdyer/algorithmwatch/actions) with the [published freshness data](https://coolcode.ca/algorithmwatch/register.json).
<!-- /schedule-reliability -->

## Browser checks

After building, run `python3 tests/browser_smoke.py` with Playwright and Chromium installed. Set `CHROMIUM_PATH` to use a local Chromium executable. The check includes links to individual register entries, filtering, pagination, downloaded CSV contents and small-screen navigation.

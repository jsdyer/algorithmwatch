# Algorithm Watch

<!-- coolcode:guide -->
See how a handwritten census became searchable or how an airport kiosk checks a photo. Open either entry, compare what institutions reported and export both records. A blank answer means the register gives no answer. An unknown impact level means CoolCode has no verified assessment link.
<!-- /coolcode:guide -->

A static index of the Government of Canada AI Register MVP. Search systems and filter by institution, reported status, personal information and verified impact level. Open any record to see its source fields, then export the filtered results to CSV.

```sh
python3 scripts/build.py
python3 -m http.server --directory dist 8000
```

The build retrieves the documented official CSV, checks its schema and unique identifiers, and publishes a local JSON index to `dist/`. Build from a saved source file with `python3 scripts/build.py --register path/to/official.csv`. The register may not be comprehensive. The source supplies status dates and personal-information fields, with blanks left as unreported.

`data/assessments.json` contains individually reviewed Algorithmic Impact Assessment joins. Each join requires an exact normalized register ID, name and institution match. Its level is transcribed from the impact level explicitly published in the linked official PDF. Unmatched levels remain unknown. The match coverage can be expanded by reviewing new published assessments.

Source: [Treasury Board of Canada Secretariat, Government of Canada AI Register MVP](https://open.canada.ca/data/dataset/fcbc0200-79ba-4fa4-94a6-00e32facea6b). Contains information licensed under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).

## Everyday examples

Open [Census](https://coolcode.ca/algorithmwatch/#compare-census), [Face checks](https://coolcode.ca/algorithmwatch/#compare-faces), [Groceries](https://coolcode.ca/algorithmwatch/#compare-groceries) or [Benefits](https://coolcode.ca/algorithmwatch/#compare-benefits). Each question leads to two register entries with one external link for further exploration. Choose **Show both records** to clear other filters, inspect the two systems and export their rows. Remove the pair filter to resume exploring the whole register. The chart counts entries before the status filter.

Each example in `data/comparisons.json` includes two exact register IDs, a short summary of each entry and a reviewed source fingerprint. If a row disappears or a reviewed field changes, the weekly build omits that comparison until someone checks it again. The remaining register still publishes. To add or revise a pair, review the current descriptions, dates, results, personal information and notification fields plus the linked reference. Give the pair a unique slug. Calculate each `reviewed` value after checking the published record with this command, substituting its ID.

```sh
python3 -c "import json; from scripts.build import fingerprint; print(fingerprint(next(r for r in json.load(open('dist/register.json'))['records'] if r['id'] == '2526-LAC-BAC-008')))"
```

For the Record of Employment model, the [ESDC assessment record](https://open.canada.ca/data/en/dataset/daa9ca66-566f-4c2e-a285-d2e217c2a00f) and the register both describe comparing comments in block 18 with the reason in block 16. The assessment spells the title “Record of Employments”. Page 1 of its English PDF reports Level I and explains that the original form stays intact. The index links to the assessment and the PDF.

Run `python3 -m unittest discover -s tests -v` to check withdrawal of edited or missing examples. Rebuild and run the browser checks below. Push reviewed files to `main` to trigger the Pages build. Verify the comparison links, the current edition and the source checksum in the published `register.json`.

<!-- schedule-reliability -->
## Schedule reliability

GitHub Actions schedules refreshes through [pages.yml](.github/workflows/pages.yml). GitHub can disable public schedules after 60 days of inactivity. The weekly [schedule guard](.github/workflows/schedule-guard.yml) asks GitHub to keep the listed workflows and the guard itself enabled. It can restore workflows disabled for inactivity, respects manual disables and never collects data.

The [CoolCode VPS watchdog](https://github.com/jsdyer/jsdyer.github.io/tree/main/services/refresh-watchdog) checks the central registry every five minutes. With GitHub App access, it can request an overdue run through GitHub Actions after a grace period. A dispatch alone does not confirm publication. Compare the [run history](https://github.com/jsdyer/algorithmwatch/actions) with the [published freshness data](https://coolcode.ca/algorithmwatch/register.json).
<!-- /schedule-reliability -->

## Browser checks

After building, run `python3 tests/browser_smoke.py` with Playwright and Chromium installed. Set `CHROMIUM_PATH` to use a local Chromium executable. The check includes shared comparisons, keyboard controls, links to individual register entries, filtering, pagination, downloaded CSV contents and small-screen navigation.

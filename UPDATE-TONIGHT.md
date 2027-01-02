# Tonight in the private bar

More → Tonight’s pick opens the maker planner. Cabinet includes one-off checks and a pass through current stock. All drinks groups the in-rotation collection by readiness. See shop starts with one-ingredient suggestions. Tap a selected name to change servings or remove it. Sending is explicit and only adds the outstanding quantities as new Dashi items.

## Database rollout

Apply the three scripts in order against a disposable copy first. Apply to the shared Kura database only with the owner's approval.

1. `MIGRATION-BOTTLE-CHECK.sql` adds check timestamps, approximate opening dates, level and the atomic cabinet action.
2. `MIGRATION-TONIGHT.sql` adds private tasting records, separate planner verification flags and the missing ingredient classes, initially out of stock. For an audited cabinet, supply a JSON array of disputed labels in the transaction via `SET LOCAL daizu.check_first` immediately after `begin;` on first application. Without a baseline, every unverified on-hand item will need a check. Keep the household labels outside git. Existing on-hand values stay intact.
3. `MIGRATION-TONIGHT-SHOP.sql` adds the transactional Dashi preview and send function. It expects Dashi's week, menu and quantity fields.

The scripts are rerunnable. Fresh installs need these after the schema and private catalog import. Roll back the app independently if necessary. Leave additive tables, purchases, checks and tasting history in place.

## Scope

The guest board, Flight, order validation, house recipes, archived recipes and the separate bottle shopping plan stay unchanged. A stand-in applies to a private suggestion only. Opening dates are estimates from the three ranges. Running low describes stock qualitatively. An unchecked lemon is never assumed to be the last one. The planner does not count pours left in a bottle. A missing batch shows its inputs and must be marked ready separately. Unquantified inputs use “Check amount”. Unknown overlaps with an existing Dashi item are left for review.

## Rehearsal

Run the Next build with a disposable backend. Node's built-in test runner supports `node --test tests/*.mjs`. Set `DAIZU_INVENTORY` to an authorized inventory snapshot and `DAIZU_SCENARIO` to a JSON file with the arrays `planned`, `groceries` and `needsCheck`. Set `NODE_PATH` to local dependencies containing PGlite and `SHOP_PGLITE` to the absolute PGlite module path for the optional database checks. No book exports or private shopping lists belong in this repository.

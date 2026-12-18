# Activity 4 — Consolidation and Review Notes

This is a working review record based on the earlier FreshWash prototype inspected before the rebuild. The team should verify each finding against the final Git history and add the relevant commit hash after committing the correction.

| Principle checked | Problem found in the earlier prototype | Fix in this version | Commit |
|---|---|---|---|
| No DOM code in business logic | Pricing and validation were mixed into event-handling code. | `js/logic.js` contains pure pricing, validation and `Intl` formatting functions without DOM access. | Add after team commit |
| No model calls inside views | Earlier page code combined display and persistence responsibilities. | `js/views/` classes render UI and publish actions through `addHandler...` methods; `js/controller.js` calls `js/model.js`. | Add after team commit |
| No stray global state | Login and order data were held in page-level JavaScript and browser storage. | Client model encapsulates the token and current user; persistent application data is stored by the server in SQLite. | Add after team commit |
| One responsibility per module | The earlier controller and model interfaces were not consistently separated. | Logic, API model, controller, views, Express routes, auth middleware and database schema have separate modules. | Add after team commit |
| Server-side validation | Browser-only validation and `localStorage` were insufficient for a multi-user system. | Express routes validate order data and recalculate prices; JWT middleware and ownership checks protect resources. | Add after team commit |
| Secrets and authentication | The previous demo administrator credentials were hard-coded in frontend JavaScript. | Password hashes are stored in SQLite; the JWT signing secret and seed administrator password are read from `.env`. | Add after team commit |

## Review note

The previous AI-generated controller/model suggestion was rejected because it assumed method names and page element IDs that had not been verified against the actual project. The rebuilt code was written after inspecting the supplied project archive and the instructor's documentation template. The team must still run the system locally, test the API and review each module before claiming the work is complete.

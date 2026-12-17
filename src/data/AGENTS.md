# Data and persistence

- Keep `seed.json` as the single source for the demo dataset.
- Keep the browser repository small and version its localStorage key.
- Validate and calculate a candidate state before persisting it; publish to reactive state only after persistence succeeds.
- Report corrupt or unsupported saved state instead of silently replacing user data.
- Keep all business formulas in `src/domain` and avoid duplicating them here.

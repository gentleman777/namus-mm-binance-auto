# NAMUS MM — Binance Square Publisher

A scheduled text-post publisher for Binance Square using Binance's official Square Post skill scripts at runtime.

## Configuration

Add the repository secret `BINANCE_SQUARE_OPENAPI_KEY` in Settings → Secrets and variables → Actions. Never place the key in a file or commit.

The workflow is designed for 30 text posts per day in `Asia/Phnom_Penh`. It uses a prepared educational content queue and a local state file to prevent repeat publication for an already completed daily slot.

## Important

- This project publishes automatically when the scheduled workflow is active.
- The queue contains evergreen educational content, not live market news or real-time price analysis.
- Scheduled Actions can be delayed or skipped by GitHub; exact minute delivery is not guaranteed.
- Check the Actions tab for run results. Binance may reject posts under its content rules or account restrictions.
- Do not expose the API key. If it is exposed, rotate it in Binance Square Creator Center and update the GitHub secret.

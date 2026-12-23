# StaticBox Staging Check

Verify that your staging deployment renders the expected release marker in a real Chrome browser. The action checks the visible text using a StaticBox browser you control. It fails if the page returns an error, redirects to a different host or does not show the marker.

## First run

This first run checks our public sample page, so you can copy it without changes.

1. Open [StaticBox pipeline setup](https://staticbox.co/staging?ref=github_marketplace#pipeline), press **Open pipeline setup**, then **Create pipeline key**. Copy the key.
2. Close the panel, enter your email at the top of the page and type the code we send. The browser and its key then work free for seven days, no card. Without an email they stop after five minutes.
3. In your GitHub repository, open **Settings > Secrets and variables > Actions** and save the key as a repository secret named `STATICBOX_API_KEY`.
4. Save this file as `.github/workflows/staticbox-first-run.yml` on your default branch:

```yaml
name: StaticBox first run
on: workflow_dispatch
permissions: {}
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: staticbox-co/staging-check-action@v1.0.2
        with:
          api_key: ${{ secrets.STATICBOX_API_KEY }}
          allowed_host: staticbox.co
          page_url: https://staticbox.co/staging/demo
          expected_text: Staging example
```

5. In the **Actions** tab, choose **StaticBox first run** and press **Run workflow**. The log ends with `StaticBox found the release marker (HTTP 200).`

To see a failed check, change `expected_text` to `Release 2` and run it again. After the trial, StaticBox is $5 per month per browser.

## Check your own site

Set your exact staging hostname, the page and a text that changes with each release, such as a version number.

To catch missing data too, choose text that your page loads, such as a product name. A heading can still be there when the rest of the page is empty. [See an example](#see-it-catch-a-broken-page).

Use a box dedicated to CI if checks can run alongside other browser sessions. For a staging page that requires sign-in, sign in once in that box's live browser. Use this action on pages you operate or are authorized to test.

```yaml
name: Check staging release
on:
  workflow_dispatch:
    inputs:
      release_marker:
        description: Literal release text visible on the staging page
        required: true
        type: string
permissions: {}
concurrency:
  group: staging-browser-check
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: staticbox-co/staging-check-action@v1.0.2
        with:
          api_key: ${{ secrets.STATICBOX_API_KEY }}
          allowed_host: staging.example.com
          page_url: https://staging.example.com/releases
          expected_text: ${{ inputs.release_marker }}
```

The match is literal and case-sensitive within the first 50,000 characters of visible text. The action returns the page's `http_status` when the check succeeds. Workflow logs show the result without printing page text or the API key.

## Run after a staging deployment

If your deployment provider publishes [GitHub deployment statuses](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#deployment_status), run the check as soon as staging reports success. Render the full deployed commit SHA as visible text on your release page. Replace the example hostname and URL with your staging site. Use the same `staging` environment name your provider reports.

Save this as `.github/workflows/staging-smoke.yml` on the branch that you deploy from.

```yaml
name: Check deployed staging release
on: deployment_status
permissions: {}
concurrency:
  group: staging-browser-check
jobs:
  check:
    if: github.event.deployment_status.state == 'success' && github.event.deployment.environment == 'staging'
    runs-on: ubuntu-latest
    steps:
      - uses: staticbox-co/staging-check-action@v1.0.2
        with:
          api_key: ${{ secrets.STATICBOX_API_KEY }}
          allowed_host: staging.example.com
          page_url: https://staging.example.com/releases
          expected_text: ${{ github.event.deployment.sha }}
```

The deployment supplies the expected commit SHA. The workflow always opens the staging URL you configured. If your provider doesn't publish deployment statuses, use the manual example or add the same action step after your deploy step.

## Check again every morning

A page can break after the deploy, for example when an image or script goes missing. This workflow opens your page in the same Chrome on a timer. The run fails on console errors, failed requests and broken images, including those of other services the page loads.

It uses the `STATICBOX_API_KEY` secret from the first run. Save this as `.github/workflows/staticbox-repeat-check.yml` on your default branch and put your page in `STAGING_PAGE`:

```yaml
name: StaticBox repeat check
on:
  schedule:
    - cron: '17 7 * * 1-5' # weekdays at 07:17 UTC
  workflow_dispatch:
permissions: {}
concurrency:
  group: staging-browser-check
env:
  STAGING_PAGE: https://staticbox.co/staging/demo
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - name: Check the page in Chrome
        env:
          STATICBOX_API_KEY: ${{ secrets.STATICBOX_API_KEY }}
        run: |
          box() {
            curl -sS --fail-with-body --max-time 90 "https://staticbox.co/api/browser/$1" \
              -H "Authorization: Bearer $STATICBOX_API_KEY" \
              -H 'Content-Type: application/json' -d "$2" -o "$1.json" ||
              { echo "::error::StaticBox: $(jq -r '.error // "no answer"' "$1.json")"; exit 1; }
          }
          box navigate '{"url":"about:blank"}'
          box check_page "{\"url\":\"$STAGING_PAGE\"}"
          jq '{status, console_errors, bad_requests, broken_images}' check_page.json
          jq -e '.status == 200 and .console_errors + .bad_requests + .broken_images == []' check_page.json > /dev/null
```

Press **Run workflow** once in the **Actions** tab to try it. After that GitHub starts it at the time in `cron`, sometimes a few minutes late. The browser wakes up for each run, so you don't need to keep anything open.

### See it catch a broken page

These are two builds of our practice store's sale page. We left the prices file out of build 43 on purpose. Both pages answer HTTP 200.

[<img src="https://raw.githubusercontent.com/staticbox-co/staticbox/b0214150077ac14207a4be10afc2dfa7f47706b4/assets/staging-before-after.png" width="720" alt="Build 43 answers HTTP 200 but shows no products, and the check fails. Build 44 shows all six products, and the check passes.">](https://github.com/staticbox-co/staticbox/discussions/72)

Both are public, so you can try them. Set `STAGING_PAGE` to `https://build-43.practice-store-staging.pages.dev/sale`. The run fails and names the missing file:

```json
{
  "status": 200,
  "console_errors": [
    "Uncaught SyntaxError: Unexpected token '<', \"<!doctype \"... is not valid JSON",
    "Failed to load resource: the server responded with a status of 404 ()"
  ],
  "bad_requests": [
    "404 https://build-43.practice-store-staging.pages.dev/sale-prices.json"
  ],
  "broken_images": []
}
```

Change it to `https://build-44.practice-store-staging.pages.dev/sale`, where the file is in place, and the run passes with three empty lists.

The release marker check depends on the text you choose. On build 43, the heading `Winter sale` passes and the product name `Canvas Backpack` fails.

### Read the log

The log shows the error messages and asset addresses of your page. If it says `payment_required`, the free seven days are over: add a card in your box to continue.

## Netlify Deploy Previews

Use the [Netlify build plugin](NETLIFY.md) to check the exact preview deployment and report the result in Netlify.

## Support and privacy

For help with a staging check, email [StaticBox support](mailto:hello@staticbox.co). Use [security@staticbox.co](mailto:security@staticbox.co) for security reports.

[Service terms](https://staticbox.co/terms) · [Service privacy](https://staticbox.co/privacy)

## Local tests

Run `node --test` with Node.js 22 or higher.

[StaticBox documentation](https://staticbox.co/docs?ref=github_marketplace)

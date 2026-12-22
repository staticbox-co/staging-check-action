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

## Netlify Deploy Previews

Use the [Netlify build plugin](NETLIFY.md) to check the exact preview deployment and report the result in Netlify.

## Support and privacy

For help with a staging check, email [StaticBox support](mailto:hello@staticbox.co). Use [security@staticbox.co](mailto:security@staticbox.co) for security reports.

[Service terms](https://staticbox.co/terms) · [Service privacy](https://staticbox.co/privacy)

## Local tests

Run `node --test` with Node.js 22 or higher.

[StaticBox documentation](https://staticbox.co/docs?ref=github_marketplace)

# StaticBox Staging Check

Verify that your staging deployment renders the expected release marker in a real Chrome browser. The action checks the visible text using a StaticBox browser you control. It fails if the page returns an error, redirects to a different host or does not show the marker.

## Set up

1. Start a [StaticBox trial](https://staticbox.co/start?ref=github_marketplace). It's free for seven days, then $5 per month per browser.
2. Open **Connect agent** in your box and create a key. Store it as the Actions secret `STATICBOX_API_KEY`.
3. Set the page, exact staging hostname and expected text in your deployment workflow.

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

## Support and privacy

For help with a staging check, email [StaticBox support](mailto:hello@staticbox.co). Use [security@staticbox.co](mailto:security@staticbox.co) for security reports.

[Service terms](https://staticbox.co/terms) · [Service privacy](https://staticbox.co/privacy)

## Local tests

Run `node --test` with Node.js 22 or higher.

[StaticBox documentation](https://staticbox.co/docs?ref=github_marketplace)

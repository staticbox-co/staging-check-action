# StaticBox Staging Check

Check that a Netlify Deploy Preview renders the commit it was built from. StaticBox opens its immutable URL in Chrome and reports the result under **StaticBox Staging Check** in the deploy summary.

## Configure a project

1. Open [StaticBox pipeline setup](https://staticbox.co/staging?ref=netlify_extension#pipeline) and create a pipeline key.
2. In Netlify, set `STATICBOX_API_KEY` as a build secret on the project. Allow it only for trusted Deploy Previews.
3. Set `STATICBOX_NETLIFY_EXTENSION_ENABLED` to `1` for the project’s Deploy Preview builds.
4. Render `Release ` followed by Netlify’s `COMMIT_REF` as visible text. Set `STATICBOX_NETLIFY_PAGE_PATH` to the path of that page if it lives outside `/`.

The page must be available over HTTPS while signed out. The check runs after Netlify publishes the preview.

[Release marker example](https://dev.to/staticbox/check-the-commit-on-a-netlify-deploy-preview-in-chrome-3d8h) · [Support](mailto:hello@staticbox.co)

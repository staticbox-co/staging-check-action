# Check a Netlify Deploy Preview in Chrome

StaticBox opens the exact Netlify deployment in hosted Chrome after it goes live. It checks that the page returns a successful status and visibly renders the commit Netlify built.

## Install the build plugin

Extract the [version 1.0.0 package](https://github.com/staticbox-co/staticbox/releases/download/netlify-v1.0.0/netlify-plugin-staticbox-staging-check-1.0.0.tgz) into `plugins/staticbox-staging-check` inside your Netlify project’s base directory. Commit the extracted files alongside the project’s `netlify.toml`.

```sh
mkdir -p plugins/staticbox-staging-check
curl -fL -o staticbox-netlify-plugin.tgz \
  https://github.com/staticbox-co/staticbox/releases/download/netlify-v1.0.0/netlify-plugin-staticbox-staging-check-1.0.0.tgz
tar -xzf staticbox-netlify-plugin.tgz --strip-components=1 -C plugins/staticbox-staging-check
```

Add the following to `netlify.toml`.

```toml
[[context.deploy-preview.plugins]]
package = "./plugins/staticbox-staging-check"

  [context.deploy-preview.plugins.inputs]
  page_path = "/release.html"
```

If your preview already displays its release marker on the homepage, omit the inputs section. The default page is `/`.

## Set a key and render the marker

1. Open [StaticBox pipeline setup](https://staticbox.co/staging?ref=netlify_build_plugin#pipeline), start a trial, and create a pipeline key. The trial lasts seven days, then a browser costs $5 per month.
2. Add `STATICBOX_API_KEY` as a secret in the Netlify project’s environment variables. Scope it to Builds on trusted Deploy Previews. Keep it out of the repository and leave it unavailable to untrusted pull requests.
3. During your build, render `Release ` followed by Netlify’s `COMMIT_REF` in visible page text. For a static site, add this command to your build script after creating the publish directory. Replace `dist` with that directory.

```sh
printf '<!doctype html><html lang="en"><meta charset="utf-8"><title>Release</title><p>Release %s</p></html>\n' \
  "$COMMIT_REF" > dist/release.html
```

Open a trusted pull request and find **StaticBox Staging Check** in the Netlify deploy summary. The check uses Netlify’s immutable deploy URL, which stays on the commit being checked when a newer preview builds. A missing marker, page error, expired plan, or unexpected redirect appears as a post-deploy plugin failure. Netlify has already published the preview by that stage.

Use a browser box dedicated to CI when other work could run at the same time. Keep the release marker within the first 50,000 characters of visible page text.

[StaticBox support](mailto:hello@staticbox.co) · [Service privacy](https://staticbox.co/privacy)

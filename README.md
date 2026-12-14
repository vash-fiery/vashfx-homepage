# VashFX Homepage

A React and TypeScript homepage built with Vite and backed by a Cloudflare Worker. The VashFX landing page links to Vash Fiery’s GitHub projects, the homepage source, and issue reports. An optional connection check is available in the footer.

| Layer | Tooling |
| --- | --- |
| Frontend | `React` and `TypeScript`. |
| Build and local development | `Vite` with the React and Cloudflare plugins. |
| API and deployment | `Cloudflare Workers` and the Cloudflare CLI (`cf`). |
| Validation | `Oxlint`, `node:test`, and TypeScript build checks. |
| Runtime and packages | Node.js `24` or `26`, `npm`, and a committed lockfile. |

Read [package.json](package.json) for scripts and dependency ranges, and [package-lock.json](package-lock.json) for resolved versions.

[Setup](#get-started) · [Commands](#commands) · [API](#application-and-api-behavior) · [Configuration](#configuration-and-generated-types) · [Validation](#verify-changes) · [Deployment and CI](#deployment-and-ci)

## Get started

Install Git, Node.js 24 or 26, and npm. Both Node versions are exercised by [CI](.github/workflows/node.js.yml).

```sh
git clone https://github.com/vash-fiery/vashfx-homepage.git
cd vashfx-homepage
npm ci
npm run dev
```

Run commands from the repository root. Use `npm ci` for an unchanged manifest and lockfile; use `npm install` when intentionally changing dependencies.

Open the local URL printed by Vite. The [Vite configuration](vite.config.ts) loads the React and Cloudflare plugins, so the app and Worker are developed together. Edit [src/App.tsx](src/App.tsx) for the page or [worker/index.ts](worker/index.ts) for the API.

## Commands

Use the repository-local toolchain through the scripts in [package.json](package.json).

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Vite with the React and Cloudflare plugins. |
| `npm run lint` | Run Oxlint with [.oxlintrc.json](.oxlintrc.json). |
| `npm test` | Run client API and Worker handler tests with Node's test runner and TypeScript stripping. |
| `npm run build` | Generate Worker types with `cf workers types`, run `tsc -b` for the referenced TypeScript projects, then build with Vite into `.cloudflare/output/v1/`. |
| `npm run preview` | Build, then serve a local preview with Vite. |
| `npm run cf-typegen` | Run `cf workers types` to regenerate Worker runtime and environment declarations in `.cloudflare/types/`. |
| `npm run deploy` | Build, then publish the prebuilt Worker and assets with `cf deploy --prebuilt`. Requires Cloudflare access. |

Linting and test execution do not replace TypeScript checking; `npm run build` checks the app, Node tooling, and Worker projects referenced by [tsconfig.json](tsconfig.json).

## Project layout

| Path | Role |
| --- | --- |
| [src/main.tsx](src/main.tsx) | Mounts the React application. |
| [src/App.tsx](src/App.tsx) | VashFX landing page, project links, and optional connection check. |
| [src/api.ts](src/api.ts), [tests/api.test.ts](tests/api.test.ts) | Client API requests, cancellation, and regression tests. |
| [src/App.css](src/App.css), [src/index.css](src/index.css) | Application and global styles. |
| [public/](public/) | Static public files: favicon, the site logo (`logo.svg`), the BIMI email logo (`logo-bimi.svg`, SVG Tiny PS), the [404 page](public/404.html) and its stylesheet, and the [_headers](public/_headers) rules for static asset responses. |
| [worker/index.ts](worker/index.ts) | Worker entry point and exported `handleRequest` function. |
| [worker/index.test.ts](worker/index.test.ts) | Direct-handler API and route-boundary tests. |
| [vite.config.ts](vite.config.ts), [cloudflare.config.ts](cloudflare.config.ts) | Build plugins and persistent Worker configuration. |
| `.cloudflare/` | Ignored, generated build output (`output/v1/`) and runtime and binding types (`types/`). |
| [.github/workflows/](.github/workflows/) | CI, CodeQL scanning, and PR labeling. |
| [.github/dependabot.yml](.github/dependabot.yml) | Dependency update configuration. |
| [AGENTS.md](AGENTS.md), [SKILLS.md](SKILLS.md) | Repository policy, formatting defaults, and task workflows. |

## Application and API behavior

The homepage presents VashFX branding and links to existing GitHub destinations. It does not list or install individual userscripts. Open **Connection check** in the footer and click **Check connection** to request the same-origin path `/api/`. The check requires both a successful HTTP status and a string `name` in the JSON response.

| API button state | Display and behavior |
| --- | --- |
| Initial | Shows `Not checked`; no request has been made. |
| Loading | Shows `Checking…` and disables the button while the request is pending. |
| Success | Shows `Connected` and the returned `name`. |
| Request or response failure, including timeout | Displays `unavailable` and re-enables the button for retry. |

The request has a 10-second deadline that includes reading the response body. A stalled connection or body is canceled at the deadline, and its timer is cleared when the request settles.

The [Worker handler](worker/index.ts) matches the URL pathname. `/api/` paths accept only `GET` and `HEAD`:

| Request path | Direct-handler response |
| --- | --- |
| `/api/` | HTTP `200` with the JSON response below. |
| `/api/` paths with any other method (`POST`, `OPTIONS`, ...) | Empty HTTP `405` with `Allow: GET, HEAD`. |
| `/api/status?source=test` and other `/api/` paths | HTTP `200` with the same JSON; query strings do not change routing. |
| `/api`, `/apiary` | Empty HTTP `404`; these are outside the `/api/` namespace. |
| Other paths, including `/` | Empty HTTP `404` when passed directly to the handler. |

```json
{
  "name": "Cloudflare"
}
```

[cloudflare.config.ts](cloudflare.config.ts) runs the Worker first for `/api/*` and configures static assets with the `ASSETS` binding and `404-page` not-found handling. Requests that match no asset and are not under `/api/` get [public/404.html](public/404.html) with HTTP `404`; they do not reach the Worker. This includes `/api` and `/apiary`. Asset routing is separate from the handler: a direct-handler `404` for `/` does not mean the deployed homepage returns `404`.

## Configuration and generated types

[cloudflare.config.ts](cloudflare.config.ts) is the source of truth for persistent Worker configuration. The `cf` CLI and the Cloudflare Vite plugin both read it:

| Setting | Configured value |
| --- | --- |
| Worker name | `vashfx-homepage`. |
| Entry point | `worker/index.ts`. |
| Compatibility date | `2026-11-28`. |
| Compatibility flag | `nodejs_compat`. |
| Assets | Vite client build output, exposed through `ASSETS`. |
| Asset not-found handling | `404-page`, served from `public/404.html`. |
| Worker-first routes | `/api/*`. |
| Observability | `enabled: true`, with logs and traces persisted. |
| Source maps | Emitted by the Vite Worker build and uploaded by `cf deploy`. |

`npm run build` regenerates the Worker types before type-checking. To regenerate them on their own after changing bindings, compatibility settings, or runtime typing assumptions:

```sh
npm run cf-typegen
```

The generated `.cloudflare/types/index.d.ts` is ignored, not committed. It infers `Env` from `cloudflare.config.ts` and records the workerd version and compatibility settings in its runtime header. [tsconfig.worker.json](tsconfig.worker.json) includes it and uses `module: "preserve"` so its extensionless import of `cloudflare.config` resolves; otherwise `Env` silently widens to an index signature. Do not hand-edit generated declarations. See the dated [maintenance comparison](SKILLS.md#maintenance-drift-to-verify) before runtime or dependency maintenance.

### Environment settings

No root `.env` is tracked or required. The API button uses the same-origin path `/api/`, and the generated Worker environment contains only the `ASSETS` binding. The former API URL, PWA, and long-reply variables were unused and are no longer declared.

### Asset host

Production serves the built JS and CSS from `https://assets.vashfx.org`, a custom domain on the same `vashfx-homepage` Worker. Both hosts serve the same deployment, so the hashed files in the HTML always exist on the asset host.

[vite.config.ts](vite.config.ts) writes absolute asset URLs only when one of these applies:

| Build | Asset URLs |
| --- | --- |
| Workers Builds on `main` (`WORKERS_CI_BRANCH=main`) | `https://assets.vashfx.org/index-<hash>.js` |
| `ASSETS_ORIGIN=https://...` set explicitly | That origin. `ASSETS_ORIGIN=""` turns it off. |
| Everything else: local, GitHub Actions, preview branches | Same-origin `/index-<hash>.js` |

Vite's `build.assetsDir` is `''`, so hashed JS and CSS are written to the build root instead of an `assets/` folder. Preview branches stay same-origin because the asset host only has the production deployment's files. Public files such as `favicon.svg` always stay root-relative.

[public/_headers](public/_headers) sets three groups of headers:

| Rule | Headers |
| --- | --- |
| `/*` | `Content-Security-Policy`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`. The CSP allows scripts and styles only from `self` and `assets.vashfx.org`, plus the Cloudflare Web Analytics beacon (`static.cloudflareinsights.com` script, `cloudflareinsights.com` reports). `script-src` includes `'unsafe-inline'` because Cloudflare JavaScript Detections injects a per-request inline script that a static file cannot nonce. `style-src-attr 'unsafe-inline'` keeps Cloudflare's hidden AI Labyrinth link hidden. |
| `/index-*` | `Cache-Control: public, max-age=31536000, immutable` for Vite's content-hashed entry files. |
| `https://assets.vashfx.org/*` | `Access-Control-Allow-Origin: *` and `X-Robots-Tag: noindex`. |

The asset-host CORS header is needed by the cross-origin `crossorigin` script and stylesheet requests. A different `ASSETS_ORIGIN` host would need its own `_headers` rule. These rules apply only to static asset responses, not to Worker responses such as `/api/`.

Treat any future `VITE_*` values as public client configuration. Keep credentials out of them and all tracked files. Use ignored local secret files and Cloudflare secrets for private values. [.gitignore](.gitignore) ignores local `.env*` files except `.env.example`; it does not protect files that are already tracked.

## Verify changes

For executable code, configuration, dependency, or generated-type changes, run:

```sh
npm run lint
npm test
npm run build
```

The [Worker tests](worker/index.test.ts) cover `/api/`, `/api/status?source=test`, `/`, `/api`, and `/apiary`, including response bodies and JSON content type. They call `handleRequest` directly; they do not exercise browser interaction or Cloudflare's asset-routing layer.

The [client API tests](tests/api.test.ts) cover successful requests, HTTP and network failures, invalid JSON, invalid payloads, and deadlines for stalled response headers and bodies. [tsconfig.node.json](tsconfig.node.json) includes these tests in the TypeScript build checks.

For a local browser check with `npm run dev` or `npm run preview`:

1. Confirm that the counter starts at `0` and increments when clicked.
2. Click the API button and inspect the network request to `/api/`; the initial `Cloudflare` label alone does not verify API connectivity.
3. Confirm the loading/disabled state, successful response, and `unavailable` state after a failed request, invalid response, or 10-second timeout. Confirm the button becomes available for retry.
4. When changing assets or routing, check the homepage and the 404 page for an unknown path through the local server as well as the API routes.

For documentation-only changes, verify commands, links, paths, and behavior against their source files, then check whitespace and patch errors:

```sh
git diff --check
```

Lint, tests, build, and type generation may be skipped when executable inputs are unchanged. Report which checks ran and which were skipped.

## Deployment and CI

Before deploying, sign in with `cf auth login` (or set `CLOUDFLARE_API_TOKEN`) and confirm the target Cloudflare account and [Worker configuration](cloudflare.config.ts). Complete the validation above, then run:

```sh
npm run deploy
```

This command builds and publishes remotely. Use `npm run preview` for a local build preview.

| Automation | Current behavior |
| --- | --- |
| [CI](.github/workflows/node.js.yml) | Pushes and PRs to `main`, plus manual dispatch; runs `npm ci`, lint, tests, and build on Node.js `24` and `26`, then uploads `.cloudflare/output` as build artifacts. |
| [CodeQL](.github/workflows/codeql.yml) | Scans `javascript-typescript` and `actions` on pushes and PRs to `main`, plus a weekly schedule. |
| [Labeler](.github/workflows/labeler.yml) | Runs on `pull_request`. Applies the branch and path rules in [.github/labeler.yml](.github/labeler.yml), including `claude` for `claude/*` branches. When a same-repository, non-Dependabot PR is opened or reopened, it assigns the repository owner. |
| [Dependabot](.github/dependabot.yml) | Daily update checks configured for `npm`, `github-actions`, and `docker`. |
| Cloudflare Workers Builds | Reports `Workers Builds: vashfx-homepage` independently of GitHub Actions. |

Markdown-only changes also trigger CI. The Cloudflare deployment job in the Actions workflow is currently commented out; recheck the live workflow before relying on that behavior.

For Workers Builds, review the reported build/version details, any supplied preview URL, and the integration's branch/build/deploy settings. A successful check alone does not establish which version is live in production, and the commented Actions job does not control this separate integration.

The connected configuration inspected on 2026-12-14 runs `npm run build` followed by `npx cf deploy --prebuilt` for `main`. Other branches run `npm run build` followed by `npx cf workers versions create --prebuilt`, which uploads a preview version without moving traffic. Recheck these remote settings before publishing or merging changes.

Docker dependency updates are configured, but no `Dockerfile` is currently tracked.

## Contributing

Read [AGENTS.md](AGENTS.md) for repository policy and [SKILLS.md](SKILLS.md) for task-specific workflows. Use a topic branch and pull request, keep changes focused, and include the validation performed. Keep build output, the generated `.cloudflare/` directory, and secrets out of commits. Deployment is a separate action that must be explicitly requested.

Follow the [formatting policy](AGENTS.md#preferred-formatting) and [presentation workflow](SKILLS.md#formatting-and-presentation): compact native Markdown tables, monospace commands and values, and language-tagged code blocks. Rich-output card styling is defined in the policy; GitHub supplies the README's rendered theme and spacing.

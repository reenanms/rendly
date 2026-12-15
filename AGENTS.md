# AGENTS.md

Guidance and repository memory for AI coding agents working on `@reenanms/rendoc`.

## Project Overview

- **Package name:** `@reenanms/rendoc` (CLI binary: `rendoc`)
- **Purpose:** Generic Node.js CLI tool and library that reads JSON data and applies it to HTML templates to render **HTML** or **PDF** documents (via Puppeteer).
- **Domain boundary:** This is a **generic document/template renderer**. Do **not** introduce domain-specific terminology (such as CV/resume references) into code, templates, CLI flags, or documentation.
- **Language:** All code, identifiers, comments, CLI messages, tests, commit messages, and documentation **must be written in English**.

## Architecture & File Map

```text
bin/
  rendoc.js              # CLI entrypoint (#!/usr/bin/env node, MUST use LF line endings)
src/
  index.js               # Public library API facade (renderTemplate, buildDocument, generateDocument)
  engine.js              # Internal pure template parser & single-pass renderer (not publicly exported)
  paths.js               # Internal helpers for data/template/output path resolution (not publicly exported)
  pdf.js                 # Internal Puppeteer HTML-to-PDF conversion boundary (not publicly exported)
  init.js                # Internal starter scaffolding for `rendoc init` (not publicly exported)
test/
  index.test.js          # Unit & CLI integration tests using Node's built-in node:test runner
package.json             # Package metadata, exports map, files whitelist, scripts
biome.json               # Biome linter and formatter configuration (2 spaces, LF, single quotes)
.gitattributes           # Enforces LF line endings across platforms
```

## Public API Contract

`package.json` enforces `"exports": { ".": "./src/index.js" }`.

`src/index.js` **must only export** these three functions:

1. `renderTemplate(templateText, dataObject)` — synchronous in-memory template rendering, returns HTML string.
2. `buildDocument(dataInput, templateInput)` — reads JSON data file and HTML template (file path with or without `.html`, or folder containing `index.html`), returns HTML string.
3. `generateDocument({ data, template, output, format })` — async end-to-end document generation (`html` or `pdf`), writes output file and returns `{ dataPath, templatePath, outputPath, format }`.

Keep internal helpers (e.g., `initStarterFiles`, path resolvers, PDF converter, template engine internals) private inside `src/engine.js`, `src/paths.js`, `src/pdf.js`, and `src/init.js`. Do not expand the public export surface without explicit approval.

## Template Engine Semantics

- **Placeholders:** `${property}` and dot-separated nested paths `${parent.child}`.
- **Lists:** `${begin:<path>}...${end:<path>}` supports arrays of primitives (`${<path>}`) and arrays of objects (`${<path>.field}`), including nested lists.
- **Replacement safety:** Render placeholders in a single left-to-right token pass (so `$` sequences and literal `${...}` inside user data are never misinterpreted or re-evaluated), and resolve properties strictly via `Object.hasOwn` so inherited prototype properties never leak.
- **Missing values:** Missing/`null` scalar fields render as `""`; missing/non-array lists render nothing. Unclosed placeholders or list blocks throw explicit `Error`s.
- **Path resolution:** `resolveDataPath` and `resolveOutputPath` must not duplicate extensions (`.json`, `.html`, `.pdf`). `resolveTemplatePath` checks: (1) direct file path, (2) `<input>.html` if not already ending in `.html`, (3) `<dir>/index.html`.
- **CLI starter flow:** `rendoc init` creates `data.json` and `template.html` in the current working directory (refusing to overwrite existing files unless `-f` / `--force` is passed), so `rendoc init` followed by `rendoc` works out of the box with default options (`data`, `template`, `output`).

## Conventions & Packaging Rules

- **Module format:** CommonJS (`'use strict'`), targeting Node.js `>=22.12.0` (aligned with `puppeteer` and `commander` engine requirements).
- **Line endings:** Pure **LF (`\n`)** everywhere. Never introduce CRLF (`\r\n`), especially in `bin/rendoc.js`, as CRLF breaks the shebang on Linux/macOS.
- **npm tarball hygiene:**
  - `package.json` `"files"` is strictly whitelisted to `["bin/", "src/"]` (npm automatically includes `README.md`, `LICENSE`, and `package.json`).
  - Keep `AGENTS.md`, `biome.json`, `test/`, and local generated artifacts (`output.html`, `output.pdf`, `*.pdf`) **out** of the published tarball.
  - Never commit personal/sensitive data files or generated output files.
- **Dependencies:** Keep runtime dependencies minimal (`commander`, `puppeteer`) and devDependencies minimal (`@biomejs/biome` for linting/formatting; use built-in `node:test` and `node:assert/strict` for testing).
- **No debug noise:** Do not leave `console.log` statements inside `src/` (enforced by Biome `noConsole` override for `src/**`).

## Verification Workflow

Run these checks before committing or publishing:

```bash
npm run lint             # Must pass Biome lint & format checks (also runs in prepublishOnly & CI)
npm test                 # Must pass all tests (also runs automatically in prepublishOnly & CI)
npm audit                # Should report 0 vulnerabilities
npm pack --dry-run       # Verify tarball contents (no tests, AGENTS.md, biome.json, or stray files)
```

Every push/merge to `main` automatically triggers `.github/workflows/publish.yml`:

- If the `package.json` version is already published on npm, the workflow syncs the runner workspace to the latest published npm version, calculates the SemVer bump from commits since the latest `v*` tag using Conventional Commits (`<type>!:` / `BREAKING CHANGE:` → `major`, `feat:` → `minor`, otherwise → `patch`), bumps the version in the runner (`npm version --no-git-tag-version`), publishes to npm via Trusted Publishing (OIDC) without stored secrets (provenance disabled while the repository is private), and pushes only the `vX.Y.Z` tag (compatible with PR-protected `main` branches).
- If `package.json` was manually bumped to an unpublished version, that exact version is published as-is and tagged `vX.Y.Z`.
- You can also trigger publishing manually via `workflow_dispatch`.

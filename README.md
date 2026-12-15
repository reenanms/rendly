# rendly

[![npm version](https://img.shields.io/npm/v/rendly.svg)](https://www.npmjs.com/package/rendly)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://github.com/reenanms/rendly/blob/main/LICENSE)
[![Node.js](https://img.shields.io/node/v/rendly.svg)](https://nodejs.org/)

A lightweight Node.js CLI tool and library to render **HTML** and **PDF** documents by applying JSON data to HTML templates.

## Features

- **Simple template syntax**: scalar variables, nested dot-paths (`${author.name}`), primitive lists, object lists, and nested lists (`${begin:list}...${end:list}`).
- **HTML & PDF output**: generate standalone HTML files or render print-ready PDFs via Puppeteer.
- **Instant starter scaffolding**: run `rendly init` to create ready-to-edit `data.json` and `template.html` files in the current directory.
- **CLI & Programmatic API**: run directly via `npx` / global CLI or import into any Node.js project.
- **Safe rendering**: missing fields render cleanly as empty strings, and `$` characters in data values are preserved without corruption.

## Requirements

- **Node.js `>= 22.12.0`**
- PDF generation uses Puppeteer (headless Chromium), installed automatically with the package.

## Installation

Install globally to use the `rendly` command anywhere:

```bash
npm install -g rendly
```

Run directly without installing using `npx`:

```bash
npx rendly init
npx rendly
```

Install locally to use the programmatic API in a project:

```bash
npm install rendly
```

## Quick Start

Create starter `data.json` and `template.html` files in the current directory and render your first document:

```bash
rendly init
rendly
```

This generates `output.html` using `data.json` and `template.html`. To generate a PDF instead:

```bash
rendly -f pdf
```

## CLI Usage

```bash
rendly [options]
rendly init [options]
```

### Render Options

| Option | Description | Default |
| --- | --- | --- |
| `-d, --data <path>` | Path to the JSON data file (with or without `.json`) | `"data"` |
| `-t, --template <path>` | Path to an HTML file (with or without `.html`) or folder containing `index.html` | `"template"` |
| `-o, --output <path>` | Output file path (with or without extension) | `"output"` |
| `-f, --format <format>` | Output format: `html` or `pdf` | `"html"` |
| `-V, --version` | Output the version number | — |
| `-h, --help` | Display help information | — |

### `rendly init`

Creates starter `data.json` and `template.html` files in the current directory. Refuses to overwrite existing files unless `--force` (`-f`) is specified.

| Option | Description | Default |
| --- | --- | --- |
| `-f, --force` | Overwrite existing `data.json` and `template.html` files | `false` |

### Examples

```bash
# Create starter data.json and template.html in the current directory
rendly init

# Overwrite existing starter files
rendly init --force

# Render HTML using default data.json and template.html -> output.html
rendly

# Render PDF using default data.json and template.html -> output.pdf
rendly -f pdf

# Render using custom file paths
rendly -d report-data.json -t custom.html -o report -f pdf

# Render using a template folder (reads ./my-template/index.html)
rendly -d data.json -t ./my-template -o report
```

## Programmatic API

`rendly` exports three functions:

```js
const {
  renderTemplate,
  buildDocument,
  generateDocument
} = require('rendly');
```

### `renderTemplate(templateText, dataObject)`

Renders an HTML template string in memory using the provided data object and returns the rendered HTML string.

```js
const html = renderTemplate('<h1>${title}</h1><p>By ${author.name}</p>', {
  title: 'Quarterly Report',
  author: { name: 'Jane Doe' }
});
```

### `buildDocument(dataInput, templateInput)`

Reads a JSON data file and an HTML template (HTML file path with or without `.html`, or folder containing `index.html`) and returns the rendered HTML string.

```js
const html = buildDocument('./data.json', './template.html');

// Also accepts extensionless names or a template folder containing index.html
const htmlFromFolder = buildDocument('./data', './my-template');
```

### `generateDocument(options)`

Reads the JSON data file and template, renders the document, and writes the output file as HTML or PDF. Returns `Promise<{ dataPath, templatePath, outputPath, format }>`.

```js
const result = await generateDocument({
  data: './data.json',          // default: 'data'
  template: './template.html',  // default: 'template'
  output: './report',           // default: 'output'
  format: 'pdf'                 // 'html' | 'pdf', default: 'html'
});

console.log(result.outputPath); // './report.pdf'
```

## Template Syntax

Templates are plain HTML files with placeholders wrapped in `${...}`.

### Scalar & Nested Properties

Use dot notation to access nested fields:

```html
<h1>${title}</h1>
<p>${author.name} (${author.email})</p>
```

### Lists & Nested Lists

Use `${begin:<path>}` and `${end:<path>}` to iterate over arrays of primitives or objects:

```html
<div class="tags">
  ${begin:tags}
  <span>${tags}</span>
  ${end:tags}
</div>

${begin:sections}
<section>
  <h2>${sections.heading}</h2>
  <p>${sections.body}</p>
  <ul>
    ${begin:sections.items}
    <li>${sections.items}</li>
    ${end:sections.items}
  </ul>
</section>
${end:sections}
```

- Missing or `null` scalar fields render as empty strings (`""`).
- Missing, `null`, or non-array list values render nothing.
- Unclosed `${...}` placeholders or missing `${end:<path>}` tags throw an `Error`.

## Starter Example (`rendly init`)

Running `rendly init` creates `template.html` and a matching `data.json` showcasing `rendly`:

```json
{
  "title": "rendly",
  "subtitle": "Lightweight HTML & PDF Document Renderer",
  "license": "MIT",
  "author": {
    "name": "Renan Martins",
    "email": "reenanms@gmail.com",
    "githubHandle": "@reenanms",
    "githubUrl": "https://github.com/reenanms"
  },
  "links": {
    "repository": "https://github.com/reenanms/rendly",
    "npm": "https://www.npmjs.com/package/rendly"
  },
  "tags": ["Node.js", "CLI", "HTML", "PDF", "Puppeteer", "JSON Templates"],
  "summary": "A lightweight Node.js CLI tool and library that applies JSON data to plain HTML templates to generate standalone HTML files and print-ready PDF documents.",
  "sections": [
    {
      "heading": "Quick Start",
      "body": "Initialize starter files in the current directory and render your document in two commands:",
      "items": [
        "Run \"rendly init\" to create data.json and template.html in the current directory.",
        "Run \"rendly\" to generate output.html, or \"rendly -f pdf\" to generate output.pdf.",
        "Customize data.json and template.html freely, or pass custom paths with -d, -t, and -o."
      ]
    },
    {
      "heading": "Template Engine Capabilities",
      "body": "Author templates with plain HTML and CSS using a minimal, predictable placeholder syntax:",
      "items": [
        "Scalar and nested dot-path placeholders for structured JSON objects.",
        "Begin/end list blocks supporting arrays of primitives, arrays of objects, and nested lists.",
        "Safe rendering that preserves dollar signs (e.g., $100) and renders missing fields as empty strings."
      ]
    },
    {
      "heading": "Programmatic API",
      "body": "Use rendly directly inside any Node.js (>= 22.12.0) application:",
      "items": [
        "renderTemplate(templateText, dataObject) — synchronous in-memory HTML rendering.",
        "buildDocument(dataInput, templateInput) — loads JSON data and HTML template files into an HTML string.",
        "generateDocument({ data, template, output, format }) — writes HTML or PDF output files end to end."
      ]
    }
  ]
}
```

## License

MIT © [Renan Martins](https://github.com/reenanms)

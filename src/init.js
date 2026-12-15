'use strict';

const fs = require('node:fs');
const path = require('node:path');

const STARTER_DATA = {
  title: '@reenanms/rendoc',
  subtitle: 'Lightweight HTML & PDF Document Renderer',
  license: 'MIT',
  author: {
    name: 'Renan Martins',
    email: 'reenanms@gmail.com',
    githubHandle: '@reenanms',
    githubUrl: 'https://github.com/reenanms'
  },
  links: {
    repository: 'https://github.com/reenanms/rendoc',
    npm: 'https://www.npmjs.com/package/@reenanms/rendoc'
  },
  tags: ['Node.js', 'CLI', 'HTML', 'PDF', 'Puppeteer', 'JSON Templates'],
  summary:
    'A lightweight Node.js CLI tool and library that applies JSON data to plain HTML templates to generate standalone HTML files and print-ready PDF documents.',
  sections: [
    {
      heading: 'Quick Start',
      body: 'Initialize starter files in the current directory and render your document in two commands:',
      items: [
        'Run "rendoc init" to create data.json and template.html in the current directory.',
        'Run "rendoc" to generate output.html, or "rendoc -f pdf" to generate output.pdf.',
        'Customize data.json and template.html freely, or pass custom paths with -d, -t, and -o.'
      ]
    },
    {
      heading: 'Template Engine Capabilities',
      body: 'Author templates with plain HTML and CSS using a minimal, predictable placeholder syntax:',
      items: [
        'Scalar and nested dot-path placeholders for structured JSON objects.',
        'Begin/end list blocks supporting arrays of primitives, arrays of objects, and nested lists.',
        'Safe rendering that preserves dollar signs (e.g., $100) and renders missing fields as empty strings.'
      ]
    },
    {
      heading: 'Programmatic API',
      body: 'Use @reenanms/rendoc directly inside any Node.js (>= 22.12.0) application:',
      items: [
        'renderTemplate(templateText, dataObject) — synchronous in-memory HTML rendering.',
        'buildDocument(dataInput, templateInput) — loads JSON data and HTML template files into an HTML string.',
        'generateDocument({ data, template, output, format }) — writes HTML or PDF output files end to end.'
      ]
    }
  ]
};

const STARTER_TEMPLATE = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>\${title}</title>
  <style>
    :root {
      --primary: #0f172a;
      --accent: #2563eb;
      --text: #1e293b;
      --muted: #475569;
      --border: #e2e8f0;
      --surface: #f8fafc;
      --tag-bg: #eff6ff;
      --tag-border: #bfdbfe;
    }

    * {
      box-sizing: border-box;
    }

    body {
      font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Arial, sans-serif;
      color: var(--text);
      background: #ffffff;
      margin: 0;
      padding: 2.5rem 2rem;
      line-height: 1.65;
    }

    .container {
      max-width: 820px;
      margin: 0 auto;
    }

    header {
      border-bottom: 2px solid var(--border);
      padding-bottom: 1.5rem;
      margin-bottom: 1.75rem;
    }

    h1 {
      margin: 0 0 0.25rem 0;
      color: var(--primary);
      font-size: 2.1rem;
      letter-spacing: -0.02em;
    }

    .subtitle {
      margin: 0 0 0.9rem 0;
      color: var(--accent);
      font-size: 1.1rem;
      font-weight: 600;
    }

    .meta {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem 1.25rem;
      font-size: 0.92rem;
      color: var(--muted);
    }

    .meta a {
      color: var(--muted);
      text-decoration: none;
    }

    .meta a:hover {
      color: var(--accent);
      text-decoration: underline;
    }

    .tags {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
      margin-top: 1rem;
    }

    .tag {
      background: var(--tag-bg);
      color: var(--accent);
      border: 1px solid var(--tag-border);
      padding: 0.2rem 0.65rem;
      border-radius: 999px;
      font-size: 0.82rem;
      font-weight: 500;
    }

    .summary {
      background: var(--surface);
      border-left: 4px solid var(--accent);
      border-radius: 0 6px 6px 0;
      padding: 1rem 1.25rem;
      margin-bottom: 1.75rem;
    }

    .summary h2 {
      margin-top: 0;
    }

    section {
      margin-bottom: 1.5rem;
    }

    h2 {
      font-size: 1.18rem;
      color: var(--primary);
      margin: 0 0 0.45rem 0;
    }

    p {
      margin: 0 0 0.55rem 0;
    }

    ul {
      margin: 0.25rem 0 0 0;
      padding-left: 1.3rem;
    }

    li {
      margin-bottom: 0.35rem;
    }

    footer {
      margin-top: 2rem;
      padding-top: 1rem;
      border-top: 1px solid var(--border);
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 0.5rem 1rem;
      font-size: 0.85rem;
      color: var(--muted);
    }

    footer a {
      color: var(--accent);
      text-decoration: none;
    }

    footer a:hover {
      text-decoration: underline;
    }

    .footer-links {
      display: flex;
      gap: 1rem;
    }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <h1>\${title}</h1>
      <p class="subtitle">\${subtitle}</p>
      <div class="meta">
        <span>By <strong>\${author.name}</strong></span>
        <a href="mailto:\${author.email}">\${author.email}</a>
        <a href="\${author.githubUrl}">GitHub: \${author.githubHandle}</a>
      </div>
      <div class="tags">
        \${begin:tags}
        <span class="tag">\${tags}</span>
        \${end:tags}
      </div>
    </header>

    <section class="summary">
      <h2>Overview</h2>
      <p>\${summary}</p>
    </section>

    \${begin:sections}
    <section>
      <h2>\${sections.heading}</h2>
      <p>\${sections.body}</p>
      <ul>
        \${begin:sections.items}
        <li>\${sections.items}</li>
        \${end:sections.items}
      </ul>
    </section>
    \${end:sections}

    <footer>
      <span>\${license} License &copy; \${author.name}</span>
      <div class="footer-links">
        <a href="\${links.repository}">GitHub Repository</a>
        <a href="\${links.npm}">npm Package</a>
      </div>
    </footer>
  </div>
</body>
</html>
`;

const STARTER_FILES = [
  {
    name: 'data.json',
    content: `${JSON.stringify(STARTER_DATA, null, 2)}\n`
  },
  {
    name: 'template.html',
    content: STARTER_TEMPLATE
  }
];

function initStarterFiles({ cwd = process.cwd(), force = false } = {}) {
  const targets = STARTER_FILES.map((file) => ({
    name: file.name,
    filePath: path.join(cwd, file.name),
    content: file.content
  }));

  if (!force) {
    const existing = targets.filter((target) => fs.existsSync(target.filePath));
    if (existing.length > 0) {
      const names = existing.map((target) => target.name).join(', ');
      throw new Error(
        `Cannot initialize: file(s) already exist (${names}). Use --force (-f) to overwrite.`
      );
    }
  }

  for (const target of targets) {
    fs.writeFileSync(target.filePath, target.content, 'utf8');
  }

  return targets.map((target) => target.filePath);
}

module.exports = {
  STARTER_DATA,
  STARTER_TEMPLATE,
  initStarterFiles
};

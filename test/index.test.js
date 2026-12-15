'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');

const rendoc = require('../src');
const { renderTemplate, buildDocument, generateDocument } = rendoc;
const { initStarterFiles } = require('../src/init');

const CLI_PATH = path.join(__dirname, '..', 'bin', 'rendoc.js');

const SAMPLE_DATA = {
  title: 'Quarterly Report',
  subtitle: 'Platform Operations',
  author: {
    name: 'Jane Doe',
    email: 'jane@example.com'
  },
  tags: ['Node.js', 'Automation'],
  summary: 'Saved $100k via template automation.',
  sections: [
    {
      heading: 'Highlights',
      body: 'Key deliverables completed:',
      items: ['Improved throughput by 2x', 'Reduced costs by $50k']
    }
  ]
};

const SAMPLE_TEMPLATE = [
  '<h1>${title}</h1>',
  '<p>${author.name} (${author.email})</p>',
  '<p>${summary}</p>',
  '${begin:sections}',
  '<section><h2>${sections.heading}</h2><ul>',
  '${begin:sections.items}<li>${sections.items}</li>${end:sections.items}',
  '</ul></section>',
  '${end:sections}'
].join('');

function withTempDir(prefix, fn) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  try {
    return fn(tmpDir);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

async function withTempDirAsync(prefix, fn) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  try {
    return await fn(tmpDir);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

test('public API exports only renderTemplate, buildDocument, and generateDocument', () => {
  assert.deepEqual(Object.keys(rendoc).sort(), [
    'buildDocument',
    'generateDocument',
    'renderTemplate'
  ]);
});

test('renderTemplate replaces nested scalars, repeated variables, and preserves $ characters', () => {
  const tpl =
    '<h1>${title}</h1><a href="mailto:${author.email}">${author.email}</a><p>${summary}</p>';
  const output = renderTemplate(tpl, SAMPLE_DATA);

  assert.equal(
    output,
    '<h1>Quarterly Report</h1><a href="mailto:jane@example.com">jane@example.com</a><p>Saved $100k via template automation.</p>'
  );
});

test('renderTemplate renders primitive lists, object lists, and nested lists', () => {
  const tpl = [
    '${begin:tags}[${tags}]${end:tags}|',
    '${begin:sections}',
    '<div>${sections.heading}:',
    '${begin:sections.items}(${sections.items})${end:sections.items}',
    '</div>',
    '${end:sections}'
  ].join('');

  const output = renderTemplate(tpl, SAMPLE_DATA);
  assert.equal(
    output,
    '[Node.js][Automation]|<div>Highlights:(Improved throughput by 2x)(Reduced costs by $50k)</div>'
  );
});

test('renderTemplate renders missing scalar and list values as empty strings', () => {
  const tpl =
    '<p>${missing.field}</p>${begin:missing.list}<li>${missing.list}</li>${end:missing.list}';

  assert.equal(renderTemplate(tpl, {}), '<p></p>');
});

test('renderTemplate throws on unclosed variable placeholder', () => {
  assert.throws(() => renderTemplate('Hello ${name', {}), /Variable end not found/);
});

test('renderTemplate throws on unclosed list block', () => {
  assert.throws(
    () => renderTemplate('${begin:items}<li>${items}</li>', { items: ['a'] }),
    /List variable end not found/
  );
});

test('renderTemplate ignores inherited prototype properties', () => {
  const output = renderTemplate('<p>${toString}|${constructor}|${author.toString}</p>', {
    author: { name: 'Ada' }
  });

  assert.equal(output, '<p>||</p>');
});

test('renderTemplate does not re-evaluate placeholder syntax inside data values', () => {
  const output = renderTemplate('<p>${first}</p><p>${second}</p>', {
    first: 'Literal ${second}',
    second: 'SECRET'
  });

  assert.equal(output, '<p>Literal ${second}</p><p>SECRET</p>');
});

test('renderTemplate rejects non-string template inputs', () => {
  assert.throws(() => renderTemplate(null, {}), TypeError);
  assert.throws(() => renderTemplate(123, {}), TypeError);
});

test('buildDocument resolves direct HTML files, extensionless names, and template folders', () => {
  withTempDir('rendoc-build-', (tmpDir) => {
    const dataPath = path.join(tmpDir, 'data.json');
    const htmlFilePath = path.join(tmpDir, 'template.html');
    const folderPath = path.join(tmpDir, 'custom-dir');

    fs.writeFileSync(dataPath, JSON.stringify(SAMPLE_DATA), 'utf8');
    fs.writeFileSync(htmlFilePath, SAMPLE_TEMPLATE, 'utf8');
    fs.mkdirSync(folderPath);
    fs.writeFileSync(path.join(folderPath, 'index.html'), '<h1>${title}</h1>', 'utf8');

    const expected =
      '<h1>Quarterly Report</h1><p>Jane Doe (jane@example.com)</p><p>Saved $100k via template automation.</p><section><h2>Highlights</h2><ul><li>Improved throughput by 2x</li><li>Reduced costs by $50k</li></ul></section>';

    assert.equal(buildDocument(dataPath, htmlFilePath), expected);
    assert.equal(buildDocument(dataPath, path.join(tmpDir, 'template')), expected);
    assert.equal(buildDocument(dataPath, folderPath), '<h1>Quarterly Report</h1>');
  });
});

test('buildDocument throws an actionable error for missing data files', () => {
  withTempDir('rendoc-missing-data-', (tmpDir) => {
    const tplPath = path.join(tmpDir, 'template.html');
    fs.writeFileSync(tplPath, '<p>${title}</p>', 'utf8');

    assert.throws(
      () => buildDocument(path.join(tmpDir, 'missing-data'), tplPath),
      /Data file not found/
    );
  });
});

test('buildDocument throws an actionable error for missing templates', () => {
  withTempDir('rendoc-missing-tpl-', (tmpDir) => {
    const dataPath = path.join(tmpDir, 'data.json');
    fs.writeFileSync(dataPath, JSON.stringify(SAMPLE_DATA), 'utf8');

    assert.throws(() => buildDocument(dataPath, 'non-existent-template'), /rendoc init/);
  });
});

test('buildDocument includes file path when JSON data is malformed', () => {
  withTempDir('rendoc-bad-json-', (tmpDir) => {
    const dataPath = path.join(tmpDir, 'broken.json');
    const tplPath = path.join(tmpDir, 'template.html');
    fs.writeFileSync(dataPath, '{ invalid json', 'utf8');
    fs.writeFileSync(tplPath, '<p>${title}</p>', 'utf8');

    assert.throws(
      () => buildDocument(dataPath, tplPath),
      /Invalid JSON in data file.*broken\.json/
    );
  });
});

test('generateDocument rejects unsupported output formats', async () => {
  await assert.rejects(
    () => generateDocument({ data: 'data', template: 'template', output: 'out', format: 'docx' }),
    /Invalid output format/
  );
});

test('generateDocument avoids duplicating output file extension', async () => {
  await withTempDirAsync('rendoc-gen-ext-', async (tmpDir) => {
    const dataBase = path.join(tmpDir, 'report-data');
    const templateBase = path.join(tmpDir, 'report-template');
    fs.writeFileSync(`${dataBase}.json`, JSON.stringify(SAMPLE_DATA), 'utf8');
    fs.writeFileSync(`${templateBase}.html`, SAMPLE_TEMPLATE, 'utf8');

    const outWithExt = path.join(tmpDir, 'final.html');
    const result = await generateDocument({
      data: dataBase,
      template: templateBase,
      output: outWithExt,
      format: 'html'
    });

    assert.equal(result.outputPath, outWithExt);
    assert.ok(fs.existsSync(outWithExt));
    assert.match(fs.readFileSync(outWithExt, 'utf8'), /<h1>Quarterly Report<\/h1>/);
  });
});

test('generateDocument creates missing parent directories for nested output paths', async () => {
  await withTempDirAsync('rendoc-nested-out-', async (tmpDir) => {
    const dataPath = path.join(tmpDir, 'data.json');
    const tplPath = path.join(tmpDir, 'template.html');
    fs.writeFileSync(dataPath, JSON.stringify({ title: 'Nested Output' }), 'utf8');
    fs.writeFileSync(tplPath, '<h1>${title}</h1>', 'utf8');

    const nestedOut = path.join(tmpDir, 'dist', 'reports', 'summary');
    const result = await generateDocument({
      data: dataPath,
      template: tplPath,
      output: nestedOut,
      format: 'html'
    });

    const expectedPath = `${nestedOut}.html`;
    assert.equal(result.outputPath, expectedPath);
    assert.equal(fs.readFileSync(expectedPath, 'utf8'), '<h1>Nested Output</h1>');
  });
});

test('initStarterFiles checks all files before writing to avoid partial initialization', () => {
  withTempDir('rendoc-init-atomic-', (tmpDir) => {
    const templatePath = path.join(tmpDir, 'template.html');
    const dataPath = path.join(tmpDir, 'data.json');
    fs.writeFileSync(templatePath, 'custom-template', 'utf8');

    assert.throws(() => initStarterFiles({ cwd: tmpDir }), /template\.html/);
    assert.equal(fs.existsSync(dataPath), false);
    assert.equal(fs.readFileSync(templatePath, 'utf8'), 'custom-template');
  });
});

test('initStarterFiles overwrites existing files when force is true', () => {
  withTempDir('rendoc-init-force-', (tmpDir) => {
    const templatePath = path.join(tmpDir, 'template.html');
    const dataPath = path.join(tmpDir, 'data.json');
    fs.writeFileSync(templatePath, 'custom-template', 'utf8');

    initStarterFiles({ cwd: tmpDir, force: true });

    const data = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
    assert.equal(data.title, '@reenanms/rendoc');
    assert.equal(data.author.name, 'Renan Martins');
    assert.match(fs.readFileSync(templatePath, 'utf8'), /<!DOCTYPE html>/);
  });
});

test('CLI supports "rendoc init" followed by "rendoc" with zero flags', () => {
  withTempDir('rendoc-cli-flow-', (tmpDir) => {
    const initOut = execFileSync(process.execPath, [CLI_PATH, 'init'], {
      cwd: tmpDir,
      encoding: 'utf8'
    });
    assert.match(initOut, /data\.json/);
    assert.match(initOut, /template\.html/);
    assert.ok(fs.existsSync(path.join(tmpDir, 'data.json')));
    assert.ok(fs.existsSync(path.join(tmpDir, 'template.html')));

    execFileSync(process.execPath, [CLI_PATH], {
      cwd: tmpDir,
      encoding: 'utf8'
    });

    const outputHtmlPath = path.join(tmpDir, 'output.html');
    assert.ok(fs.existsSync(outputHtmlPath));
    const html = fs.readFileSync(outputHtmlPath, 'utf8');
    assert.match(html, /@reenanms\/rendoc/);
    assert.match(html, /Renan Martins/);
    assert.match(html, /reenanms@gmail\.com/);
    assert.match(html, /https:\/\/github\.com\/reenanms\/rendoc/);
    assert.doesNotMatch(html, /\$\{[^}]+\}/);
  });
});

test('CLI init refuses to overwrite existing files unless -f or --force is passed', () => {
  withTempDir('rendoc-cli-force-', (tmpDir) => {
    execFileSync(process.execPath, [CLI_PATH, 'init'], { cwd: tmpDir, encoding: 'utf8' });

    const dataPath = path.join(tmpDir, 'data.json');
    const templatePath = path.join(tmpDir, 'template.html');
    fs.writeFileSync(dataPath, '{"custom":true}', 'utf8');

    const failResult = spawnSync(process.execPath, [CLI_PATH, 'init'], {
      cwd: tmpDir,
      encoding: 'utf8'
    });
    assert.notEqual(failResult.status, 0);
    assert.match(failResult.stderr, /--force/);
    assert.equal(fs.readFileSync(dataPath, 'utf8'), '{"custom":true}');

    execFileSync(process.execPath, [CLI_PATH, 'init', '-f'], { cwd: tmpDir, encoding: 'utf8' });
    assert.equal(JSON.parse(fs.readFileSync(dataPath, 'utf8')).title, '@reenanms/rendoc');

    fs.writeFileSync(templatePath, '<p>custom</p>', 'utf8');
    execFileSync(process.execPath, [CLI_PATH, 'init', '--force'], {
      cwd: tmpDir,
      encoding: 'utf8'
    });
    assert.match(fs.readFileSync(templatePath, 'utf8'), /<!DOCTYPE html>/);
  });
});

test('CLI prints package version with --version', () => {
  const pkg = require('../package.json');
  const versionOut = execFileSync(process.execPath, [CLI_PATH, '--version'], { encoding: 'utf8' });
  assert.equal(versionOut.trim(), pkg.version);
});

test('intentional failure to verify PR check blocking', () => {
  assert.equal(1, 2);
});

test('CLI renders HTML with explicit -d, -t, -o, and -f options', () => {
  withTempDir('rendoc-cli-opts-', (tmpDir) => {
    fs.writeFileSync(path.join(tmpDir, 'doc.json'), JSON.stringify(SAMPLE_DATA), 'utf8');
    fs.writeFileSync(path.join(tmpDir, 'custom.html'), SAMPLE_TEMPLATE, 'utf8');

    execFileSync(
      process.execPath,
      [CLI_PATH, '-d', 'doc.json', '-t', 'custom.html', '-o', 'report', '-f', 'html'],
      { cwd: tmpDir, encoding: 'utf8' }
    );

    const outputHtmlPath = path.join(tmpDir, 'report.html');
    assert.ok(fs.existsSync(outputHtmlPath));
    const html = fs.readFileSync(outputHtmlPath, 'utf8');
    assert.match(html, /<h1>Quarterly Report<\/h1>/);
    assert.doesNotMatch(html, /\$\{[^}]+\}/);
  });
});

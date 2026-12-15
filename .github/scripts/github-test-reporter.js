'use strict';

const fs = require('node:fs');
const path = require('node:path');

function escapeAnnotationValue(value) {
  return String(value)
    .replaceAll('%', '%25')
    .replaceAll('\r', '%0D')
    .replaceAll('\n', '%0A');
}

function escapeAnnotationProperty(value) {
  return escapeAnnotationValue(value)
    .replaceAll(':', '%3A')
    .replaceAll(',', '%2C');
}

async function* githubTestReporter(source) {
  let passed = 0;
  let failed = 0;
  const failures = [];

  for await (const event of source) {
    if (event.type === 'test:pass' && event.data.nesting === 0) {
      passed += 1;
    } else if (event.type === 'test:fail' && event.data.nesting === 0) {
      failed += 1;
      const { name, file, line, column, details } = event.data;
      const err = details?.error;
      const cause = err?.cause ?? err;
      const message = cause?.message || err?.message || 'Test failed';
      const relFile = file ? path.relative(process.cwd(), file).replaceAll('\\', '/') : '';

      failures.push({ name, file: relFile, line, message });

      const props = [`title=${escapeAnnotationProperty(`Test failed: ${name}`)}`];
      if (relFile) {
        props.push(`file=${escapeAnnotationProperty(relFile)}`);
        if (line) props.push(`line=${line}`);
        if (column) props.push(`col=${column}`);
      }

      yield `::error ${props.join(',')}::${escapeAnnotationValue(message)}\n`;
    }
  }

  const summaryPath = process.env.GITHUB_STEP_SUMMARY;
  if (summaryPath) {
    const lines = [
      `### Tests (Node ${process.version})`,
      '',
      `- Passed: **${passed}**`,
      `- Failed: **${failed}**`
    ];

    if (failures.length > 0) {
      lines.push('', '#### Failing Tests', '');
      for (const failure of failures) {
        const loc = failure.file
          ? ` (\`${failure.file}${failure.line ? `:${failure.line}` : ''}\`)`
          : '';
        lines.push(`- **${failure.name}**${loc}`);
        lines.push('  ```text');
        for (const msgLine of String(failure.message).split(/\r?\n/)) {
          lines.push(`  ${msgLine}`);
        }
        lines.push('  ```');
      }
    }

    lines.push('');
    fs.appendFileSync(summaryPath, `${lines.join('\n')}\n`, 'utf8');
  }
}

module.exports = githubTestReporter;

'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { renderTemplate } = require('./engine');
const { resolveDataPath, resolveOutputPath, resolveTemplatePath } = require('./paths');
const { convertHtmlToPdf } = require('./pdf');

const SUPPORTED_FORMATS = new Set(['html', 'pdf']);

function parseJsonData(rawContent, dataPath) {
  try {
    return JSON.parse(rawContent);
  } catch (err) {
    throw new Error(`Invalid JSON in data file "${dataPath}": ${err.message}`);
  }
}

function buildDocument(dataInput, templateInput) {
  const dataPath = resolveDataPath(dataInput);
  const templatePath = resolveTemplatePath(templateInput);
  const dataObject = parseJsonData(fs.readFileSync(dataPath, 'utf8'), dataPath);
  const templateText = fs.readFileSync(templatePath, 'utf8');
  return renderTemplate(templateText, dataObject);
}

async function generateDocument({
  data = 'data',
  template = 'template',
  output = 'output',
  format = 'html'
} = {}) {
  const normalizedFormat = String(format).toLowerCase();
  if (!SUPPORTED_FORMATS.has(normalizedFormat)) {
    throw new Error(`Invalid output format "${format}". Expected "html" or "pdf".`);
  }

  const dataPath = resolveDataPath(data);
  const templatePath = resolveTemplatePath(template);
  const outputPath = resolveOutputPath(output, normalizedFormat);

  const [rawData, templateText] = await Promise.all([
    fs.promises.readFile(dataPath, 'utf8'),
    fs.promises.readFile(templatePath, 'utf8')
  ]);

  const dataObject = parseJsonData(rawData, dataPath);
  const htmlContent = renderTemplate(templateText, dataObject);

  await fs.promises.mkdir(path.dirname(outputPath), { recursive: true });

  if (normalizedFormat === 'html') {
    await fs.promises.writeFile(outputPath, htmlContent, 'utf8');
  } else {
    await convertHtmlToPdf(htmlContent, outputPath);
  }

  return { dataPath, templatePath, outputPath, format: normalizedFormat };
}

module.exports = {
  renderTemplate,
  buildDocument,
  generateDocument
};

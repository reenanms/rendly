'use strict';

const fs = require('node:fs');
const path = require('node:path');

function isExistingFile(filePath) {
  try {
    return fs.statSync(filePath).isFile();
  } catch {
    return false;
  }
}

function resolveDataPath(dataInput) {
  if (isExistingFile(dataInput)) {
    return dataInput;
  }

  if (!dataInput.toLowerCase().endsWith('.json')) {
    const withExt = `${dataInput}.json`;
    if (isExistingFile(withExt)) {
      return withExt;
    }
  }

  throw new Error(
    `Data file not found: "${dataInput}". Run "rendly init" to create starter files (data.json and template.html), or specify a valid JSON file path.`
  );
}

function resolveTemplatePath(templateInput) {
  if (isExistingFile(templateInput)) {
    return templateInput;
  }

  if (!templateInput.toLowerCase().endsWith('.html')) {
    const withExt = `${templateInput}.html`;
    if (isExistingFile(withExt)) {
      return withExt;
    }
  }

  const localFolderIndex = path.join(templateInput, 'index.html');
  if (isExistingFile(localFolderIndex)) {
    return localFolderIndex;
  }

  throw new Error(
    `Template not found: "${templateInput}". Run "rendly init" to create starter files (data.json and template.html), or specify a path to an HTML file or template folder.`
  );
}

function resolveOutputPath(outputInput, format) {
  const ext = `.${format}`;
  if (outputInput.toLowerCase().endsWith(ext)) {
    return outputInput;
  }
  return `${outputInput}${ext}`;
}

module.exports = {
  resolveDataPath,
  resolveOutputPath,
  resolveTemplatePath
};

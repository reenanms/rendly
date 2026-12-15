'use strict';

const VAR_START = '${';
const VAR_END = '}';
const LIST_BEGIN_PREFIX = 'begin:';
const LIST_END_PREFIX = 'end:';
const PROPERTY_SEPARATOR = '.';

function parseNextToken(text, startIndex) {
  const tokenStart = text.indexOf(VAR_START, startIndex);
  if (tokenStart === -1) {
    return null;
  }

  const closeIndex = text.indexOf(VAR_END, tokenStart + VAR_START.length);
  if (closeIndex === -1) {
    throw new Error(`Variable end not found: ${VAR_END}`);
  }

  const tokenEnd = closeIndex + VAR_END.length;
  const expression = text.slice(tokenStart + VAR_START.length, closeIndex);

  if (!expression.startsWith(LIST_BEGIN_PREFIX)) {
    return {
      startIndex: tokenStart,
      endIndex: tokenEnd,
      propertyPath: expression,
      isList: false
    };
  }

  const listPath = expression.slice(LIST_BEGIN_PREFIX.length);
  const closingTag = `${VAR_START}${LIST_END_PREFIX}${listPath}${VAR_END}`;
  const closingTagIndex = text.indexOf(closingTag, tokenEnd);
  if (closingTagIndex === -1) {
    throw new Error(`List variable end not found: ${closingTag}`);
  }

  return {
    startIndex: tokenStart,
    endIndex: closingTagIndex + closingTag.length,
    propertyPath: listPath,
    bodyText: text.slice(tokenEnd, closingTagIndex),
    isList: true
  };
}

function tokenizeTemplate(text) {
  const tokens = [];
  let cursor = 0;

  while (cursor < text.length) {
    const token = parseNextToken(text, cursor);
    if (token === null) {
      break;
    }
    tokens.push(token);
    cursor = token.endIndex;
  }

  return tokens;
}

function resolveOwnProperty(propertyPath, dataObject) {
  let value = dataObject;
  const segments = propertyPath.split(PROPERTY_SEPARATOR);

  for (const segment of segments) {
    if (value == null || typeof value !== 'object' || !Object.hasOwn(value, segment)) {
      return undefined;
    }
    value = value[segment];
  }

  return value;
}

function belongsToScope(propertyPath, scopePrefix) {
  if (scopePrefix === '') {
    return true;
  }
  const scopeName = scopePrefix.slice(0, -PROPERTY_SEPARATOR.length);
  return propertyPath === scopeName || propertyPath.startsWith(scopePrefix);
}

function renderScopedTemplate(templateText, dataObject, scopePrefix = '') {
  const tokens = tokenizeTemplate(templateText);
  let output = '';
  let cursor = 0;

  for (const token of tokens) {
    if (!belongsToScope(token.propertyPath, scopePrefix)) {
      continue;
    }

    output += templateText.slice(cursor, token.startIndex);

    if (token.isList) {
      const relativePath = token.propertyPath.slice(scopePrefix.length);
      const listValue = resolveOwnProperty(relativePath, dataObject);
      const items = Array.isArray(listValue) ? listValue : [];
      const childScopePrefix = `${token.propertyPath}${PROPERTY_SEPARATOR}`;

      for (const item of items) {
        output += renderScopedTemplate(token.bodyText, item, childScopePrefix);
      }
    } else {
      const value =
        scopePrefix === `${token.propertyPath}${PROPERTY_SEPARATOR}`
          ? dataObject
          : resolveOwnProperty(token.propertyPath.slice(scopePrefix.length), dataObject);

      output += value == null ? '' : String(value);
    }

    cursor = token.endIndex;
  }

  output += templateText.slice(cursor);
  return output;
}

function renderTemplate(templateText, dataObject) {
  console.log("intentional lint break")
  if (typeof templateText !== 'string') {
    throw new TypeError('Template must be a string.');
  }

  return renderScopedTemplate(templateText, dataObject, '');
}

module.exports = {
  renderTemplate
};

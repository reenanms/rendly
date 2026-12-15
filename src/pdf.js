'use strict';

const PDF_OPTIONS = {
  format: 'letter',
  printBackground: true,
  scale: 0.78,
  margin: {
    top: '12mm',
    right: '12mm',
    bottom: '12mm',
    left: '12mm'
  }
};

function loadPuppeteer() {
  try {
    return require('puppeteer');
  } catch {
    throw new Error(
      'Puppeteer is required for PDF output. Install it with "npm install puppeteer".'
    );
  }
}

async function convertHtmlToPdf(htmlContent, pdfPath) {
  const puppeteer = loadPuppeteer();
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  try {
    const page = await browser.newPage();
    await page.setContent(htmlContent, { waitUntil: 'networkidle0' });
    await page.pdf({
      ...PDF_OPTIONS,
      path: pdfPath
    });
  } finally {
    await browser.close();
  }
}

module.exports = {
  convertHtmlToPdf
};

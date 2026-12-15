#!/usr/bin/env node
'use strict';

const path = require('node:path');
const { Command } = require('commander');
const pkg = require('../package.json');
const { generateDocument } = require('../src');
const { initStarterFiles } = require('../src/init');

const program = new Command();

program
  .name('rendoc')
  .description(pkg.description)
  .version(pkg.version)
  .enablePositionalOptions()
  .option('-d, --data <path>', 'JSON data file path (with or without .json)', 'data')
  .option(
    '-t, --template <path>',
    'Template HTML file (with or without .html) or folder containing index.html',
    'template'
  )
  .option('-o, --output <path>', 'Output file path (with or without extension)', 'output')
  .option('-f, --format <format>', 'Output format: html or pdf', 'html')
  .action(async (options) => {
    const { dataPath, templatePath, outputPath } = await generateDocument({
      data: options.data,
      template: options.template,
      output: options.output,
      format: options.format
    });

    console.log(`Document generated: ${outputPath} (data: ${dataPath}, template: ${templatePath})`);
  });

program
  .command('init')
  .description('Create starter data.json and template.html files in the current directory')
  .option('-f, --force', 'Overwrite existing starter files', false)
  .action((options) => {
    const createdFiles = initStarterFiles({
      cwd: process.cwd(),
      force: options.force
    });

    console.log('Initialized starter files:');
    for (const filePath of createdFiles) {
      console.log(`  - ${path.basename(filePath)}`);
    }
    console.log('\nRun "rendoc" to generate output.html (or "rendoc -f pdf" for PDF).');
  });

program.parseAsync(process.argv).catch((err) => {
  console.error(`Error: ${err.message}`);
  process.exit(1);
});

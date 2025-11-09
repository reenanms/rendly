#!/usr/bin/env node

const ResumeBuilder = require('../lib/builder');
const path = require('path');

/**
 * CLI for Resume Builder
 */
function main() {
  const args = process.argv.slice(2);
  
  if (args.length < 3) {
    console.log('Usage: resume-builder <template-file> <data-file> <output-file>');
    console.log('');
    console.log('Arguments:');
    console.log('  template-file  Path to HTML template file');
    console.log('  data-file      Path to JSON data file');
    console.log('  output-file    Path to output HTML file');
    console.log('');
    console.log('Example:');
    console.log('  resume-builder template.html resume.json output.html');
    process.exit(1);
  }
  
  const [templatePath, dataPath, outputPath] = args;
  
  console.log('Resume Builder');
  console.log('==============');
  console.log(`Template: ${templatePath}`);
  console.log(`Data:     ${dataPath}`);
  console.log(`Output:   ${outputPath}`);
  console.log('');
  
  const result = ResumeBuilder.build(templatePath, dataPath, outputPath);
  
  if (result.success) {
    console.log('✓ Resume built successfully!');
    console.log(`Output saved to: ${result.outputPath}`);
    process.exit(0);
  } else {
    console.error('✗ Error building resume:');
    console.error(`  ${result.error}`);
    process.exit(1);
  }
}

main();

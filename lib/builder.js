const fs = require('fs');
const path = require('path');

/**
 * Resume Builder - Merges JSON data with HTML template
 */
class ResumeBuilder {
  /**
   * Replace variables in template with data from JSON
   * @param {string} template - HTML template content
   * @param {object} data - JSON data object
   * @returns {string} - Processed HTML
   */
  static replaceVariables(template, data) {
    let result = template;
    
    // Replace simple variables like {{variableName}}
    const variablePattern = /\{\{(\w+(?:\.\w+)*)\}\}/g;
    
    result = result.replace(variablePattern, (match, path) => {
      const keys = path.split('.');
      let value = data;
      
      for (const key of keys) {
        if (value && typeof value === 'object' && key in value) {
          value = value[key];
        } else {
          return match; // Return original if path not found
        }
      }
      
      return value !== undefined && value !== null ? value : match;
    });
    
    return result;
  }
  
  /**
   * Build resume from template and data files
   * @param {string} templatePath - Path to HTML template file
   * @param {string} dataPath - Path to JSON data file
   * @param {string} outputPath - Path to output HTML file
   */
  static build(templatePath, dataPath, outputPath) {
    try {
      // Read template file
      if (!fs.existsSync(templatePath)) {
        throw new Error(`Template file not found: ${templatePath}`);
      }
      const template = fs.readFileSync(templatePath, 'utf8');
      
      // Read data file
      if (!fs.existsSync(dataPath)) {
        throw new Error(`Data file not found: ${dataPath}`);
      }
      const dataContent = fs.readFileSync(dataPath, 'utf8');
      const data = JSON.parse(dataContent);
      
      // Merge template with data
      const result = this.replaceVariables(template, data);
      
      // Write output file
      const outputDir = path.dirname(outputPath);
      if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
      }
      fs.writeFileSync(outputPath, result, 'utf8');
      
      return { success: true, outputPath };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }
}

module.exports = ResumeBuilder;

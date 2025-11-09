# resume-builder

A simple CV/Resume builder that reads JSON data and merges it with HTML templates to generate beautiful resumes.

## Features

- 📝 Template-based resume generation
- 🔧 Simple variable replacement with `{{variableName}}` syntax
- 💻 Command-line interface
- 🎨 Support for nested object properties (e.g., `{{experience.company}}`)

## Installation

```bash
npm install
npm link  # Optional: to use the CLI globally
```

## Usage

### Command Line Interface

```bash
resume-builder <template-file> <data-file> <output-file>
```

**Arguments:**
- `template-file`: Path to HTML template file
- `data-file`: Path to JSON data file
- `output-file`: Path to output HTML file

**Example:**

```bash
node bin/resume-builder.js examples/templates/simple.html examples/data/resume.json output.html
```

Or if installed globally:

```bash
resume-builder examples/templates/simple.html examples/data/resume.json output.html
```

### Programmatic Usage

```javascript
const ResumeBuilder = require('./lib/builder');

ResumeBuilder.build(
  'examples/templates/simple.html',
  'examples/data/resume.json',
  'output.html'
);
```

## Template Syntax

Templates use double curly braces for variable replacement:

```html
<h1>{{name}}</h1>
<p>{{title}}</p>
```

You can also access nested properties:

```html
<p>{{experience.company}}</p>
<p>{{education.degree}}</p>
```

## Example Files

The repository includes example files in the `examples/` directory:

- `examples/templates/simple.html` - A simple resume template
- `examples/data/resume.json` - Sample resume data

## JSON Data Format

The JSON file should contain your resume information. Example:

```json
{
  "name": "John Doe",
  "title": "Software Engineer",
  "email": "john.doe@example.com",
  "experience": {
    "company": "Tech Corp",
    "position": "Senior Software Engineer"
  }
}
```

## License

ISC
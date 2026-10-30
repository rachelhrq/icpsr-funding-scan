const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const ORDER = ['format', 'scoring', 'normalize-grantsgov', 'normalize-sam', 'deadlines', 'merge', 'grantees', 'brief', 'page-diff', 'source-check', 'program-page', 'nih-guide', 'audience', 'summary', 'snapshot', 'search-terms', 'watch'];

function buildBundle() {
  const keywords = JSON.parse(fs.readFileSync(path.join(root, 'config/keywords.json'), 'utf8'));
  const funders = JSON.parse(fs.readFileSync(path.join(root, 'config/funders.json'), 'utf8'));
  const rules = JSON.parse(fs.readFileSync(path.join(root, 'config/orsp-rules.json'), 'utf8'));
  const config = { keywords: keywords.keywords, weights: keywords.weights, funders, orspRules: rules, audience: JSON.parse(fs.readFileSync(path.join(root, 'config/audience.json'), 'utf8')) };

  const parts = [`const CONFIG = ${JSON.stringify(config, null, 2)};`];
  for (const name of ORDER) {
    const src = fs.readFileSync(path.join(root, 'src', `${name}.js`), 'utf8')
      .replace(/^const \{[^}]*\} = require\([^)]*\);\n/gm, '')
      .replace(/^module\.exports = \{[^}]*\};\n?/gm, '')
      .replace(/^const NOT_STATED = .*\n/gm, '');
    parts.push(`// ---- ${name}.js ----\n${src}`);
  }
  parts.splice(1, 0, "const NOT_STATED = 'Not stated, see NOFO';");
  return parts.join('\n');
}

if (require.main === module) {
  fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
  fs.writeFileSync(path.join(root, 'dist/n8n-code-node-lib.js'), buildBundle());
  console.log('wrote dist/n8n-code-node-lib.js');
}

module.exports = { buildBundle };

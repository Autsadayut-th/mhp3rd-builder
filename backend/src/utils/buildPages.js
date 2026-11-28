const fs = require('node:fs');
const path = require('node:path');

const projectRoot = path.resolve(__dirname, '..', '..', '..');
const frontendDir = path.join(projectRoot, 'frontend');
const dataDir = path.join(projectRoot, 'backend', 'src', 'data');
const outputDir = path.join(projectRoot, 'dist');

fs.rmSync(outputDir, { recursive: true, force: true });
fs.cpSync(frontendDir, outputDir, { recursive: true });

const outputDataDir = path.join(outputDir, 'data');
fs.mkdirSync(outputDataDir, { recursive: true });
for (const fileName of fs.readdirSync(dataDir).filter((name) => name.endsWith('.json'))) {
  fs.copyFileSync(path.join(dataDir, fileName), path.join(outputDataDir, fileName));
}

fs.writeFileSync(
  path.join(outputDir, 'js', 'config.js'),
  [
    'window.APP_CONFIG = {',
    "  API_BASE_URL: '',",
    '  STATIC_API: true,',
    "  DATA_BASE_URL: 'data/'",
    '};',
    ''
  ].join('\n')
);
fs.writeFileSync(path.join(outputDir, '.nojekyll'), '');
console.log(`GitHub Pages site built at ${outputDir}`);

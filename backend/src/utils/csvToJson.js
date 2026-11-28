const fs = require('node:fs');
const path = require('node:path');

/**
 * Parse MH3rd armor CSV text into normalized JSON objects, removing exact duplicates.
 * @param {string} csvText
 * @returns {Array<object>}
 */
function parseArmorCsv(csvText) {
  const lines = csvText.trim().split(/\r?\n/).filter(Boolean);
  if (lines.length <= 1) return [];

  const headers = lines[0].split(',').map((h) => h.trim());
  const seen = new Set();
  const records = [];

  for (let i = 1; i < lines.length; i += 1) {
    const line = lines[i];
    if (seen.has(line)) continue;
    seen.add(line);

    const cols = line.split(',').map((c) => c.trim());
    const raw = {};
    headers.forEach((h, idx) => {
      raw[h] = cols[idx] ?? '';
    });

    const skills = [];
    for (let s = 1; s <= 4; s += 1) {
      const skillName = raw[`skill${s}_name`];
      const skillVal = Number.parseInt(raw[`skill${s}_value`], 10);
      if (skillName && !Number.isNaN(skillVal) && skillVal !== 0) {
        skills.push({ name: skillName, value: skillVal });
      }
    }

    records.push({
      id: records.length + 1,
      name: raw.name,
      series: raw.series,
      rank: raw.rank,
      class: raw.class,
      type: raw.type.toLowerCase(),
      slots: Number.parseInt(raw.slots, 10) || 0,
      skills,
      note: raw.note || ''
    });
  }

  return records;
}

if (require.main === module) {
  const inputArg = process.argv[2];
  if (!inputArg) {
    console.error('Usage: node csvToJson.js <path-to-csv>');
    process.exit(1);
  }
  const sourcePath = path.resolve(process.cwd(), inputArg);
  const outputPath = path.resolve(__dirname, '..', 'data', 'armors.json');
  const csvText = fs.readFileSync(sourcePath, 'utf8');
  const armors = parseArmorCsv(csvText);
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, JSON.stringify(armors, null, 2), 'utf8');
  console.log(`Converted ${armors.length} unique armor records -> ${outputPath}`);
}

module.exports = { parseArmorCsv };

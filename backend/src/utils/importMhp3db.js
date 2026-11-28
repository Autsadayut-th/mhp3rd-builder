const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const WEAPON_TYPES = [
  { key: 'GS', label: 'Great Sword', file: 'GS_data.js', varName: 'GS_data' },
  { key: 'LS', label: 'Long Sword', file: 'LS_data.js', varName: 'LS_data' },
  { key: 'SnS', label: 'Sword & Shield', file: 'SnS_data.js', varName: 'SnS_data' },
  { key: 'DB', label: 'Dual Blades', file: 'DB_data.js', varName: 'DB_data' },
  { key: 'Hammer', label: 'Hammer', file: 'Hammer_data.js', varName: 'Hammer_data' },
  { key: 'HH', label: 'Hunting Horn', file: 'HH_data.js', varName: 'HH_data' },
  { key: 'Lance', label: 'Lance', file: 'Lance_data.js', varName: 'Lance_data' },
  { key: 'GL', label: 'Gunlance', file: 'GL_data.js', varName: 'GL_data' },
  { key: 'SA', label: 'Switch Axe', file: 'SA_data.js', varName: 'SA_data' },
  { key: 'LBG', label: 'Light Bowgun', file: 'LBG_data.js', varName: 'LBG_data' },
  { key: 'HBG', label: 'Heavy Bowgun', file: 'HBG_data.js', varName: 'HBG_data' },
  { key: 'Bow', label: 'Bow', file: 'Bow_data.js', varName: 'Bow_data' }
];

function loadJsGlobal(filePath, normalizeConst = false) {
  let code = fs.readFileSync(filePath, 'utf8');
  if (normalizeConst) {
    code = code.replace(/^\s*const\s+/gm, 'var ');
  }
  const ctx = {};
  vm.runInNewContext(code, ctx);
  return ctx;
}

function parseCharmSkill(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const match = raw.trim().match(/^(.+?)\s+(-?\d+)$/);
  if (!match) return null;
  return { name: match[1].trim(), value: Number.parseInt(match[2], 10) };
}

function buildPreviewLookup(previewData) {
  const map = new Map();
  for (const [type, groups] of Object.entries(previewData || {})) {
    for (const [imgId, names] of Object.entries(groups || {})) {
      if (!Array.isArray(names)) continue;
      for (const name of names) {
        map.set(`${type}::${name}`, `${type}/${imgId}.png`);
      }
    }
  }
  return map;
}

function importMhp3db(sourceDir, outputDir) {
  const previewCtx = loadJsGlobal(path.join(sourceDir, 'preview_data.js'));
  const songCtx = loadJsGlobal(path.join(sourceDir, 'songlist.js'), true);
  const previewLookup = buildPreviewLookup(previewCtx.preview_data);
  const songMap = songCtx.songlist || {};

  const weapons = [];
  for (const wt of WEAPON_TYPES) {
    const dataCtx = loadJsGlobal(path.join(sourceDir, wt.file));
    const entries = Object.entries(dataCtx[wt.varName] || {});

    for (const [name, raw] of entries) {
      const notes = raw.Notes || null;
      weapons.push({
        id: weapons.length + 1,
        type: wt.key,
        typeLabel: wt.label,
        name,
        rarity: Number(raw.Rarity) || 1,
        attack: Number(raw.Attack) || 0,
        affinity: Number(raw.Affinity) || 0,
        slots: Number(raw.Slots) || 0,
        defense: Number(raw.Defense) || 0,
        special: raw.Special || '',
        sharpness: raw.Sharpness || null,
        notes,
        songs: notes && songMap[notes] ? songMap[notes] : null,
        shelling: raw.Shelling || null,
        phial: raw.Phial || null,
        reload: raw.Reload || null,
        recoil: raw.Recoil || null,
        drift: raw.Drift || null,
        ammo: raw.Ammo || null,
        rapidFire: raw['Rapid Fire'] || null,
        crouchFire: raw['Crouch Fire'] || null,
        arcShot: raw['Arc Shot'] || null,
        charge: raw.Charge || null,
        coatings: raw.Coatings || null,
        craft: raw.Craft || null,
        upgrade: raw.Upgrade || null,
        upgradesTo: Array.isArray(raw.UpgradesTo) ? raw.UpgradesTo : [],
        previewImage: previewLookup.get(`${wt.key}::${name}`) || null
      });
    }
  }

  const charmsCtx = loadJsGlobal(path.join(sourceDir, 'charms.js'), true);
  const rawCharms = charmsCtx.data || [];
  const charms = rawCharms.map((item, idx) => {
    const skills = [];
    const s1 = parseCharmSkill(item['Skill 1']);
    const s2 = parseCharmSkill(item['Skill 2']);
    if (s1) skills.push(s1);
    if (s2) skills.push(s2);

    return {
      id: idx + 1,
      name: item['Charm Name'] || '',
      slots: Number.parseInt(item['Charm Slot'], 10) || 0,
      table: Number.parseInt(item['Table No.'], 10) || 1,
      skills
    };
  });

  fs.mkdirSync(outputDir, { recursive: true });
  const weaponsPath = path.join(outputDir, 'weapons.json');
  const charmsPath = path.join(outputDir, 'charms.json');

  fs.writeFileSync(weaponsPath, JSON.stringify(weapons, null, 2), 'utf8');
  fs.writeFileSync(charmsPath, JSON.stringify(charms), 'utf8');

  return { weaponsCount: weapons.length, charmsCount: charms.length, weaponsPath, charmsPath };
}

if (require.main === module) {
  const sourceDir = process.argv[2];
  if (!sourceDir) {
    console.error('Usage: node importMhp3db.js <extracted-scripts-dir>');
    process.exit(1);
  }
  const outputDir = path.resolve(__dirname, '..', 'data');
  const result = importMhp3db(path.resolve(process.cwd(), sourceDir), outputDir);
  console.log(`Imported ${result.weaponsCount} weapons -> ${result.weaponsPath}`);
  console.log(`Imported ${result.charmsCount} charms -> ${result.charmsPath}`);
}

module.exports = { importMhp3db, parseCharmSkill };

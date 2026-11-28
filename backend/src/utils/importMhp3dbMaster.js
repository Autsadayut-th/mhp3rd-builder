const fs = require('node:fs');
const path = require('node:path');

const SKILL_ALIASES = {
  'recovery level': 'Rec Level',
  'high speed gathering': 'HiSpdGathr',
  'normal s add': 'NormalSAdd',
  'speedsetup': 'SpeedSetup',
  'spd setup': 'SpeedSetup',
  'speed setup': 'SpeedSetup',
  'backpacking': 'Backpackng',
  'ko technique': 'KO',
  'wind pressure': 'WindPress',
  'reload speed': 'Reload Spd',
  'reloadspd': 'Reload Spd',
  'pellet s up': 'PelletS Up',
  'pellet s add': 'PelletSAdd',
  'dragonres': 'Dragon Res',
  'drgn res': 'Dragon Res',
  'willpower recovery': 'Will Recov',
  'willpwr rec': 'Will Recov',
  'willpower rec': 'Will Recov',
  'recovery speed': 'Rec Speed',
  'lasting power': 'LastingPwr',
  'thunder res': 'ThunderRes',
  'fire attack': 'Fire Atk',
  'water attack': 'Water Atk',
  'thunder attack': 'Thundr Atk',
  'thunder atk': 'Thundr Atk',
  'ice atk': 'Ice Attack',
  'dragon attack': 'Dragon Atk',
  'constitution': 'Constitutn',
  'evaison': 'Evasion',
  'fatigue attack': 'FatigueAtk',
  'normalsup': 'NormalS Up',
  'normal s up': 'NormalS Up',
  'pierce s up': 'PierceS Up',
  'pierce s add': 'PierceSAdd',
  'hearing': 'HearProtct',
  'evadedist': 'Evade Dist',
  'evade distance': 'Evade Dist',
  'evadedist up': 'Evade Dist',
  'rapidfire': 'Rapid Fire',
  'punish draw': 'PunishDraw',
  'critical draw': 'Crit Draw',
  'bomb strength up': 'BombStrUp',
  'elemental atk up': 'Elemental',
  'blight proof': 'Blight Res',
  'artillery': 'Gunnery',
  'sheathing': 'Sheathe',
  'power c+': 'PowerCAdd',
  'para c+': 'ParalyCAdd',
  'sleep c+': 'SleepCAdd',
  'poison c+': 'PoisonCAdd',
  'exhaust c+': 'FatigeCAdd',
  'c.range c+': 'RazorCAdd'
};

function copyDirectoryRecursive(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  let count = 0;
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      count += copyDirectoryRecursive(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
      count += 1;
    }
  }
  return count;
}

function resolveItemIcon(icon, color, itemIconFiles) {
  if (!icon) return null;
  const candidate = `${icon}_${color || 'white'}.png`;
  if (itemIconFiles.has(candidate)) return `assets/icons/items/${candidate}`;
  const whiteFallback = `${icon}_white.png`;
  if (itemIconFiles.has(whiteFallback)) return `assets/icons/items/${whiteFallback}`;
  const grayFallback = `${icon}_gray.png`;
  if (itemIconFiles.has(grayFallback)) return `assets/icons/items/${grayFallback}`;
  const prefixMatch = [...itemIconFiles].find((f) => f.startsWith(`${icon}_`));
  return prefixMatch ? `assets/icons/items/${prefixMatch}` : null;
}

function importMhp3dbMaster(masterDir, backendDataDir, frontendAssetsDir) {
  const srcDataDir = path.join(masterDir, 'data');
  const srcIconsDir = path.join(srcDataDir, 'img', 'icons');
  const destIconsDir = path.join(frontendAssetsDir, 'icons');

  const copiedIcons = copyDirectoryRecursive(srcIconsDir, destIconsDir);
  const itemIconFiles = new Set(fs.readdirSync(path.join(destIconsDir, 'items')));
  const monsterIconFiles = new Set(fs.readdirSync(path.join(destIconsDir, 'monsters')));

  const rawItems = JSON.parse(fs.readFileSync(path.join(srcDataDir, 'items.json'), 'utf8'));
  const rawSkills = JSON.parse(fs.readFileSync(path.join(srcDataDir, 'skills.json'), 'utf8'));
  const rawDecorations = JSON.parse(fs.readFileSync(path.join(srcDataDir, 'decorations.json'), 'utf8'));
  const rawMonsters = JSON.parse(fs.readFileSync(path.join(srcDataDir, 'monsters.json'), 'utf8'));
  const rawMasterArmors = JSON.parse(fs.readFileSync(path.join(srcDataDir, 'armors.json'), 'utf8'));

  // 1. Items (813)
  const itemsById = new Map();
  const items = rawItems.map((it) => {
    const entry = {
      id: it.id,
      name: it.name?.hgg || `Item #${it.id}`,
      rarity: Number(it.rarity) || 1,
      value: Number(it.value) || 0,
      color: it.color || 'gray',
      icon: it.icon || '',
      iconPath: resolveItemIcon(it.icon, it.color, itemIconFiles),
      uses: it.uses || null
    };
    itemsById.set(entry.id, entry);
    return entry;
  });

  // 2. Skills (100 canonical skill trees, 1-based IDs)
  const skillsById = new Map();
  const skills = rawSkills.map((sk, idx) => {
    const id = idx + 1;
    const name = sk.name?.hgg || `Skill #${id}`;
    const bounds = (sk.bounds || []).map((b) => ({
      points: Number.parseInt(b.points, 10),
      activeName: b.name?.hgg || '',
      description: b.description || ''
    })).sort((a, b) => b.points - a.points);

    const entry = {
      id,
      name,
      copy: sk.copy || null,
      bounds
    };
    skillsById.set(id, entry);
    return entry;
  });

  // 3. Decorations (164 jewels)
  const decorations = rawDecorations.map((dec, idx) => ({
    id: idx + 1,
    name: dec.name?.hgg || `Jewel #${idx + 1}`,
    slots: Number(dec.slots) || 1,
    rarity: Number(dec.rarity) || 1,
    price: Number(dec.price) || 0,
    color: dec.color || 'gray',
    iconPath: resolveItemIcon('jewel', dec.color, itemIconFiles),
    skills: (dec.skills || []).map((s) => ({
      id: s.id,
      name: skillsById.get(s.id)?.name || `Skill #${s.id}`,
      points: Number(s.points) || 0
    })),
    create: (dec.create || []).map((recipe) =>
      recipe.map((mat) => {
        const item = itemsById.get(mat.id);
        return {
          id: mat.id,
          name: item?.name || `Item #${mat.id}`,
          count: Number(mat.count) || 1,
          iconPath: item?.iconPath || null
        };
      })
    )
  }));

  // 4. Monsters (60 monsters with drop tables)
  const resolveDrops = (arr) => (arr || []).map((drop) => {
    const item = itemsById.get(drop.id);
    return {
      itemId: drop.id,
      itemName: item?.name || `Item #${drop.id}`,
      iconPath: item?.iconPath || null,
      count: Number(drop.count) || 1,
      chance: Number(drop.chance) || 0
    };
  });

  const monsters = rawMonsters.map((m, idx) => {
    const name = m.name?.hgg || `Monster #${idx + 1}`;
    const iconFile = `${name.replace(/\s+/g, '_')}.png`;
    const iconPath = monsterIconFiles.has(iconFile) ? `assets/icons/monsters/${iconFile}` : null;

    const carves = (m.carves || []).map((c) => ({
      location: c.name?.hgg || 'Body',
      baby: resolveDrops(c.baby),
      low: resolveDrops(c.low),
      high: resolveDrops(c.high)
    }));

    const shinies = (m.shinies || []).map((s) => ({
      action: s.action?.hgg || 'Shiny Drop',
      low: resolveDrops(s.low),
      high: resolveDrops(s.high)
    }));

    const smallNames = new Set([
      'Felyne', 'Melynx', 'Altaroth', 'Bnahabra', 'Delex', 'Kelbi',
      'Anteka', 'Aptonoth', 'Aptanoth', 'Popo', 'Rhenoplos', 'Slagtoth',
      'Gagua', 'Jaggi', 'Jaggia', 'Baggi', 'Froggi', 'Giggi', 'Ludroth',
      'Uroktor', 'Bullfango', 'Zuwaroposu'
    ]);

    return {
      id: idx + 1,
      name,
      category: smallNames.has(name) ? 'Small' : 'Large',
      iconPath,
      carves,
      shinies
    };
  });

  // 5. Enrich existing armors.json with Defense, Elemental Res, Price, Craft materials
  const slotShortMap = { hlm: 'head', plt: 'chest', arm: 'arms', wst: 'waist', leg: 'legs' };
  const masterByName = new Map();
  const masterBySignature = new Map();

  for (const group of rawMasterArmors) {
    const slotType = slotShortMap[group.short];
    for (const piece of group.pieces || []) {
      const pieceName = piece.name?.hgg || '';
      const mappedSkills = (piece.skills || []).map((s) => ({
        name: skillsById.get(s.id)?.name || '',
        value: Number(s.points) || 0
      }));
      const enriched = {
        defense: Number(piece.defense) || 0,
        rarity: Number(piece.rarity) || 1,
        price: Number(piece.price) || 0,
        fireRes: Number(piece.fireRes) || 0,
        waterRes: Number(piece.waterRes) || 0,
        thunderRes: Number(piece.thunderRes) || 0,
        iceRes: Number(piece.iceRes) || 0,
        dragonRes: Number(piece.dragonRes) || 0,
        create: (piece.create || []).map((mat) => {
          const item = itemsById.get(mat.id);
          return {
            id: mat.id,
            name: item?.name || `Item #${mat.id}`,
            count: Number(mat.count) || 1,
            iconPath: item?.iconPath || null
          };
        })
      };
      if (pieceName) {
        masterByName.set(`${slotType}::${pieceName.toLowerCase()}`, enriched);
      }
      const sigSkills = mappedSkills
        .map((s) => `${s.name}:${s.value}`)
        .sort()
        .join('|');
      masterBySignature.set(`${slotType}::${piece.slots}::${sigSkills}`, enriched);
    }
  }

  const armorsPath = path.join(backendDataDir, 'armors.json');
  const existingArmors = JSON.parse(fs.readFileSync(armorsPath, 'utf8'));
  let armorsEnrichedCount = 0;

  const updatedArmors = existingArmors.map((armor) => {
    const byName = masterByName.get(`${armor.type}::${armor.name.toLowerCase()}`);
    const normSig = (armor.skills || [])
      .map((s) => {
        const canonical = SKILL_ALIASES[s.name.toLowerCase()] || s.name;
        return `${canonical}:${s.value}`;
      })
      .sort()
      .join('|');
    const match = byName || masterBySignature.get(`${armor.type}::${armor.slots}::${normSig}`);
    if (!match) return armor;
    armorsEnrichedCount += 1;
    return { ...armor, ...match };
  });

  fs.mkdirSync(backendDataDir, { recursive: true });
  fs.writeFileSync(path.join(backendDataDir, 'items.json'), JSON.stringify(items), 'utf8');
  fs.writeFileSync(path.join(backendDataDir, 'skills.json'), JSON.stringify({ skills, aliases: SKILL_ALIASES }, null, 2), 'utf8');
  fs.writeFileSync(path.join(backendDataDir, 'decorations.json'), JSON.stringify(decorations, null, 2), 'utf8');
  fs.writeFileSync(path.join(backendDataDir, 'monsters.json'), JSON.stringify(monsters, null, 2), 'utf8');
  fs.writeFileSync(armorsPath, JSON.stringify(updatedArmors, null, 2), 'utf8');

  return {
    copiedIcons,
    itemsCount: items.length,
    skillsCount: skills.length,
    decorationsCount: decorations.length,
    monstersCount: monsters.length,
    armorsEnrichedCount,
    armorsTotal: updatedArmors.length
  };
}

if (require.main === module) {
  const masterDir = process.argv[2] || 'C:/Users/Pc/Downloads/MHP3DB-master';
  const backendDataDir = path.resolve(__dirname, '..', 'data');
  const frontendAssetsDir = path.resolve(__dirname, '..', '..', '..', 'frontend', 'assets');
  const summary = importMhp3dbMaster(masterDir, backendDataDir, frontendAssetsDir);
  console.log(JSON.stringify(summary, null, 2));
}

module.exports = { importMhp3dbMaster, SKILL_ALIASES };

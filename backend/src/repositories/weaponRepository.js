const fs = require('node:fs');
const path = require('node:path');
const { createJsonRepository } = require('./jsonRepository');

function createWeaponRepository(dataFilePath, spriteFilePath = null) {
  const base = createJsonRepository(dataFilePath);
  let spriteCache = null;

  function getSprites() {
    if (spriteCache) return spriteCache;
    const target = spriteFilePath || path.join(path.dirname(dataFilePath), 'sprites.json');
    if (!fs.existsSync(target)) return {};
    spriteCache = JSON.parse(fs.readFileSync(target, 'utf8'));
    return spriteCache;
  }

  function getMetadata() {
    const weapons = base.findAll();
    const typeCounts = new Map();
    const rarities = new Set();
    const specials = new Set();

    for (const w of weapons) {
      if (!typeCounts.has(w.type)) {
        typeCounts.set(w.type, { key: w.type, label: w.typeLabel, count: 0 });
      }
      typeCounts.get(w.type).count += 1;
      rarities.add(w.rarity);
      if (w.special) {
        const elementName = w.special.split(' ')[0];
        if (elementName) specials.add(elementName);
      }
    }

    return {
      total: weapons.length,
      types: [...typeCounts.values()],
      rarities: [...rarities].sort((a, b) => a - b),
      specials: [...specials].sort()
    };
  }

  return {
    ...base,
    getMetadata,
    getSprites
  };
}

module.exports = { createWeaponRepository };

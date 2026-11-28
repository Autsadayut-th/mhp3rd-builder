const fs = require('node:fs');
const path = require('node:path');
const { createJsonRepository } = require('./jsonRepository');

function createCharmRepository(dataFilePath, kelbiFilePath = null) {
  const base = createJsonRepository(dataFilePath);
  let metaCache = null;
  let kelbiCache = null;

  function getKelbiRewards() {
    if (kelbiCache) return kelbiCache;
    const target = kelbiFilePath || path.join(path.dirname(dataFilePath), 'kelbiRewards.json');
    if (!fs.existsSync(target)) return [];
    kelbiCache = JSON.parse(fs.readFileSync(target, 'utf8'));
    return kelbiCache;
  }

  function getMetadata() {
    if (metaCache) return metaCache;
    const charms = base.findAll();
    const names = new Set();
    const tables = new Set();
    const skills = new Set();

    for (const c of charms) {
      if (c.name) names.add(c.name);
      if (c.table) tables.add(c.table);
      for (const s of c.skills || []) {
        if (s.name) skills.add(s.name);
      }
    }

    metaCache = {
      total: charms.length,
      rarities: [...names],
      tables: [...tables].sort((a, b) => a - b),
      skills: [...skills].sort((a, b) => a.localeCompare(b))
    };
    return metaCache;
  }

  function clearCache() {
    metaCache = null;
    kelbiCache = null;
    base.clearCache();
  }

  return {
    ...base,
    getMetadata,
    getKelbiRewards,
    clearCache
  };
}

module.exports = { createCharmRepository };

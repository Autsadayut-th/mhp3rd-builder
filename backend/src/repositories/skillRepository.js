const fs = require('node:fs');

function createSkillRepository(dataFilePath) {
  let cache = null;

  function load() {
    if (cache) return cache;
    if (!fs.existsSync(dataFilePath)) {
      cache = { skills: [], aliases: {}, byName: new Map() };
      return cache;
    }
    const raw = JSON.parse(fs.readFileSync(dataFilePath, 'utf8'));
    const skills = raw.skills || [];
    const aliases = raw.aliases || {};
    const byName = new Map();
    for (const sk of skills) {
      byName.set(sk.name.toLowerCase(), sk);
    }
    cache = { skills, aliases, byName };
    return cache;
  }

  function normalizeSkillName(name) {
    const trimmed = String(name || '').trim();
    if (!trimmed) return '';
    const { aliases, byName } = load();
    const lower = trimmed.toLowerCase();
    if (aliases[lower]) return aliases[lower];
    const direct = byName.get(lower);
    return direct ? direct.name : trimmed;
  }

  function resolveActiveSkill(skillName, points) {
    const canonical = normalizeSkillName(skillName);
    const { byName } = load();
    const def = byName.get(canonical.toLowerCase());
    if (!def || !Array.isArray(def.bounds)) return null;

    if (points >= 10) {
      const positives = def.bounds.filter((b) => b.points > 0 && points >= b.points).sort((a, b) => b.points - a.points);
      if (positives.length > 0) {
        return {
          skillName: canonical,
          activeName: positives[0].activeName,
          threshold: positives[0].points,
          points,
          type: 'positive',
          description: positives[0].description || '',
          descriptionEn: positives[0].descriptionEn || ''
        };
      }
    }

    if (points <= -10) {
      const negatives = def.bounds.filter((b) => b.points < 0 && points <= b.points).sort((a, b) => a.points - b.points);
      if (negatives.length > 0) {
        return {
          skillName: canonical,
          activeName: negatives[0].activeName,
          threshold: negatives[0].points,
          points,
          type: 'negative',
          description: negatives[0].description || '',
          descriptionEn: negatives[0].descriptionEn || ''
        };
      }
    }

    return null;
  }

  function findAll() {
    return load().skills;
  }

  return { findAll, normalizeSkillName, resolveActiveSkill };
}

module.exports = { createSkillRepository };

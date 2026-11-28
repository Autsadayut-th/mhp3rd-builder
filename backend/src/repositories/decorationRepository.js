const { createJsonRepository } = require('./jsonRepository');

function createDecorationRepository(dataFilePath) {
  const base = createJsonRepository(dataFilePath);

  function getMetadata() {
    const decs = base.findAll();
    const skills = new Set();
    const slots = new Set();
    for (const d of decs) {
      slots.add(d.slots);
      for (const s of d.skills || []) {
        if (s.points > 0) skills.add(s.name);
      }
    }
    return {
      total: decs.length,
      slots: [...slots].sort((a, b) => a - b),
      skills: [...skills].sort((a, b) => a.localeCompare(b))
    };
  }

  return { ...base, getMetadata };
}

module.exports = { createDecorationRepository };

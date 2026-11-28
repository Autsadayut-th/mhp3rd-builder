const { createJsonRepository } = require('./jsonRepository');

function createItemRepository(dataFilePath) {
  const base = createJsonRepository(dataFilePath);

  function getMetadata() {
    const items = base.findAll();
    const rarities = new Set();
    for (const it of items) {
      rarities.add(it.rarity);
    }
    return {
      total: items.length,
      rarities: [...rarities].sort((a, b) => a - b)
    };
  }

  return { ...base, getMetadata };
}

module.exports = { createItemRepository };

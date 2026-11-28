const { createJsonRepository } = require('./jsonRepository');

function createMonsterRepository(dataFilePath) {
  const base = createJsonRepository(dataFilePath);

  function getMetadata() {
    const monsters = base.findAll();
    const largeCount = monsters.filter((m) => m.category === 'Large').length;
    const smallCount = monsters.filter((m) => m.category === 'Small').length;
    return {
      total: monsters.length,
      categories: ['Large', 'Small'],
      counts: { Large: largeCount, Small: smallCount }
    };
  }

  return { ...base, getMetadata };
}

module.exports = { createMonsterRepository };

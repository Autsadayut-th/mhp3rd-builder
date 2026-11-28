const fs = require('node:fs');

/**
 * Shared in-memory cached JSON repository for array datasets.
 */
function createJsonRepository(dataFilePath) {
  let cache = null;

  function load() {
    if (cache) return cache;
    const raw = fs.readFileSync(dataFilePath, 'utf8');
    cache = JSON.parse(raw);
    return cache;
  }

  function clearCache() {
    cache = null;
  }

  function findAll() {
    return load();
  }

  function findById(id) {
    const numId = Number(id);
    if (!Number.isInteger(numId)) return null;
    return load().find((item) => item.id === numId) || null;
  }

  function findByIds(ids) {
    const idSet = new Set(ids.map(Number).filter(Number.isInteger));
    return load().filter((item) => idSet.has(item.id));
  }

  return {
    findAll,
    findById,
    findByIds,
    clearCache
  };
}

module.exports = { createJsonRepository };

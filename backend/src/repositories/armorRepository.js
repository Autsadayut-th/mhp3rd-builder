const { createJsonRepository } = require('./jsonRepository');

/**
 * Repository layer for armor data.
 */
function createArmorRepository(dataFilePath) {
  const base = createJsonRepository(dataFilePath);

  function getMetadata() {
    const armors = base.findAll();
    const types = new Set();
    const ranks = new Set();
    const classes = new Set();
    const series = new Set();

    for (const armor of armors) {
      if (armor.type) types.add(armor.type);
      if (armor.rank) ranks.add(armor.rank);
      if (armor.class) classes.add(armor.class);
      if (armor.series) series.add(armor.series);
    }

    return {
      total: armors.length,
      types: [...types],
      ranks: [...ranks],
      classes: [...classes],
      series: [...series].sort()
    };
  }

  return {
    ...base,
    getMetadata
  };
}

module.exports = { createArmorRepository };

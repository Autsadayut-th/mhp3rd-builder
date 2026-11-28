const { paginate } = require('../utils/pagination');

function createMonsterService(monsterRepository) {
  function listMonsters(filters = {}) {
    const { category = '', q = '', page = 1, limit = 60 } = filters;
    const normCat = String(category).trim().toLowerCase();
    const keyword = String(q).trim().toLowerCase();

    const filtered = monsterRepository.findAll().filter((m) => {
      if (normCat && m.category.toLowerCase() !== normCat) return false;
      if (keyword) {
        const dropNames = [
          ...(m.carves || []).flatMap((c) => [...c.baby, ...c.low, ...c.high].map((d) => d.itemName)),
          ...(m.shinies || []).flatMap((s) => [...s.low, ...s.high].map((d) => d.itemName))
        ];
        const haystack = [m.name, m.category, ...dropNames].join(' ').toLowerCase();
        if (!haystack.includes(keyword)) return false;
      }
      return true;
    });

    return paginate(filtered, page, limit, 200);
  }

  function getMonsterById(id) {
    return monsterRepository.findById(id);
  }

  function getMetadata() {
    return monsterRepository.getMetadata();
  }

  return { listMonsters, getMonsterById, getMetadata };
}

module.exports = { createMonsterService };

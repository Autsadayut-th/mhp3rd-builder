const { paginate } = require('../utils/pagination');

function createCharmService(charmRepository) {
  function listCharms(filters = {}) {
    const {
      skill = '',
      skill2 = '',
      minPoints = '',
      slots = '',
      table = '',
      rarity = '',
      q = '',
      page = 1,
      limit = 30
    } = filters;

    const normSkill1 = String(skill).trim().toLowerCase();
    const normSkill2 = String(skill2).trim().toLowerCase();
    const parsedMinPoints = minPoints !== '' ? Number.parseInt(minPoints, 10) : null;
    const parsedSlots = slots !== '' ? Number.parseInt(slots, 10) : null;
    const parsedTable = table !== '' ? Number.parseInt(table, 10) : null;
    const normRarity = String(rarity).trim().toLowerCase();
    const keyword = String(q).trim().toLowerCase();

    const filtered = charmRepository.findAll().filter((c) => {
      if (normRarity && c.name.toLowerCase() !== normRarity) return false;
      if (parsedSlots !== null && !Number.isNaN(parsedSlots) && c.slots < parsedSlots) return false;
      if (parsedTable !== null && !Number.isNaN(parsedTable) && c.table !== parsedTable) return false;

      if (normSkill1) {
        const match1 = (c.skills || []).find((s) => s.name.toLowerCase() === normSkill1);
        if (!match1) return false;
        if (parsedMinPoints !== null && !Number.isNaN(parsedMinPoints) && match1.value < parsedMinPoints) {
          return false;
        }
      }

      if (normSkill2) {
        const match2 = (c.skills || []).find((s) => s.name.toLowerCase() === normSkill2);
        if (!match2) return false;
      }

      if (keyword) {
        const text = [c.name, ...(c.skills || []).map((s) => `${s.name} ${s.value}`)].join(' ').toLowerCase();
        if (!text.includes(keyword)) return false;
      }

      return true;
    });

    return paginate(filtered, page, limit, 100);
  }

  function getCharmById(id) {
    return charmRepository.findById(id);
  }

  function getMetadata() {
    return charmRepository.getMetadata();
  }

  function findKelbiRewards(slotFilters = []) {
    const allRows = charmRepository.getKelbiRewards();
    const slotOptions = Array.from({ length: 10 }, (_, idx) => {
      const vals = new Set();
      for (const row of allRows) {
        vals.add(row.rewards[idx] || 'Empty');
      }
      return [...vals].sort((a, b) => a.localeCompare(b));
    });

    const items = allRows.filter((row) =>
      slotFilters.every((expected, idx) => {
        if (!expected || expected === 'Any') return true;
        return (row.rewards[idx] || 'Empty') === expected;
      })
    );

    const tables = [...new Set(items.map((r) => r.table))].sort((a, b) => a - b);

    return { items, tables, slotOptions };
  }

  return {
    listCharms,
    getCharmById,
    getMetadata,
    findKelbiRewards
  };
}

module.exports = { createCharmService };

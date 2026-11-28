const { paginate } = require('../utils/pagination');

function createDecorationService(decorationRepository) {
  function listDecorations(filters = {}) {
    const { skill = '', maxSlots = '', q = '', page = 1, limit = 50 } = filters;
    const normSkill = String(skill).trim().toLowerCase();
    const parsedMaxSlots = maxSlots !== '' ? Number.parseInt(maxSlots, 10) : null;
    const keyword = String(q).trim().toLowerCase();

    const filtered = decorationRepository.findAll().filter((d) => {
      if (parsedMaxSlots !== null && !Number.isNaN(parsedMaxSlots) && d.slots > parsedMaxSlots) return false;
      if (normSkill && !(d.skills || []).some((s) => s.points > 0 && s.name.toLowerCase() === normSkill)) return false;
      if (keyword) {
        const text = [d.name, ...(d.skills || []).map((s) => s.name)].join(' ').toLowerCase();
        if (!text.includes(keyword)) return false;
      }
      return true;
    });

    return paginate(filtered, page, limit, 200);
  }

  function getDecorationById(id) {
    return decorationRepository.findById(id);
  }

  function getMetadata() {
    return decorationRepository.getMetadata();
  }

  return { listDecorations, getDecorationById, getMetadata };
}

module.exports = { createDecorationService };

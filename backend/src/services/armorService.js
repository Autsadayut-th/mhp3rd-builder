const { paginate } = require('../utils/pagination');

/**
 * Business logic layer for armor queries, decorations, active skills, and defense stats.
 */
function createArmorService(
  armorRepository,
  charmRepository = null,
  decorationRepository = null,
  skillRepository = null
) {
  function listArmors(filters = {}) {
    const {
      type = '',
      rank = '',
      className = '',
      series = '',
      rarity = '',
      q = '',
      page = 1,
      limit = 100
    } = filters;

    const normalizedType = String(type).trim().toLowerCase();
    const normalizedRank = String(rank).trim().toLowerCase();
    const normalizedClass = String(className).trim().toLowerCase();
    const normalizedSeries = String(series).trim().toLowerCase();
    const parsedRarity = rarity !== '' ? Number.parseInt(rarity, 10) : null;
    const keyword = String(q).trim().toLowerCase();

    const filtered = armorRepository.findAll().filter((armor) => {
      if (normalizedType && armor.type.toLowerCase() !== normalizedType) return false;
      if (normalizedRank && armor.rank.toLowerCase() !== normalizedRank) return false;
      if (normalizedClass && !armor.class.toLowerCase().includes(normalizedClass)) return false;
      if (normalizedSeries && armor.series.toLowerCase() !== normalizedSeries) return false;
      if (parsedRarity !== null && !Number.isNaN(parsedRarity) && Number(armor.rarity || 1) !== parsedRarity) return false;
      if (keyword) {
        const haystacks = [
          armor.name,
          armor.series,
          ...armor.skills.map((s) => s.name)
        ].join(' ').toLowerCase();
        if (!haystacks.includes(keyword)) return false;
      }
      return true;
    });

    return paginate(filtered, page, limit, 1000);
  }

  function getArmorById(id) {
    return armorRepository.findById(id);
  }

  function getMetadata() {
    return armorRepository.getMetadata();
  }

  function normalizeName(name) {
    return skillRepository ? skillRepository.normalizeSkillName(name) : name;
  }

  function addSkillPoints(skillTotals, rawName, value) {
    if (!rawName || !value) return;
    const canonical = normalizeName(rawName);
    skillTotals.set(canonical, (skillTotals.get(canonical) || 0) + value);
  }

  function calculateArmorSkills(armorIds, charmId = null, decorationIds = []) {
    if (!Array.isArray(armorIds)) {
      const err = new Error('armorIds must be an array');
      err.statusCode = 400;
      throw err;
    }

    const validIds = armorIds.map(Number).filter((n) => Number.isInteger(n) && n > 0);
    const selectedArmors = armorRepository.findByIds(validIds);
    const selectedCharm = charmId && charmRepository ? charmRepository.findById(charmId) : null;

    const selectedDecorations = [];
    if (Array.isArray(decorationIds) && decorationRepository) {
      for (const decId of decorationIds) {
        const dec = decorationRepository.findById(decId);
        if (dec) selectedDecorations.push(dec);
      }
    }

    const skillTotals = new Map();
    let totalSlots = 0;
    let usedSlots = 0;
    let totalDefense = 0;
    const resistances = { fire: 0, water: 0, thunder: 0, ice: 0, dragon: 0 };

    for (const armor of selectedArmors) {
      totalSlots += armor.slots || 0;
      totalDefense += armor.defense || 0;
      resistances.fire += armor.fireRes || 0;
      resistances.water += armor.waterRes || 0;
      resistances.thunder += armor.thunderRes || 0;
      resistances.ice += armor.iceRes || 0;
      resistances.dragon += armor.dragonRes || 0;

      for (const skill of armor.skills || []) {
        addSkillPoints(skillTotals, skill.name, skill.value);
      }
    }

    if (selectedCharm) {
      totalSlots += selectedCharm.slots || 0;
      for (const skill of selectedCharm.skills || []) {
        addSkillPoints(skillTotals, skill.name, skill.value);
      }
    }

    for (const dec of selectedDecorations) {
      usedSlots += dec.slots || 1;
      for (const skill of dec.skills || []) {
        addSkillPoints(skillTotals, skill.name, skill.points);
      }
    }

    const skills = [...skillTotals.entries()]
      .map(([name, points]) => {
        const active = skillRepository ? skillRepository.resolveActiveSkill(name, points) : null;
        return {
          name,
          points,
          activeName: active ? active.activeName : null,
          activeType: active ? active.type : null,
          description: active ? active.description : null,
          descriptionEn: active ? active.descriptionEn : null
        };
      })
      .sort((a, b) => b.points - a.points || a.name.localeCompare(b.name));

    const activeSkills = skills
      .filter((s) => s.activeName)
      .map((s) => ({
        skillName: s.name,
        activeName: s.activeName,
        points: s.points,
        type: s.activeType,
        description: s.description,
        descriptionEn: s.descriptionEn
      }));

    return {
      selectedCount: selectedArmors.length,
      charm: selectedCharm,
      decorations: selectedDecorations,
      totalSlots,
      usedSlots,
      remainingSlots: totalSlots - usedSlots,
      totalDefense,
      resistances,
      activeSkills,
      skills
    };
  }

  return {
    listArmors,
    getArmorById,
    getMetadata,
    calculateArmorSkills
  };
}

module.exports = { createArmorService };

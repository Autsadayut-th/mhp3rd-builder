const { paginate } = require('../utils/pagination');

function createItemService(itemRepository) {
  function listItems(filters = {}) {
    const { rarity = '', q = '', page = 1, limit = 40 } = filters;
    const parsedRarity = rarity !== '' ? Number.parseInt(rarity, 10) : null;
    const keyword = String(q).trim().toLowerCase();

    const filtered = itemRepository.findAll().filter((it) => {
      if (parsedRarity !== null && !Number.isNaN(parsedRarity) && it.rarity !== parsedRarity) return false;
      if (keyword && !it.name.toLowerCase().includes(keyword)) return false;
      return true;
    });

    return paginate(filtered, page, limit, 100);
  }

  function getItemById(id) {
    return itemRepository.findById(id);
  }

  function getMetadata() {
    return itemRepository.getMetadata();
  }

  return { listItems, getItemById, getMetadata };
}

module.exports = { createItemService };

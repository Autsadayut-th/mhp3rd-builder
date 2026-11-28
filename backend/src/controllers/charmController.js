const { sendJson, sendError } = require('../utils/httpHelpers');

function createCharmController(charmService, corsOrigin = '*') {
  function getCharms(req, res, url) {
    const params = url.searchParams;
    const result = charmService.listCharms({
      skill: params.get('skill') || '',
      skill2: params.get('skill2') || '',
      minPoints: params.get('minPoints') || '',
      slots: params.get('slots') || '',
      table: params.get('table') || '',
      rarity: params.get('rarity') || '',
      q: params.get('q') || '',
      page: params.get('page') || '1',
      limit: params.get('limit') || '30'
    });
    sendJson(res, 200, { ok: true, data: result.items, meta: result.meta }, corsOrigin);
  }

  function getCharmMetadata(req, res) {
    sendJson(res, 200, { ok: true, data: charmService.getMetadata() }, corsOrigin);
  }

  function getCharmById(req, res, id) {
    const charm = charmService.getCharmById(id);
    if (!charm) {
      sendError(res, 404, 'Charm not found', corsOrigin);
      return;
    }
    sendJson(res, 200, { ok: true, data: charm }, corsOrigin);
  }

  function getKelbiRewards(req, res, url) {
    const params = url.searchParams;
    const slotFilters = Array.from({ length: 10 }, (_, i) => params.get(`r${i + 1}`) || 'Any');
    const result = charmService.findKelbiRewards(slotFilters);
    sendJson(res, 200, { ok: true, data: result }, corsOrigin);
  }

  return { getCharms, getCharmMetadata, getCharmById, getKelbiRewards };
}

module.exports = { createCharmController };

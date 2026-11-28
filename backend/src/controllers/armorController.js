const { sendJson, sendError, readJsonBody } = require('../utils/httpHelpers');

function createArmorController(armorService, corsOrigin = '*') {
  function getArmors(req, res, url) {
    const params = url.searchParams;
    const result = armorService.listArmors({
      type: params.get('type') || '',
      rank: params.get('rank') || '',
      className: params.get('class') || '',
      series: params.get('series') || '',
      rarity: params.get('rarity') || '',
      q: params.get('q') || '',
      page: params.get('page') || '1',
      limit: params.get('limit') || '1000'
    });

    sendJson(res, 200, { ok: true, data: result.items, meta: result.meta }, corsOrigin);
  }

  function getArmorMetadata(req, res) {
    const metadata = armorService.getMetadata();
    sendJson(res, 200, { ok: true, data: metadata }, corsOrigin);
  }

  function getArmorById(req, res, id) {
    const armor = armorService.getArmorById(id);
    if (!armor) {
      sendError(res, 404, 'Armor not found', corsOrigin);
      return;
    }
    sendJson(res, 200, { ok: true, data: armor }, corsOrigin);
  }

  async function calculateSkills(req, res) {
    try {
      const body = await readJsonBody(req);
      const result = armorService.calculateArmorSkills(
        body.armorIds,
        body.charmId || null,
        body.decorationIds || []
      );
      sendJson(res, 200, { ok: true, data: result }, corsOrigin);
    } catch (err) {
      const status = err.statusCode || 500;
      sendError(res, status, err.message || 'Failed to calculate skills', corsOrigin);
    }
  }

  return {
    getArmors,
    getArmorMetadata,
    getArmorById,
    calculateSkills
  };
}

module.exports = { createArmorController };

const { sendJson, sendError } = require('../utils/httpHelpers');

/**
 * Shared generic controller factory for read-only catalog resources
 * (monsters, decorations, items).
 */
function createResourceController(service, options = {}) {
  const {
    notFoundMessage = 'Resource not found',
    listFn = 'list',
    getByIdFn = 'getById',
    mapFilters = (params) => ({
      q: params.get('q') || '',
      page: params.get('page') || '1',
      limit: params.get('limit') || '50'
    }),
    corsOrigin = '*'
  } = options;

  function getList(req, res, url) {
    const result = service[listFn](mapFilters(url.searchParams));
    sendJson(res, 200, { ok: true, data: result.items, meta: result.meta }, corsOrigin);
  }

  function getMetadata(req, res) {
    sendJson(res, 200, { ok: true, data: service.getMetadata() }, corsOrigin);
  }

  function getById(req, res, id) {
    const item = service[getByIdFn](id);
    if (!item) {
      sendError(res, 404, notFoundMessage, corsOrigin);
      return;
    }
    sendJson(res, 200, { ok: true, data: item }, corsOrigin);
  }

  return { getList, getMetadata, getById };
}

module.exports = { createResourceController };

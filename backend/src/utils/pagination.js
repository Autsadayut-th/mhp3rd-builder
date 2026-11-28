/**
 * Shared pagination slice and metadata builder.
 */
function paginate(filtered, page = 1, limit = 50, maxLimit = 1000) {
  const parsedLimit = Number.parseInt(limit, 10);
  const safeLimit = Number.isNaN(parsedLimit) || parsedLimit <= 0
    ? Math.min(filtered.length || 1, maxLimit)
    : Math.min(parsedLimit, maxLimit);

  const parsedPage = Number.parseInt(page, 10);
  const safePage = Number.isNaN(parsedPage) || parsedPage < 1 ? 1 : parsedPage;

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));
  const offset = (safePage - 1) * safeLimit;
  const items = filtered.slice(offset, offset + safeLimit);

  return {
    items,
    meta: {
      total,
      page: safePage,
      limit: safeLimit,
      totalPages
    }
  };
}

module.exports = { paginate };

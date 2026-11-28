(function (global) {
  function getBaseUrl() {
    return (global.APP_CONFIG && global.APP_CONFIG.API_BASE_URL) || '';
  }

  function buildQuery(params = {}) {
    const search = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && String(value).trim() !== '') {
        search.set(key, String(value).trim());
      }
    });
    const qs = search.toString();
    return qs ? `?${qs}` : '';
  }

  async function requestJson(path, options = {}) {
    if (global.APP_CONFIG && global.APP_CONFIG.STATIC_API) {
      if (!global.StaticApi) throw new Error('Static API is not available');
      return global.StaticApi.request(path, options);
    }

    const url = `${getBaseUrl()}${path}`;
    const response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {})
      },
      ...options
    });

    const payload = await response.json().catch(() => null);
    if (!response.ok || (payload && payload.ok === false)) {
      const message = (payload && payload.error) || `HTTP ${response.status}`;
      throw new Error(message);
    }
    return payload;
  }

  global.HttpClient = { requestJson, buildQuery };
})(window);

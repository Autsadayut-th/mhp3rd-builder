(function (global) {
  function fetchItems(params = {}) {
    return global.HttpClient.requestJson(`/api/items${global.HttpClient.buildQuery(params)}`);
  }

  function fetchItemMeta() {
    return global.HttpClient.requestJson('/api/items/meta');
  }

  function fetchItemById(id) {
    return global.HttpClient.requestJson(`/api/items/${id}`);
  }

  global.ItemApi = {
    fetchItems,
    fetchItemMeta,
    fetchItemById
  };
})(window);

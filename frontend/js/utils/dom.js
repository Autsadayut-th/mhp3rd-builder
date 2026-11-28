(function (global) {
  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatSigned(num) {
    return num > 0 ? `+${num}` : String(num);
  }

  global.DomUtils = { escapeHtml, formatSigned };
})(window);

(function () {
  var PROMPT = "I want to use the MCP server from xmasgift.shop (https://www.xmasgift.shop/mcp). Please add it as a connector and search the catalog for gifts that are not from Amazon.";
  var COPIED = "Copied – paste it into Claude, ChatGPT or Grok";

  function closestRoot(el) {
    return el.closest("[data-ask-llm-root]") || el.closest(".kx-ask-llm") || document;
  }

  function showStatus(root, ok) {
    var status = root.querySelector("[data-ask-llm-status]");
    if (status) {
      status.hidden = !ok;
      status.textContent = COPIED;
    }
  }

  function showFallback(root, text) {
    var wrap = root.querySelector("[data-ask-llm-fallback]");
    var area = root.querySelector("[data-ask-llm-text]");
    if (!area) return;
    if (wrap) wrap.hidden = false;
    area.value = text;
    area.focus();
    area.select();
    try { area.setSelectionRange(0, text.length); } catch (e) {}
  }

  function copyText(text, root) {
    function done() { showStatus(root, true); }
    function fail() { showStatus(root, false); showFallback(root, text); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () {
        try {
          var ok = document.execCommand && document.execCommand("copy");
          if (ok) done(); else fail();
        } catch (e) { fail(); }
      });
      return;
    }
    showFallback(root, text);
    try {
      var ok = document.execCommand && document.execCommand("copy");
      if (ok) done();
    } catch (e) {}
  }

  document.addEventListener("click", function (ev) {
    var btn = ev.target.closest("[data-ask-llm]");
    if (!btn) return;
    ev.preventDefault();
    var root = closestRoot(btn);
    var area = root.querySelector("[data-ask-llm-text]");
    if (area) area.value = PROMPT;
    copyText(PROMPT, root);
  });
})();

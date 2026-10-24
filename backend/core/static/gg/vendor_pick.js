/* Shows the chosen owner's name, vendor name and e-mail right under the "School owner (vendor)" dropdown (admin only). */
(function () {
  function ready(fn) {
    document.readyState !== "loading" ?
      fn()
    : document.addEventListener("DOMContentLoaded", fn);
  }
  ready(function () {
    var sel = document.getElementById("id_vendor");
    if (!sel) return;
    var card = document.createElement("div");
    card.style.cssText =
      "margin-top:8px;padding:10px 12px;border:1px solid #c7d2fe;background:#eef2ff;border-radius:8px;font-size:13px;line-height:1.6;max-width:520px";
    var anchor = sel.closest(".related-widget-wrapper") || sel;
    anchor.insertAdjacentElement("afterend", card);
    function esc(t) {
      return String(t).replace(/[&<>"']/g, function (c) {
        return {
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        }[c];
      });
    }
    function show() {
      var opt = sel.options[sel.selectedIndex];
      if (!sel.value || !opt) {
        card.innerHTML =
          '<i style="color:#64748b">No owner selected. Choose one above or press + to add a new owner.</i>';
        return;
      }
      var p = opt.text.split(" \u2014 "); // name — vendor — email
      card.innerHTML =
        "<b>Owner:</b> " +
        esc(p[0] || "") +
        "<br><b>Vendor:</b> " +
        esc(p[1] || "") +
        "<br><b>Email:</b> " +
        esc(p[2] || "") +
        '<br><small style="color:#64748b">Private: not shown on the listing or profile pages.</small>';
    }
    sel.addEventListener("change", show);
    new MutationObserver(show).observe(sel, { childList: true }); // an owner added through the + popup
    show();
  });
})();

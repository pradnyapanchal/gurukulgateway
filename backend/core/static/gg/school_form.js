/* Turns the school form's sections (fieldsets + inline tables) into tabs. Pure DOM, no libraries. */
(function () {
  function labelOf(el) {
    var id = el.id || '';
    if (id.indexOf('facility_set') === 0) return 'Facilities';
    if (id.indexOf('photo_set') === 0) return 'Photos';
    if (id.indexOf('review_set') === 0) return 'Reviews';
    var h = el.querySelector('h2');
    return h ? h.textContent.trim().replace(/\s+/g, ' ') : 'Other';
  }
  function init() {
    var form = document.getElementById('school_form');
    if (!form) return;
    var panels = [].slice.call(form.querySelectorAll('fieldset.module, .inline-group')).filter(function (el) {
      return !el.closest('.inline-group') || el.classList.contains('inline-group');
    });
    if (panels.length < 2) return;
    var order = [], byTab = {};
    panels.forEach(function (p) {
      var name = labelOf(p);
      if (!byTab[name]) { byTab[name] = []; order.push(name); }
      byTab[name].push(p);
    });
    var bar = document.createElement('div');
    bar.className = 'gg-tabs';
    bar.setAttribute('role', 'tablist');
    var buttons = {};
    function show(name) {
      order.forEach(function (n) {
        byTab[n].forEach(function (p) { p.style.display = n === name ? '' : 'none'; });
        buttons[n].classList.toggle('active', n === name);
      });
      try { history.replaceState(null, '', '#' + encodeURIComponent(name)); } catch (e) {}
    }
    order.forEach(function (n) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'gg-tab'; b.textContent = n; b.setAttribute('role', 'tab');
      if (byTab[n].some(function (p) { return p.querySelector('.errors, .errorlist'); })) b.classList.add('has-error');
      b.addEventListener('click', function () { show(n); });
      buttons[n] = b; bar.appendChild(b);
    });
    panels[0].parentNode.insertBefore(bar, panels[0]);
    var start = decodeURIComponent((location.hash || '').slice(1));
    var firstError = order.filter(function (n) { return buttons[n].classList.contains('has-error'); })[0];
    show(firstError || (byTab[start] ? start : order[0]));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

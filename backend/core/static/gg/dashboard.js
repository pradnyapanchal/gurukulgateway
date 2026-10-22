/* Dashboard (React 18, no build step). Data comes from Django via json_script#gg-data. */
(function () {
  var e = React.createElement, D = JSON.parse(document.getElementById('gg-data').textContent);
  var ICON = { schools: '🎓', users: '👥', photos: '🖼', reviews: '★' };

  function Stat(p) {
    return e('div', { className: 'gg-card' },
      e('div', { className: 'flex justify-between items-start' }, e('span', { className: 'text-slate-500 text-sm' }, p.label), e('span', { className: 'gg-stat-ic' }, ICON[p.icon])),
      e('div', { className: 'text-3xl font-bold text-ink mt-3' }, p.value), e('div', { className: 'text-xs text-slate-500 mt-1' }, p.note));
  }

  function Chart(p) {
    var W = 560, H = 220, pad = 28, n = p.labels.length;
    var max = Math.max(4, Math.max.apply(null, p.a.concat(p.b)));
    var x = function (i) { return pad + i * (W - pad * 2) / Math.max(1, n - 1); };
    var y = function (v) { return H - pad - v * (H - pad * 2) / max; };
    var path = function (arr) { return arr.map(function (v, i) { return (i ? 'L' : 'M') + x(i) + ' ' + y(v); }).join(' '); };
    var kids = [];
    for (var g = 0; g <= 4; g++) { var gy = y(max * g / 4); kids.push(e('line', { key: 'g' + g, x1: pad, x2: W - pad, y1: gy, y2: gy, stroke: '#e5e9f2' })); kids.push(e('text', { key: 't' + g, x: 2, y: gy + 4, fontSize: 10, fill: '#94a3b8' }, Math.round(max * g / 4))); }
    kids.push(e('path', { key: 'fa', d: path(p.a) + ' L' + x(n - 1) + ' ' + y(0) + ' L' + x(0) + ' ' + y(0) + 'Z', fill: '#2563eb', opacity: .08 }));
    kids.push(e('path', { key: 'a', d: path(p.a), fill: 'none', stroke: '#2563eb', strokeWidth: 3, strokeLinecap: 'round' }));
    kids.push(e('path', { key: 'b', d: path(p.b), fill: 'none', stroke: '#7c5ce6', strokeWidth: 3, strokeLinecap: 'round' }));
    p.labels.forEach(function (l, i) { kids.push(e('text', { key: 'l' + i, x: x(i), y: H - 6, fontSize: 11, fill: '#64748b', textAnchor: 'middle' }, l)); });
    return e('svg', { viewBox: '0 0 ' + W + ' ' + H, className: 'w-full' }, kids);
  }

  function App() {
    return e('div', null,
      e('div', { className: 'flex flex-wrap justify-between items-end gap-3 mb-6' },
        e('div', null, e('h1', { className: 'gg-h1', style: { margin: 0 } }, 'Dashboard'), e('p', { className: 'text-slate-500 text-sm mt-1' }, D.today + ' · Platform overview and items awaiting your decision')),
        e('a', { className: 'gg-btn primary', href: D.add_school_url }, '+ Add school')),
      e('div', { className: 'grid gap-4 sm:grid-cols-2 xl:grid-cols-4' }, D.stats.map(function (s) { return e(Stat, Object.assign({ key: s.label }, s)); })),
      e('div', { className: 'grid gap-4 mt-4 lg:grid-cols-3' },
        e('div', { className: 'gg-card lg:col-span-2' }, e('h3', { className: 'font-semibold text-ink' }, 'Sign-ups and registrations'), e('p', { className: 'text-xs text-slate-500 mb-2' }, 'Last 7 days'),
          e(Chart, D.chart), e('div', { className: 'text-xs text-slate-500 flex gap-4' }, e('span', { style: { color: '#2563eb' } }, '● New users'), e('span', { style: { color: '#7c5ce6' } }, '● School registrations'))),
        e('div', { className: 'gg-card' }, e('h3', { className: 'font-semibold text-ink' }, 'Needs your attention'), e('p', { className: 'text-xs text-slate-500 mb-2' }, 'Pending moderation queue'),
          D.queue.map(function (q) { return e('div', { key: q.label, className: 'flex items-center justify-between py-3 border-b border-slate-100 last:border-0' },
            e('div', null, e('div', { className: 'font-semibold text-sm text-ink' }, q.label), e('div', { className: 'text-xs text-slate-500' }, q.count + ' ' + q.note)),
            e('a', { className: 'gg-btn small', href: q.url }, 'Review')); }))),
      e('div', { className: 'gg-card mt-4 p-0 overflow-x-auto' },
        e('div', { className: 'p-5 pb-3' }, e('h3', { className: 'font-semibold text-ink' }, 'Recent administrative activity'), e('p', { className: 'text-xs text-slate-500' }, 'From the audit log')),
        e('table', { className: 'gg-table' }, e('thead', null, e('tr', null, ['Time', 'Action', 'Performed by', 'Target'].map(function (h) { return e('th', { key: h }, h); }))),
          e('tbody', null, D.activity.length ? D.activity.map(function (r, i) { return e('tr', { key: i }, e('td', null, r.time), e('td', { className: 'font-semibold' }, r.action), e('td', null, r.actor), e('td', null, r.target)); })
            : e('tr', null, e('td', { colSpan: 4, className: 'text-slate-400' }, 'No activity yet.'))))));
  }
  ReactDOM.createRoot(document.getElementById('gg-dashboard')).render(e(App));
})();

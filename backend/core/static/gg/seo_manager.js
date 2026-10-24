/* Admin > SEO Management > Dynamic Metadata. Plain JavaScript, no libraries. All text is inserted with textContent (no HTML injection). */
(function () {
  "use strict";
  var root = document.getElementById("seo-app");
  if (!root) return;
  var BASE = root.dataset.base,
    CAN_EDIT = root.dataset.edit === "1";
  var CSRF =
    (document.querySelector("[name=csrfmiddlewaretoken]") || {}).value || "";

  // ---------- tiny helpers ----------
  function h(tag, props) {
    var e = document.createElement(tag),
      kids = Array.prototype.slice.call(arguments, 2);
    Object.keys(props || {}).forEach(function (k) {
      var v = props[k];
      if (k === "class") e.className = v;
      else if (k.slice(0, 2) === "on") e.addEventListener(k.slice(2), v);
      else if (k === "checked" || k === "disabled" || k === "draggable")
        e[k] = !!v;
      else if (k === "value") e.value = v;
      else if (v !== null && v !== undefined && v !== false)
        e.setAttribute(k, v);
    });
    (function add(list) {
      list.forEach(function (c) {
        if (c == null || c === false) return;
        if (Array.isArray(c)) return add(c);
        e.append(c.nodeType ? c : document.createTextNode(String(c)));
      });
    })(kids);
    return e;
  }
  function select(options, value, onchange) {
    // options: [[value,label],...]
    var s = h(
      "select",
      { onchange: onchange },
      options.map(function (o) {
        return h("option", { value: o[0] }, o[1]);
      }),
    );
    s.value = value == null ? "" : value;
    return s;
  }
  async function api(what, o) {
    o = o || {};
    var url =
      BASE +
      "api/" +
      what +
      (o.pk != null ? "/" + o.pk : "") +
      (o.qs ? "?" + new URLSearchParams(o.qs) : "");
    var r = await fetch(url, {
      method: o.body ? "POST" : "GET",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json", "X-CSRFToken": CSRF },
      body: o.body ? JSON.stringify(o.body) : undefined,
    });
    var j;
    try {
      j = await r.json();
    } catch (e) {
      throw withList("The server returned an error (" + r.status + ").");
    }
    if (!r.ok || j.ok === false)
      throw withList(j.error || "Request failed", j.errors);
    return j;
  }
  function withList(m, l) {
    var e = new Error(m);
    e.list = l && l.length ? l : [m];
    return e;
  }
  function note(kind, lines) {
    return h(
      "div",
      { class: "seo-msg " + kind },
      [].concat(lines).map(function (l) {
        return h("div", null, l);
      }),
    );
  }
  function debounce(fn, ms) {
    var t;
    return function () {
      var a = arguments;
      clearTimeout(t);
      t = setTimeout(function () {
        fn.apply(null, a);
      }, ms);
    };
  }
  function short(s, n) {
    s = String(s || "");
    return s.length > n ? s.slice(0, n - 1) + "…" : s;
  }
  function modal(children) {
    var m = h("div", { class: "seo-modal" }, h("div", null, children));
    m.close = function () {
      m.remove();
    };
    m.addEventListener("mousedown", function (e) {
      if (e.target === m) m.close();
    });
    document.body.append(m);
    return m;
  }
  function counter(len, warn, max) {
    var cls =
      len > max ? "bad"
      : len > warn ? "o"
      : "ok";
    return h("span", { class: "seo-badge " + cls }, len + " characters");
  }

  var S = {
    tab: "schools",
    meta: null,
    f: {
      q: "",
      state: "",
      city: "",
      type: "",
      board: "",
      status: "",
      override: "",
    },
    page: 1,
    data: null,
    sel: new Set(),
    all: false,
    excl: new Set(),
    hist: { page: 1, kind: "", school_id: "" },
    editing: null,
  };
  var tabs = h("div", { class: "seo-tabs" }),
    pane = h("div");
  root.append(tabs, pane);
  function showTab(t) {
    S.tab = t;
    tabs.replaceChildren.apply(
      tabs,
      [
        ["schools", "Schools & bulk actions"],
        ["templates", "Templates (visual editor)"],
        ["history", "History & restore"],
      ].map(function (x) {
        return h(
          "button",
          {
            class: S.tab === x[0] ? "on" : "",
            onclick: function () {
              showTab(x[0]);
            },
          },
          x[1],
        );
      }),
    );
    ({
      schools: renderSchools,
      templates: renderTemplates,
      history: renderHistory,
    })[t]();
  }
  async function loadMeta() {
    S.meta = await api("meta");
  }
  function tplOptions(withAuto) {
    return (withAuto ? [["", "Automatic (by rules)"]] : []).concat(
      S.meta.templates
        .filter(function (t) {
          return t.active;
        })
        .map(function (t) {
          return [t.id, t.name + (t.is_default ? " (default)" : "")];
        }),
    );
  }

  // =========================================================== SCHOOLS TAB
  var T = {}; // table elements
  function selCount() {
    return S.all ? (S.data ? S.data.total : 0) - S.excl.size : S.sel.size;
  }
  function selection() {
    return S.all ?
        { mode: "all", filters: S.f, exclude: Array.from(S.excl) }
      : { mode: "ids", ids: Array.from(S.sel) };
  }
  function isSel(id) {
    return S.all ? !S.excl.has(id) : S.sel.has(id);
  }
  function clearSel() {
    S.sel.clear();
    S.excl.clear();
    S.all = false;
  }

  function renderSchools() {
    var m = S.meta,
      f = S.f;
    var cityOpts = [["", "All cities"]].concat(
      (f.state ?
        m.cities[f.state] || []
      : [].concat.apply([], Object.values(m.cities))
      )
        .sort()
        .filter(function (c, i, a) {
          return a.indexOf(c) === i;
        })
        .map(function (c) {
          return [c, c];
        }),
    );
    var filters = h(
      "div",
      { class: "seo-card" },
      h(
        "div",
        { class: "seo-row" },
        h("input", {
          type: "text",
          placeholder: "Search name, city, slug…",
          value: f.q,
          style: "min-width:220px",
          oninput: debounce(function (e) {
            f.q = e.target.value;
            changed();
          }, 350),
        }),
        select(
          [["", "All states"]].concat(
            m.states.map(function (x) {
              return [x, x];
            }),
          ),
          f.state,
          function (e) {
            f.state = e.target.value;
            f.city = "";
            changed();
            renderSchools();
          },
        ),
        select(cityOpts, f.city, function (e) {
          f.city = e.target.value;
          changed();
        }),
        select(
          [["", "Boarding / Day / Play (all)"]].concat(
            m.types.map(function (x) {
              return [x, x];
            }),
          ),
          f.type,
          function (e) {
            f.type = e.target.value;
            changed();
          },
        ),
        select(
          [["", "All boards"]].concat(
            m.boards.map(function (x) {
              return [x, x];
            }),
          ),
          f.board,
          function (e) {
            f.board = e.target.value;
            changed();
          },
        ),
        select(
          [["", "Any publication status"]].concat(
            m.statuses.map(function (x) {
              return [x, x];
            }),
          ),
          f.status,
          function (e) {
            f.status = e.target.value;
            changed();
          },
        ),
        select(
          [
            ["", "Any override status"],
            ["none", "No custom text"],
            ["title", "Custom title ON"],
            ["description", "Custom description ON"],
            ["both", "Both custom ON"],
            ["any", "Any custom ON"],
          ],
          f.override,
          function (e) {
            f.override = e.target.value;
            changed();
          },
        ),
        h(
          "button",
          {
            class: "seo-b",
            onclick: function () {
              Object.keys(f).forEach(function (k) {
                f[k] = "";
              });
              changed();
              renderSchools();
            },
          },
          "Reset",
        ),
      ),
    );
    T.bulk = h("div", { class: "seo-card" });
    T.info = h("div");
    T.table = h("div", { class: "seo-scroll" });
    T.pager = h("div", { class: "seo-row" });
    pane.replaceChildren(
      filters,
      T.bulk,
      h("div", { class: "seo-card" }, T.info, T.table, T.pager),
    );
    loadSchools();
  }
  function changed() {
    S.page = 1;
    clearSel();
    loadSchools();
  }
  async function loadSchools() {
    T.table.replaceChildren(h("p", { class: "seo-muted" }, "Loading…"));
    try {
      S.data = await api("schools", {
        qs: Object.assign({ page: S.page }, S.f),
      });
    } catch (e) {
      T.table.replaceChildren(note("e", e.list));
      return;
    }
    drawTable();
    drawBulk();
  }
  function drawTable() {
    var d = S.data,
      rows = d.rows,
      allOn =
        rows.length > 0 &&
        rows.every(function (r) {
          return isSel(r.id);
        });
    var head = h("input", {
      type: "checkbox",
      checked: allOn,
      onchange: function (e) {
        rows.forEach(function (r) {
          if (S.all) {
            e.target.checked ? S.excl.delete(r.id) : S.excl.add(r.id);
          } else {
            e.target.checked ? S.sel.add(r.id) : S.sel.delete(r.id);
          }
        });
        drawTable();
        drawBulk();
      },
    });
    var banner = null;
    if (S.all)
      banner = h(
        "div",
        { class: "seo-msg i" },
        "All " +
          d.total +
          " matching schools are selected" +
          (S.excl.size ? " (except " + S.excl.size + ")" : "") +
          ". ",
        h(
          "button",
          {
            class: "seo-b",
            onclick: function () {
              clearSel();
              drawTable();
              drawBulk();
            },
          },
          "Clear selection",
        ),
      );
    else if (allOn && d.total > rows.length)
      banner = h(
        "div",
        { class: "seo-msg i" },
        "All " + rows.length + " schools on this page are selected. ",
        h(
          "button",
          {
            class: "seo-b p",
            onclick: function () {
              S.all = true;
              S.sel.clear();
              drawTable();
              drawBulk();
            },
          },
          "Select all " + d.total + " matching schools (every page)",
        ),
      );
    T.info.replaceChildren(
      h(
        "div",
        { class: "seo-row" },
        h("b", null, d.total + " schools match"),
        h("span", { class: "seo-muted" }, "Page " + d.page + " of " + d.pages),
        h("span", { style: "flex:1" }),
        h(
          "button",
          { class: "seo-b", onclick: showDuplicates },
          "Check duplicate metadata",
        ),
      ),
      banner,
    );
    T.table.replaceChildren(
      h(
        "table",
        { class: "seo-t" },
        h(
          "thead",
          null,
          h(
            "tr",
            null,
            h("th", null, head),
            h("th", null, "School"),
            h("th", null, "Where"),
            h("th", null, "Public URL"),
            h("th", null, "SEO title"),
            h("th", null, "Meta description"),
            h("th", null, ""),
          ),
        ),
        h(
          "tbody",
          null,
          rows.map(function (r) {
            return h(
              "tr",
              null,
              h(
                "td",
                null,
                h("input", {
                  type: "checkbox",
                  checked: isSel(r.id),
                  onchange: function (e) {
                    if (S.all) {
                      e.target.checked ? S.excl.delete(r.id) : S.excl.add(r.id);
                    } else {
                      e.target.checked ? S.sel.add(r.id) : S.sel.delete(r.id);
                    }
                    drawTable();
                    drawBulk();
                  },
                }),
              ),
              h(
                "td",
                null,
                h("b", null, r.name),
                r.branch ? h("div", { class: "seo-muted" }, r.branch) : null,
                h("div", { class: "seo-muted" }, r.status + " · " + r.type),
              ),
              h("td", null, r.city + ", " + r.state),
              h(
                "td",
                null,
                h(
                  "a",
                  { href: r.url, target: "_blank", rel: "noopener" },
                  "/schools/" + r.slug,
                ),
              ),
              h(
                "td",
                { style: "min-width:200px" },
                r.title,
                h(
                  "div",
                  null,
                  srcBadge(r.title_source),
                  counter(
                    r.title.length,
                    S.meta.limits.title_warn,
                    S.meta.limits.title_max,
                  ),
                ),
              ),
              h(
                "td",
                { style: "min-width:240px" },
                short(r.description, 120),
                h(
                  "div",
                  null,
                  srcBadge(r.description_source),
                  r.fallbacks.length ?
                    h(
                      "span",
                      {
                        class: "seo-badge bad",
                        title:
                          "These details are empty for this school, so the sentence skips them",
                      },
                      "missing: " + r.fallbacks.join(", "),
                    )
                  : null,
                ),
              ),
              h(
                "td",
                null,
                h(
                  "button",
                  {
                    class: "seo-b",
                    onclick: function () {
                      editSchool(r.id);
                    },
                  },
                  CAN_EDIT ? "Edit SEO" : "View",
                ),
              ),
            );
          }),
        ),
      ),
    );
    T.pager.replaceChildren(
      h(
        "button",
        {
          class: "seo-b",
          disabled: d.page <= 1,
          onclick: function () {
            S.page--;
            loadSchools();
          },
        },
        "‹ Previous",
      ),
      h(
        "button",
        {
          class: "seo-b",
          disabled: d.page >= d.pages,
          onclick: function () {
            S.page++;
            loadSchools();
          },
        },
        "Next ›",
      ),
    );
  }
  function srcBadge(src) {
    return src === "override" ?
        h("span", { class: "seo-badge o" }, "Custom (override ON)")
      : h(
          "span",
          { class: "seo-badge" },
          src.replace("template: ", "Template: "),
        );
  }

  var B = { action: "apply_template|both", template: "", parts: "both" };
  function drawBulk() {
    var n = selCount(),
      isApply = B.action.indexOf("apply_template") === 0,
      fixedParts = B.action.indexOf("|") > -1 && isApply;
    var act = select(
      [
        ["apply_template|both", "Apply a template (title + description)"],
        ["apply_template|title", "Update titles only (apply a template)"],
        [
          "apply_template|description",
          "Update descriptions only (apply a template)",
        ],
        ["enable_override", "Turn custom (override) text ON"],
        ["disable_override", "Turn custom (override) text OFF"],
        ["restore_default", "Restore default template"],
        ["noindex_on", "Hide from Google (noindex)"],
        ["noindex_off", "Allow Google to index again"],
      ],
      B.action,
      function (e) {
        B.action = e.target.value;
        drawBulk();
      },
    );
    var tpl =
      isApply ?
        select(
          tplOptions(false).length ?
            tplOptions(false)
          : [["", "No active templates: create one in the Templates tab"]],
          B.template,
          function (e) {
            B.template = e.target.value;
          },
        )
      : null;
    if (tpl && !B.template && tplOptions(false).length) {
      B.template = String(tplOptions(false)[0][0]);
      tpl.value = B.template;
    }
    var noParts = B.action.indexOf("noindex") === 0;
    var parts =
      !isApply && !noParts ?
        select(
          [
            ["both", "Title and description"],
            ["title", "Title only"],
            ["description", "Description only"],
          ],
          B.parts,
          function (e) {
            B.parts = e.target.value;
          },
        )
      : null;
    T.bulk.replaceChildren(
      h(
        "div",
        { class: "seo-row" },
        h("b", null, n + " selected"),
        CAN_EDIT ?
          [
            act,
            tpl,
            parts,
            h(
              "button",
              {
                class: "seo-b p",
                disabled: n === 0 || (isApply && !B.template),
                onclick: function () {
                  bulkPreview(false);
                },
              },
              "Preview affected schools",
            ),
          ]
        : h("span", { class: "seo-muted" }, "Read-only access"),
        n === 0 ?
          h(
            "span",
            { class: "seo-muted" },
            'Tick schools (or "Select all matching") first.',
          )
        : null,
      ),
    );
  }
  function bulkBody(dry, confirm) {
    var a = B.action.split("|"),
      parts = a[1] || B.parts;
    return {
      action: a[0],
      selection: selection(),
      options: {
        template_id: B.template ? Number(B.template) : null,
        parts: parts,
      },
      dry_run: dry,
      confirm_replace: confirm,
    };
  }
  async function bulkPreview(confirm) {
    var m = modal(h("p", { class: "seo-muted" }, "Calculating the preview…"));
    try {
      var r = await api("bulk", { body: bulkBody(true, confirm) });
      var box = h("div"),
        conf = null;
      if (r.conflicts > 0)
        conf = h(
          "label",
          { class: "seo-msg w", style: "display:block" },
          h("input", {
            type: "checkbox",
            checked: confirm,
            onchange: function (e) {
              m.close();
              bulkPreview(e.target.checked);
            },
          }),
          " " +
            r.conflicts +
            " school(s) have a manual custom value. Tick this to REPLACE those custom values (they stay saved and can be restored from History). Unticked, those schools are skipped.",
        );
      if (r.mass_noindex)
        conf = h(
          "label",
          { class: "seo-msg w", style: "display:block" },
          h("input", {
            type: "checkbox",
            checked: confirm,
            onchange: function (e) {
              m.close();
              bulkPreview(e.target.checked);
            },
          }),
          " You are about to hide " +
            r.will_update +
            " schools from Google. Tick to confirm that this is intended.",
        );
      box.append(
        h("h2", null, "Preview: nothing has been changed yet"),
        h(
          "div",
          { class: "seo-row" },
          badge("ok", r.will_update + " will be updated"),
          badge("", r.skipped + " skipped"),
          badge(r.failed ? "bad" : "", r.failed + " would fail"),
          badge("o", r.duplicate_titles + " duplicate titles"),
          badge("o", r.duplicate_descriptions + " duplicate descriptions"),
        ),
        conf,
        r.reasons.length ?
          h(
            "p",
            { class: "seo-muted" },
            "Skipped / failed because: " +
              r.reasons
                .map(function (x) {
                  return x.reason + " (" + x.count + ")";
                })
                .join("; "),
          )
        : null,
        h(
          "div",
          { class: "seo-scroll", style: "max-height:340px;overflow:auto" },
          h(
            "table",
            { class: "seo-t" },
            h(
              "thead",
              null,
              h(
                "tr",
                null,
                h("th", null, "School"),
                h("th", null, "Title now"),
                h("th", null, "Title after"),
                h("th", null, "Result"),
              ),
            ),
            h(
              "tbody",
              null,
              r.rows.map(function (x) {
                return h(
                  "tr",
                  null,
                  h("td", null, x.name),
                  h("td", null, x.before.title),
                  h("td", null, x.status === "apply" ? x.after.title : "—"),
                  h(
                    "td",
                    null,
                    h(
                      "span",
                      {
                        class:
                          "seo-badge " +
                          (x.status === "apply" ? "ok"
                          : x.status === "failed" ? "bad"
                          : ""),
                      },
                      x.status === "apply" ? "will update" : x.status,
                    ),
                    x.reason ?
                      h("div", { class: "seo-muted" }, x.reason)
                    : null,
                  ),
                );
              }),
            ),
          ),
        ),
        r.total > r.rows.length ?
          h(
            "p",
            { class: "seo-muted" },
            "Showing the first " +
              r.rows.length +
              " of " +
              r.total +
              " schools.",
          )
        : null,
        h(
          "div",
          { class: "seo-row", style: "margin-top:12px" },
          h(
            "button",
            {
              class: "seo-b p",
              disabled: r.will_update === 0 || (r.mass_noindex && !confirm),
              onclick: function () {
                applyBulk(m, confirm);
              },
            },
            "Apply to " + r.will_update + " school(s)",
          ),
          h(
            "button",
            {
              class: "seo-b",
              onclick: function () {
                m.close();
              },
            },
            "Cancel",
          ),
        ),
      );
      m.firstChild.replaceChildren(box);
    } catch (e) {
      m.firstChild.replaceChildren(
        note("e", e.list),
        h(
          "button",
          {
            class: "seo-b",
            onclick: function () {
              m.close();
            },
          },
          "Close",
        ),
      );
    }
  }
  function badge(c, t) {
    return h(
      "span",
      { class: "seo-badge " + c, style: "font-size:13px;padding:4px 10px" },
      t,
    );
  }
  async function applyBulk(m, confirm) {
    m.firstChild.replaceChildren(
      h("p", { class: "seo-muted" }, "Applying… please keep this window open."),
    );
    try {
      var r = await api("bulk", { body: bulkBody(false, confirm) });
      m.firstChild.replaceChildren(
        h("h2", null, "Done"),
        h(
          "div",
          { class: "seo-row" },
          badge("ok", r.updated + " updated"),
          badge("", r.skipped + " skipped"),
          badge(r.failed ? "bad" : "", r.failed + " failed"),
        ),
        r.reasons.length ?
          note(
            "w",
            r.reasons.map(function (x) {
              return x.reason + " (" + x.count + ")";
            }),
          )
        : null,
        h(
          "p",
          { class: "seo-muted" },
          "Every change is saved in History, so you can restore the previous values. The website shows the new metadata within about a minute.",
        ),
        h(
          "button",
          {
            class: "seo-b p",
            onclick: function () {
              m.close();
              clearSel();
              loadSchools();
            },
          },
          "Close",
        ),
      );
    } catch (e) {
      m.firstChild.replaceChildren(
        note("e", e.list),
        h(
          "button",
          {
            class: "seo-b",
            onclick: function () {
              m.close();
            },
          },
          "Close",
        ),
      );
    }
  }
  async function showDuplicates() {
    var m = modal(
      h(
        "p",
        { class: "seo-muted" },
        "Checking every school that matches your filters…",
      ),
    );
    try {
      var r = await api("duplicates", { qs: S.f });
      function g(list, title) {
        return [
          h("h3", null, title),
          list.length ?
            list.map(function (x) {
              return h(
                "div",
                { class: "seo-msg w" },
                h("b", null, x.count + "× "),
                x.text,
                h(
                  "div",
                  { class: "seo-muted" },
                  x.schools.join(", ") + (x.count > 5 ? " …" : ""),
                ),
              );
            })
          : note("s", "No duplicates."),
        ];
      }
      m.firstChild.replaceChildren(
        h("h2", null, "Duplicate metadata"),
        g(r.titles, "Titles"),
        g(r.descriptions, "Descriptions"),
        h(
          "button",
          {
            class: "seo-b",
            onclick: function () {
              m.close();
            },
          },
          "Close",
        ),
      );
    } catch (e) {
      m.firstChild.replaceChildren(note("e", e.list));
    }
  }

  // ---- one school
  async function editSchool(id) {
    var m = modal(h("p", { class: "seo-muted" }, "Loading…"));
    try {
      var r = await api("school", { pk: id }),
        st = r.state,
        sc = r.school,
        lim = S.meta.limits,
        out = h("div"),
        msgBox = h("div");
      var tOn = h("input", {
          type: "checkbox",
          checked: st.title_override_enabled,
          disabled: !CAN_EDIT,
          onchange: upd,
        }),
        dOn = h("input", {
          type: "checkbox",
          checked: st.description_override_enabled,
          disabled: !CAN_EDIT,
          onchange: upd,
        });
      var tIn = h("input", {
          type: "text",
          value: st.title_override,
          style: "width:100%",
          oninput: upd,
          disabled: !CAN_EDIT,
        }),
        dIn = h("textarea", { oninput: upd, disabled: !CAN_EDIT });
      dIn.value = st.description_override;
      var tTpl = select(tplOptions(true), st.title_template_id || "", upd),
        dTpl = select(tplOptions(true), st.description_template_id || "", upd);
      tTpl.disabled = dTpl.disabled = !CAN_EDIT;
      var noI = h("input", {
          type: "checkbox",
          checked: st.noindex,
          disabled: !CAN_EDIT,
        }),
        canI = h("input", {
          type: "text",
          value: st.canonical_override || "",
          style: "width:100%",
          placeholder: "Empty = " + sc.url,
          disabled: !CAN_EDIT,
        }),
        imgI = h("input", {
          type: "text",
          value: st.og_image_override || "",
          style: "width:100%",
          placeholder: "https://… (empty = the school photo)",
          disabled: !CAN_EDIT,
        });
      var live = h("div", { class: "seo-prev" });
      function upd() {
        var ti = tOn.checked && tIn.value.trim() ? tIn.value.trim() : sc.title,
          de =
            dOn.checked && dIn.value.trim() ? dIn.value.trim() : sc.description;
        live.replaceChildren(
          h(
            "div",
            { class: "seo-muted" },
            "How Google may show it" +
              (tOn.checked || dOn.checked ?
                " (custom text shown as typed; generated text refreshes after Save)"
              : ""),
          ),
          h("div", { class: "t" }, ti),
          h("div", { class: "u" }, sc.url),
          h("div", { class: "d" }, de),
          h(
            "div",
            null,
            counter(ti.length, lim.title_warn, lim.title_max),
            " ",
            counter(de.length, lim.desc_warn, lim.desc_max),
          ),
        );
      }
      out.append(
        h("h2", null, sc.name + (sc.branch ? " — " + sc.branch : "")),
        h(
          "p",
          { class: "seo-muted" },
          sc.city + ", " + sc.state + " · ",
          h("a", { href: sc.url, target: "_blank", rel: "noopener" }, sc.url),
        ),
        live,
        h(
          "div",
          { class: "seo-grid" },
          h(
            "div",
            { class: "seo-card" },
            h("b", null, "SEO title"),
            h(
              "div",
              null,
              h("label", null, tOn, " Use my custom title (override)"),
            ),
            tIn,
            h(
              "div",
              { class: "seo-muted" },
              "Template for the generated title:",
            ),
            tTpl,
          ),
          h(
            "div",
            { class: "seo-card" },
            h("b", null, "Meta description"),
            h(
              "div",
              null,
              h("label", null, dOn, " Use my custom description (override)"),
            ),
            dIn,
            h(
              "div",
              { class: "seo-muted" },
              "Template for the generated description:",
            ),
            dTpl,
          ),
        ),
        h(
          "div",
          { class: "seo-card" },
          h("b", null, "Search engines & social sharing"),
          h(
            "div",
            null,
            h(
              "label",
              null,
              noI,
              " Hide this school page from Google (noindex). It is also removed from the sitemap.",
            ),
          ),
          h(
            "p",
            { class: "seo-muted" },
            "Canonical URL override (must stay on this website):",
          ),
          canI,
          h(
            "p",
            { class: "seo-muted" },
            "Social sharing image (Open Graph / Twitter):",
          ),
          imgI,
        ),
        sc.fallbacks.length ?
          note(
            "w",
            "This school has no " +
              sc.fallbacks.join(", ") +
              " saved, so generated text skips it. Fill it in on the school form for better SEO.",
          )
        : null,
        msgBox,
        h(
          "div",
          { class: "seo-row" },
          CAN_EDIT ?
            [
              h("button", { class: "seo-b p", onclick: save }, "Save"),
              h(
                "button",
                { class: "seo-b d", onclick: restore },
                "Restore default template",
              ),
            ]
          : null,
          h(
            "button",
            {
              class: "seo-b",
              onclick: function () {
                m.close();
                S.hist.school_id = String(id);
                showTab("history");
              },
            },
            "View history",
          ),
          h(
            "button",
            {
              class: "seo-b",
              onclick: function () {
                m.close();
              },
            },
            "Close",
          ),
        ),
      );
      m.firstChild.replaceChildren(out);
      upd();
      async function save() {
        try {
          var x = await api("school_save", {
            pk: id,
            body: {
              title_override_enabled: tOn.checked,
              title_override: tIn.value,
              description_override_enabled: dOn.checked,
              description_override: dIn.value,
              title_template_id: tTpl.value ? Number(tTpl.value) : null,
              description_template_id: dTpl.value ? Number(dTpl.value) : null,
              noindex: noI.checked,
              canonical_override: canI.value,
              og_image_override: imgI.value,
            },
          });
          msgBox.replaceChildren(
            note(
              "s",
              x.changed ?
                "Saved. The website updates within about a minute."
              : "Nothing changed.",
            ),
            x.warnings.length ? note("w", x.warnings) : null,
          );
          sc.title = x.title;
          sc.description = x.description;
          upd();
          loadSchools();
        } catch (e) {
          msgBox.replaceChildren(note("e", e.list));
        }
      }
      async function restore() {
        if (
          !confirm(
            "Turn off both custom texts and go back to the default template for this school? Your custom text stays saved in History.",
          )
        )
          return;
        try {
          await api("school_restore", { pk: id, body: {} });
          m.close();
          loadSchools();
        } catch (e) {
          msgBox.replaceChildren(note("e", e.list));
        }
      }
    } catch (e) {
      m.firstChild.replaceChildren(
        note("e", e.list),
        h(
          "button",
          {
            class: "seo-b",
            onclick: function () {
              m.close();
            },
          },
          "Close",
        ),
      );
    }
  }

  // =========================================================== TEMPLATES TAB (visual editor)
  function tokenEditor(initial, onchange) {
    var toks = parse(initial),
      focus = -1,
      from = -1,
      box = h("div", { class: "seo-tok" });
    function parse(s) {
      var out = [],
        re = /\{([a-z_]+)\}/g,
        last = 0,
        m;
      s = s || "";
      while ((m = re.exec(s))) {
        if (m.index > last) out.push({ t: "text", v: s.slice(last, m.index) });
        out.push({ t: "var", v: m[1] });
        last = re.lastIndex;
      }
      if (last < s.length) out.push({ t: "text", v: s.slice(last) });
      return out.length ? out : [{ t: "text", v: "" }];
    }
    function value() {
      return toks
        .map(function (k) {
          return k.t === "var" ? "{" + k.v + "}" : k.v;
        })
        .join("");
    }
    function move(i, j) {
      if (j < 0 || j >= toks.length || i === j) return;
      var x = toks.splice(i, 1)[0];
      toks.splice(j, 0, x);
      render();
      onchange();
    }
    function render() {
      box.replaceChildren.apply(
        box,
        toks.map(function (k, i) {
          var w = h("span", { class: "seo-tk" + (k.t === "var" ? " v" : "") });
          var grip = h(
            "i",
            {
              title: "Drag to move",
              onmousedown: function () {
                w.draggable = true;
              },
              onmouseup: function () {
                w.draggable = false;
              },
            },
            "⠿",
          );
          w.addEventListener("dragstart", function (e) {
            from = i;
            e.dataTransfer.setData("text/plain", String(i));
          });
          w.addEventListener("dragend", function () {
            w.draggable = false;
          });
          w.addEventListener("dragover", function (e) {
            e.preventDefault();
            w.classList.add("over");
          });
          w.addEventListener("dragleave", function () {
            w.classList.remove("over");
          });
          w.addEventListener("drop", function (e) {
            e.preventDefault();
            w.classList.remove("over");
            move(from, i);
          });
          var body =
            k.t === "var" ?
              h(
                "span",
                {
                  title:
                    (
                      S.meta.variables.filter(function (v) {
                        return v.name === k.v;
                      })[0] || {}
                    ).label || "",
                  onclick: function () {
                    focus = i;
                  },
                },
                "{" + k.v + "}",
              )
            : h("input", {
                type: "text",
                value: k.v,
                size: Math.max(3, k.v.length + 1),
                placeholder: "text",
                onfocus: function () {
                  focus = i;
                },
                oninput: function (e) {
                  var c = e.target.value.replace(/[{}]/g, "");
                  if (c !== e.target.value) e.target.value = c;
                  k.v = c;
                  e.target.size = Math.max(3, c.length + 1);
                  onchange();
                },
              });
          w.append(
            grip,
            body,
            h(
              "button",
              {
                title: "Move left",
                onclick: function () {
                  move(i, i - 1);
                },
              },
              "◀",
            ),
            h(
              "button",
              {
                title: "Move right",
                onclick: function () {
                  move(i, i + 1);
                },
              },
              "▶",
            ),
            h(
              "button",
              {
                title: "Remove",
                onclick: function () {
                  toks.splice(i, 1);
                  if (!toks.length) toks.push({ t: "text", v: "" });
                  render();
                  onchange();
                },
              },
              "✕",
            ),
          );
          return w;
        }),
      );
    }
    var pick = select(
      [["", "＋ Insert variable…"]].concat(
        S.meta.variables.map(function (v) {
          return [v.name, "{" + v.name + "}  " + v.label];
        }),
      ),
      "",
      function (e) {
        if (!e.target.value) return;
        var at = focus >= 0 ? focus + 1 : toks.length;
        toks.splice(at, 0, { t: "var", v: e.target.value });
        focus = at;
        e.target.value = "";
        render();
        onchange();
      },
    );
    var addText = h(
      "button",
      {
        class: "seo-b",
        onclick: function () {
          var at = focus >= 0 ? focus + 1 : toks.length;
          toks.splice(at, 0, { t: "text", v: " " });
          focus = at;
          render();
          onchange();
        },
      },
      "＋ text",
    );
    render();
    return {
      el: h(
        "div",
        null,
        box,
        h(
          "div",
          { class: "seo-row", style: "margin-top:6px" },
          pick,
          addText,
          h(
            "span",
            { class: "seo-muted" },
            "Variables are locked blocks: you can move or remove them, but not mistype them.",
          ),
        ),
      ),
      get: value,
      set: function (s) {
        toks = parse(s);
        focus = -1;
        render();
      },
    };
  }

  function scopeText(sc) {
    var p = ["state", "city", "type", "board"]
      .filter(function (k) {
        return sc[k];
      })
      .map(function (k) {
        return k + " = " + sc[k];
      });
    return p.length ? p.join(", ") : "Every school";
  }
  function renderTemplates() {
    var list = h("div", { class: "seo-card" }),
      editor = h("div");
    pane.replaceChildren(list, editor);
    draw();
    function draw() {
      list.replaceChildren(
        h(
          "div",
          { class: "seo-row" },
          h("b", null, "Reusable templates"),
          h("span", { style: "flex:1" }),
          CAN_EDIT ?
            h(
              "button",
              {
                class: "seo-b p",
                onclick: function () {
                  edit(null);
                },
              },
              "＋ New template",
            )
          : null,
        ),
        h(
          "p",
          { class: "seo-muted" },
          "A school uses: the template chosen for it → else the most specific matching template below (higher priority wins ties) → else the default → else the built-in text. Custom overrides always win when ON.",
        ),
        h(
          "table",
          { class: "seo-t" },
          h(
            "thead",
            null,
            h(
              "tr",
              null,
              h("th", null, "Name"),
              h("th", null, "Applies to"),
              h("th", null, "Title template"),
              h("th", null, "Description template"),
              h("th", null, ""),
            ),
          ),
          h(
            "tbody",
            null,
            [
              {
                id: null,
                name: "Built-in default (used when nothing else matches)",
                scope: {},
                title_template: S.meta.builtin.title_template,
                description_template: S.meta.builtin.description_template,
                builtin: true,
              },
            ]
              .concat(S.meta.templates)
              .map(function (t) {
                return h(
                  "tr",
                  null,
                  h(
                    "td",
                    null,
                    h("b", null, t.name),
                    h(
                      "div",
                      null,
                      t.is_default ?
                        h("span", { class: "seo-badge ok" }, "default")
                      : null,
                      t.builtin ?
                        h("span", { class: "seo-badge" }, "built-in")
                      : null,
                      t.builtin ? null
                      : t.active ?
                        h(
                          "span",
                          { class: "seo-badge" },
                          "priority " + t.priority,
                        )
                      : h("span", { class: "seo-badge bad" }, "switched off"),
                    ),
                  ),
                  h("td", null, scopeText(t.scope || {})),
                  h("td", null, h("code", null, t.title_template)),
                  h(
                    "td",
                    null,
                    h("code", null, short(t.description_template, 110)),
                  ),
                  h(
                    "td",
                    null,
                    CAN_EDIT ?
                      h(
                        "button",
                        {
                          class: "seo-b",
                          onclick: function () {
                            edit(
                              t.builtin ?
                                {
                                  id: null,
                                  name: "My template",
                                  title_template: t.title_template,
                                  description_template: t.description_template,
                                  scope: {},
                                  priority: 0,
                                  is_default: false,
                                  active: true,
                                }
                              : t,
                            );
                          },
                        },
                        t.builtin ? "Copy & edit" : "Edit",
                      )
                    : null,
                  ),
                );
              }),
          ),
        ),
      );
    }
    function edit(t) {
      t = t || {
        id: null,
        name: "",
        title_template: "{school_name} in {city}, {state} | GurukulGateway",
        description_template: S.meta.builtin.description_template,
        scope: {},
        priority: 0,
        is_default: false,
        active: true,
      };
      var sc = Object.assign({}, t.scope || {}),
        prevId = "",
        msg = h("div"),
        prev = h("div", { class: "seo-prev" });
      var name = h("input", {
        type: "text",
        value: t.name,
        style: "min-width:260px",
        placeholder: "e.g. Boarding schools in Uttarakhand",
      });
      var te = tokenEditor(t.title_template, function () {
          refresh();
        }),
        de = tokenEditor(t.description_template, function () {
          refresh();
        });
      var st = select(
        [["", "Any state"]].concat(
          S.meta.states.map(function (x) {
            return [x, x];
          }),
        ),
        sc.state || "",
        function (e) {
          sc.state = e.target.value;
          refresh();
        },
      );
      var ct = h("input", {
        type: "text",
        value: sc.city || "",
        placeholder: "Any city",
        oninput: function (e) {
          sc.city = e.target.value;
          refresh();
        },
      });
      var ty = select(
        [["", "Any type"]].concat(
          S.meta.types.map(function (x) {
            return [x, x];
          }),
        ),
        sc.type || "",
        function (e) {
          sc.type = e.target.value;
          refresh();
        },
      );
      var bd = select(
        [["", "Any board"]].concat(
          S.meta.boards.map(function (x) {
            return [x, x];
          }),
        ),
        sc.board || "",
        function (e) {
          sc.board = e.target.value;
          refresh();
        },
      );
      var pr = h("input", {
          type: "number",
          value: t.priority,
          style: "width:80px",
        }),
        df = h("input", { type: "checkbox", checked: t.is_default }),
        ac = h("input", { type: "checkbox", checked: t.active });
      var q = h("input", {
        type: "text",
        placeholder: "Type a school name to preview with…",
        style: "min-width:240px",
        oninput: debounce(async function () {
          try {
            var r = await api("schools", { qs: { q: q.value, page: 1 } });
            pick.replaceChildren.apply(
              pick,
              r.rows.slice(0, 10).map(function (x) {
                return h("option", { value: x.id }, x.name + " — " + x.city);
              }),
            );
            prevId = pick.value;
            refresh();
          } catch (e) {
            /* ignore */
          }
        }, 300),
      });
      var pick = h("select", {
        onchange: function () {
          prevId = pick.value;
          refresh();
        },
      });
      var refresh = debounce(async function () {
        try {
          var r = await api("preview", {
            body: {
              title_template: te.get(),
              description_template: de.get(),
              school_id: prevId || null,
            },
          });
          var lim = S.meta.limits;
          prev.replaceChildren(
            h(
              "div",
              { class: "seo-muted" },
              "Preview for: " + (r.school ? r.school.name : "—"),
            ),
            h("div", { class: "t" }, r.title || "—"),
            h("div", { class: "d" }, r.description || "—"),
            h(
              "div",
              null,
              counter((r.title || "").length, lim.title_warn, lim.title_max),
              " ",
              counter(
                (r.description || "").length,
                lim.desc_warn,
                lim.desc_max,
              ),
            ),
            r.fallbacks && r.fallbacks.length ?
              note(
                "w",
                "This school has no " +
                  r.fallbacks.join(", ") +
                  " saved, so that part is skipped for it.",
              )
            : null,
            r.warnings && r.warnings.length ? note("w", r.warnings) : null,
            r.errors && r.errors.length ? note("e", r.errors) : null,
          );
        } catch (e) {
          prev.replaceChildren(note("e", e.list));
        }
      }, 250);
      editor.replaceChildren(
        h(
          "div",
          { class: "seo-card" },
          h("h3", null, t.id ? "Edit template" : "New template"),
          h(
            "div",
            { class: "seo-row" },
            h("label", null, "Name ", name),
            h("label", null, "Priority ", pr),
            h("label", null, df, " Default for all other schools"),
            h("label", null, ac, " Active"),
          ),
          h(
            "p",
            null,
            h("b", null, "Applies to: "),
            h(
              "span",
              { class: "seo-muted" },
              'leave everything on "Any" for all schools (use with "Default"), or narrow it to a group of schools',
            ),
            h("div", { class: "seo-row" }, st, ct, ty, bd),
          ),
          h("p", null, h("b", null, "SEO title")),
          te.el,
          h("p", null, h("b", null, "Meta description")),
          de.el,
          h(
            "p",
            null,
            h("b", null, "Live preview "),
            h("span", { class: "seo-muted" }, "with a real school: "),
            q,
            pick,
          ),
          prev,
          msg,
          h(
            "div",
            { class: "seo-row", style: "margin-top:10px" },
            h("button", { class: "seo-b p", onclick: save }, "Save template"),
            h(
              "button",
              {
                class: "seo-b",
                onclick: function () {
                  editor.replaceChildren();
                },
              },
              "Cancel",
            ),
          ),
        ),
      );
      refresh();
      async function save() {
        sc.city = ct.value;
        try {
          var r = await api("template_save", {
            body: {
              id: t.id,
              name: name.value,
              title_template: te.get(),
              description_template: de.get(),
              scope: sc,
              priority: pr.value,
              is_default: df.checked,
              active: ac.checked,
            },
          });
          await loadMeta();
          msg.replaceChildren(
            note(
              "s",
              "Saved. It applies to " +
                r.affected_schools +
                " school(s) in its scope. Cached pages refresh within about a minute.",
            ),
          );
          draw();
        } catch (e) {
          msg.replaceChildren(note("e", e.list));
        }
      }
    }
  }

  // =========================================================== HISTORY TAB
  function diffText(o, n) {
    var keys = Object.keys(Object.assign({}, o || {}, n || {})).filter(
      function (k) {
        return JSON.stringify((o || {})[k]) !== JSON.stringify((n || {})[k]);
      },
    );
    return keys.length ?
        keys
          .map(function (k) {
            return (
              k.replace(/_/g, " ") +
              ": " +
              short(
                JSON.stringify((o || {})[k] === undefined ? "" : (o || {})[k]),
                40,
              ) +
              " → " +
              short(JSON.stringify((n || {})[k]), 40)
            );
          })
          .join(" · ")
      : "no field changed";
  }
  async function renderHistory() {
    var tbl = h("div", { class: "seo-scroll" }),
      msg = h("div"),
      hs = S.hist;
    pane.replaceChildren(
      h(
        "div",
        { class: "seo-card" },
        h(
          "div",
          { class: "seo-row" },
          select(
            [
              ["", "Schools and templates"],
              ["school", "School changes"],
              ["template", "Template changes"],
            ],
            hs.kind,
            function (e) {
              hs.kind = e.target.value;
              hs.page = 1;
              renderHistory();
            },
          ),
          h("input", {
            type: "text",
            placeholder: "School id",
            value: hs.school_id,
            style: "width:110px",
            onchange: function (e) {
              hs.school_id = e.target.value.trim();
              hs.page = 1;
              renderHistory();
            },
          }),
          h(
            "span",
            { class: "seo-muted" },
            "Every save, bulk action and restore is listed: who, when, which schools, old and new values.",
          ),
        ),
        msg,
        tbl,
      ),
    );
    try {
      var r = await api("history", {
        qs: { kind: hs.kind, school_id: hs.school_id, page: hs.page },
      });
      tbl.replaceChildren(
        h(
          "table",
          { class: "seo-t" },
          h(
            "thead",
            null,
            h(
              "tr",
              null,
              h("th", null, "When"),
              h("th", null, "Who"),
              h("th", null, "What"),
              h("th", null, "Change"),
              h("th", null, "Batch"),
              h("th", null, ""),
            ),
          ),
          h(
            "tbody",
            null,
            r.rows.length ?
              r.rows.map(function (v) {
                return h(
                  "tr",
                  null,
                  h("td", null, new Date(v.at).toLocaleString()),
                  h("td", null, v.actor || "—"),
                  h(
                    "td",
                    null,
                    h("b", null, v.target),
                    h(
                      "div",
                      { class: "seo-muted" },
                      v.kind + " · " + v.action.replace(/_/g, " "),
                    ),
                  ),
                  h("td", { style: "max-width:380px" }, diffText(v.old, v.new)),
                  h(
                    "td",
                    null,
                    v.batch_size > 1 ? v.batch_size + " schools" : "1",
                  ),
                  h(
                    "td",
                    null,
                    CAN_EDIT && v.restorable ?
                      h(
                        "div",
                        { class: "seo-row" },
                        h(
                          "button",
                          {
                            class: "seo-b",
                            onclick: function () {
                              restore(
                                { version_id: v.id },
                                "Put back the values this change replaced?",
                              );
                            },
                          },
                          "Restore this",
                        ),
                        v.batch_size > 1 && v.kind === "school" ?
                          h(
                            "button",
                            {
                              class: "seo-b d",
                              onclick: function () {
                                restore(
                                  { batch_id: v.batch_id },
                                  "Undo this whole bulk change for all " +
                                    v.batch_size +
                                    " schools?",
                                );
                              },
                            },
                            "Restore whole batch",
                          )
                        : null,
                      )
                    : null,
                  ),
                );
              })
            : h(
                "tr",
                null,
                h("td", { colspan: 6, class: "seo-muted" }, "No history yet."),
              ),
          ),
        ),
        h(
          "div",
          { class: "seo-row", style: "margin-top:8px" },
          h(
            "button",
            {
              class: "seo-b",
              disabled: r.page <= 1,
              onclick: function () {
                hs.page--;
                renderHistory();
              },
            },
            "‹ Newer",
          ),
          h(
            "span",
            { class: "seo-muted" },
            "Page " + r.page + " of " + r.pages,
          ),
          h(
            "button",
            {
              class: "seo-b",
              disabled: r.page >= r.pages,
              onclick: function () {
                hs.page++;
                renderHistory();
              },
            },
            "Older ›",
          ),
        ),
      );
    } catch (e) {
      tbl.replaceChildren(note("e", e.list));
    }
    async function restore(body, q) {
      if (!confirm(q + " This is recorded in history too.")) return;
      try {
        var x = await api("history_restore", { body: body });
        await loadMeta();
        renderHistory();
        setTimeout(function () {
          msg.replaceChildren(
            note("s", "Restored " + x.restored + " item(s)."),
          );
        }, 50);
      } catch (e) {
        msg.replaceChildren(note("e", e.list));
      }
    }
  }

  loadMeta()
    .then(function () {
      showTab("schools");
    })
    .catch(function (e) {
      root.replaceChildren(note("e", e.list));
    });
})();

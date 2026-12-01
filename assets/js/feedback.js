// Feedback system for the portfolio.
// Active only when window.FEEDBACK_CONFIG.enabled is true (see
// assets/js/feedback-config.js, the single on/off switch in this repo).
// When active, the owner can click or right-click any element to attach a
// note. Entries are stored in localStorage with page, CSS path, element
// snippet and coordinates, and can be exported as JSON (copy or download)
// for the next iteration.
(function () {
  "use strict";
  var config = window.FEEDBACK_CONFIG || {};
  if (!config.enabled) return;

  var STORAGE_KEY = "ms-portfolio-feedback";
  var MODE_KEY = "ms-portfolio-feedback-mode";
  var entries = loadEntries();
  var modeOn = false;
  var formTarget = null;
  var lastX = 0;
  var lastY = 0;
  var hoverEl = null;

  function loadEntries() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function persist() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  }

  function currentPage() {
    return location.pathname.replace(/^\//, "") || "index.html";
  }

  function cssPath(el) {
    var parts = [];
    var node = el;
    while (node && node.nodeType === 1 && node.tagName !== "HTML") {
      var part = node.tagName.toLowerCase();
      if (node.id) {
        parts.unshift(part + "#" + node.id);
        break;
      }
      var cls = Array.prototype.filter
        .call(node.classList, function (c) { return c.indexOf("fb-") !== 0; })
        .slice(0, 2)
        .join(".");
      if (cls) part += "." + cls;
      var parent = node.parentElement;
      if (parent) {
        var same = Array.prototype.filter.call(parent.children, function (c) {
          return c.tagName === node.tagName;
        });
        if (same.length > 1) part += ":nth-of-type(" + (same.indexOf(node) + 1) + ")";
      }
      parts.unshift(part);
      node = parent;
    }
    return parts.join(" > ");
  }

  function describe(el) {
    var text = (el.textContent || "").replace(/\s+/g, " ").trim();
    return {
      tag: el.tagName.toLowerCase(),
      id: el.id || null,
      classes: Array.prototype.filter.call(el.classList, function (c) {
        return c.indexOf("fb-") !== 0;
      }),
      text: text.slice(0, 80),
    };
  }

  // ---------- UI ----------
  var toggle = document.createElement("button");
  toggle.id = "fb-toggle";
  toggle.type = "button";
  toggle.innerHTML = 'FB<span class="fb-count" id="fb-count"></span>';
  toggle.setAttribute("aria-label", "Toggle feedback mode and panel");

  var panel = document.createElement("div");
  panel.id = "fb-panel";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "Feedback panel");
  panel.innerHTML =
    '<div class="fb-head"><strong>Feedback</strong>' +
    '<span class="fb-hint">click or right-click any element to annotate it, Esc exits</span></div>' +
    '<div id="fb-list"></div>' +
    '<div class="fb-row">' +
    '<button type="button" class="fb-btn primary" id="fb-copy">Copy JSON</button>' +
    '<button type="button" class="fb-btn" id="fb-download">Download</button>' +
    '<button type="button" class="fb-btn" id="fb-clear">Clear all</button>' +
    '<button type="button" class="fb-btn" id="fb-exit">Exit mode</button>' +
    "</div>";

  var form = document.createElement("div");
  form.id = "fb-form";
  form.innerHTML =
    '<div class="fb-target" id="fb-target"></div>' +
    '<textarea id="fb-note" rows="4" placeholder="What should change here?"></textarea>' +
    '<div class="fb-row">' +
    '<button type="button" class="fb-btn primary" id="fb-save">Save</button>' +
    '<button type="button" class="fb-btn" id="fb-cancel">Cancel</button>' +
    "</div>";

  document.body.appendChild(toggle);
  document.body.appendChild(panel);
  document.body.appendChild(form);

  // ---------- rendering ----------
  function render() {
    var count = document.getElementById("fb-count");
    count.textContent = entries.length > 0 ? String(entries.length) : "";
    var list = document.getElementById("fb-list");
    list.innerHTML = "";
    if (!entries.length) {
      var empty = document.createElement("p");
      empty.className = "fb-empty";
      empty.textContent = "No feedback yet.";
      list.appendChild(empty);
      return;
    }
    entries.slice().reverse().forEach(function (en) {
      var item = document.createElement("div");
      item.className = "fb-entry";
      var sel = document.createElement("div");
      sel.className = "fb-sel";
      sel.textContent = en.page + " | " + en.selector;
      var note = document.createElement("div");
      note.className = "fb-note";
      note.textContent = en.note;
      var meta = document.createElement("div");
      meta.className = "fb-meta";
      meta.textContent = new Date(en.ts).toLocaleString();
      var del = document.createElement("button");
      del.type = "button";
      del.className = "fb-del";
      del.textContent = "x";
      del.setAttribute("aria-label", "Delete this entry");
      del.addEventListener("click", function () {
        entries = entries.filter(function (e) { return e.id !== en.id; });
        persist();
        render();
        applyMarks();
      });
      item.appendChild(sel);
      item.appendChild(note);
      item.appendChild(meta);
      item.appendChild(del);
      list.appendChild(item);
    });
  }

  function applyMarks() {
    Array.prototype.forEach.call(document.querySelectorAll(".fb-marked"), function (el) {
      el.classList.remove("fb-marked");
      el.removeAttribute("data-fb-n");
    });
    var counts = {};
    entries.forEach(function (en) {
      if (en.page === currentPage()) counts[en.selector] = (counts[en.selector] || 0) + 1;
    });
    Object.keys(counts).forEach(function (sel) {
      try {
        Array.prototype.forEach.call(document.querySelectorAll(sel), function (el) {
          el.classList.add("fb-marked");
          el.setAttribute("data-fb-n", String(counts[sel]));
        });
      } catch (e) {
        // selector no longer matches anything on this page
      }
    });
  }

  // ---------- feedback mode ----------
  function setMode(on) {
    modeOn = on;
    document.body.classList.toggle("feedback-mode", on);
    toggle.classList.toggle("active", on);
    if (on) {
      sessionStorage.setItem(MODE_KEY, "1");
    } else {
      sessionStorage.removeItem(MODE_KEY);
      panel.classList.remove("open");
      form.classList.remove("open");
    }
  }

  function openForm(el, x, y) {
    formTarget = el;
    lastX = x;
    lastY = y;
    var d = describe(el);
    var label = d.tag + (d.id ? "#" + d.id : "") + (d.classes.length ? "." + d.classes.join(".") : "");
    document.getElementById("fb-target").textContent =
      label + (d.text ? ' | "' + d.text + '"' : "");
    var note = document.getElementById("fb-note");
    note.value = "";
    form.classList.add("open");
    var w = 320;
    var h = 250;
    form.style.left = Math.max(8, Math.min(x, window.innerWidth - w - 8)) + "px";
    form.style.top = Math.max(8, Math.min(y + 14, window.innerHeight - h - 8)) + "px";
    note.focus();
  }

  function exportPayload() {
    return JSON.stringify(
      { site: location.origin, exportedAt: new Date().toISOString(), entries: entries },
      null,
      2
    );
  }

  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch (e) { /* ignore */ }
    document.body.removeChild(ta);
  }

  // ---------- events ----------
  toggle.addEventListener("click", function () {
    if (!modeOn) {
      setMode(true);
      panel.classList.add("open");
    } else {
      panel.classList.toggle("open");
    }
  });

  document.addEventListener("click", function (e) {
    if (!modeOn) return;
    if (e.target.closest("#fb-panel, #fb-toggle, #fb-form")) return;
    e.preventDefault();
    e.stopPropagation();
    openForm(e.target, e.clientX, e.clientY);
  }, true);

  document.addEventListener("contextmenu", function (e) {
    if (!modeOn) return;
    if (e.target.closest("#fb-panel, #fb-toggle, #fb-form")) return;
    e.preventDefault();
    openForm(e.target, e.clientX, e.clientY);
  }, true);

  document.addEventListener("mouseover", function (e) {
    if (!modeOn) return;
    if (e.target.closest("#fb-panel, #fb-toggle, #fb-form")) return;
    if (hoverEl) hoverEl.classList.remove("fb-hover");
    hoverEl = e.target;
    if (hoverEl) hoverEl.classList.add("fb-hover");
  });

  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (form.classList.contains("open")) {
      form.classList.remove("open");
      return;
    }
    if (modeOn) {
      setMode(false);
      return;
    }
    panel.classList.remove("open");
  });

  document.getElementById("fb-save").addEventListener("click", function () {
    var note = document.getElementById("fb-note").value.trim();
    if (note && formTarget) {
      entries.push({
        id: Date.now() + "-" + Math.random().toString(36).slice(2, 7),
        ts: new Date().toISOString(),
        page: currentPage(),
        selector: cssPath(formTarget),
        element: describe(formTarget),
        x: lastX,
        y: lastY,
        note: note,
      });
      persist();
      render();
      applyMarks();
    }
    form.classList.remove("open");
    formTarget = null;
  });

  document.getElementById("fb-cancel").addEventListener("click", function () {
    form.classList.remove("open");
    formTarget = null;
  });

  document.getElementById("fb-copy").addEventListener("click", function () {
    var btn = this;
    var text = exportPayload();
    function done() {
      btn.textContent = "Copied!";
      setTimeout(function () { btn.textContent = "Copy JSON"; }, 1500);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text); done(); });
    } else {
      fallbackCopy(text);
      done();
    }
  });

  document.getElementById("fb-download").addEventListener("click", function () {
    var blob = new Blob([exportPayload()], { type: "application/json" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "portfolio-feedback-" + new Date().toISOString().slice(0, 10) + ".json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(a.href);
  });

  document.getElementById("fb-clear").addEventListener("click", function () {
    if (!entries.length) return;
    if (window.confirm("Delete all " + entries.length + " feedback entries?")) {
      entries = [];
      persist();
      render();
      applyMarks();
    }
  });

  document.getElementById("fb-exit").addEventListener("click", function () {
    setMode(false);
  });

  // ---------- init ----------
  render();
  applyMarks();
  if (sessionStorage.getItem(MODE_KEY) === "1") setMode(true);
})();

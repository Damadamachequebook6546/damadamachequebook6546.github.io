// Feedback system for the portfolio.
// Active only when window.FEEDBACK_CONFIG.enabled is true (see
// assets/js/feedback-config.js, the single on/off switch in this repo).
// When active, the owner can click or right-click any element to attach a
// note. Entries are buffered in localStorage and can be pushed into the repo
// with "Save to repo" (GitHub Contents API, token kept in localStorage only)
// or sent as a prefilled GitHub issue with "Send as issue" (no token needed).
(function () {
  "use strict";
  var config = window.FEEDBACK_CONFIG || {};
  if (!config.enabled) return;

  var STORAGE_KEY = "ms-portfolio-feedback";
  var MODE_KEY = "ms-portfolio-feedback-mode";
  var TOKEN_KEY = "ms-portfolio-feedback-token";
  var API = "https://api.github.com/repos/" + (config.repo || "");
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

  function b64encode(str) {
    if (window.TextEncoder) {
      var bytes = new TextEncoder().encode(str);
      var bin = "";
      for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
      return btoa(bin);
    }
    return btoa(unescape(encodeURIComponent(str)));
  }

  function b64decode(b64) {
    var bin = atob(String(b64).replace(/\n/g, ""));
    if (window.TextDecoder) {
      var bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return new TextDecoder().decode(bytes);
    }
    return decodeURIComponent(escape(bin));
  }

  function authHeaders(token) {
    return {
      "Authorization": "Bearer " + token,
      "Accept": "application/vnd.github+json",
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
    '<button type="button" class="fb-btn primary" id="fb-save-repo">Save to repo</button>' +
    '<button type="button" class="fb-btn" id="fb-issue">Send as issue</button>' +
    '<button type="button" class="fb-btn" id="fb-copy">Copy JSON</button>' +
    '<button type="button" class="fb-btn" id="fb-download">Download</button>' +
    '<button type="button" class="fb-btn" id="fb-clear">Clear all</button>' +
    '<button type="button" class="fb-btn" id="fb-exit">Exit mode</button>' +
    "</div>" +
    '<div class="fb-conn" id="fb-conn"></div>' +
    '<div class="fb-row fb-token-row">' +
    '<input type="password" id="fb-token" placeholder="GitHub token (fine-grained, Contents write on this repo)">' +
    '<button type="button" class="fb-btn" id="fb-connect">Connect</button>' +
    '<button type="button" class="fb-btn" id="fb-disconnect">Disconnect</button>' +
    "</div>" +
    '<div class="fb-status" id="fb-status"></div>';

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

  function setStatus(msg) {
    document.getElementById("fb-status").textContent = msg;
  }

  function updateConn() {
    var has = !!localStorage.getItem(TOKEN_KEY);
    document.getElementById("fb-conn").textContent = has
      ? "GitHub: token connected (stored in this browser only, never in the repo)"
      : "GitHub: not connected. Save to repo needs a token; Send as issue works without one.";
  }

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
      meta.textContent = new Date(en.ts).toLocaleString() + (en.sent ? " | saved to repo" : "");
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

  // ---------- push to repo (GitHub Contents API) ----------
  async function saveToRepo() {
    var token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      setStatus("Connect a GitHub token first (below), or use Send as issue.");
      return;
    }
    var unsent = entries.filter(function (e) { return !e.sent; });
    if (!unsent.length) {
      setStatus("Nothing new to save, all entries are already in the repo.");
      return;
    }
    setStatus("Saving " + unsent.length + " entries to " + config.feedbackPath + " ...");
    try {
      var path = config.feedbackPath;
      var getRes = await fetch(API + "/contents/" + path + "?ref=main", {
        headers: authHeaders(token),
      });
      if (getRes.status === 401 || getRes.status === 403) {
        throw new Error("GitHub rejected the token (" + getRes.status + "). Use a fine-grained token with Contents read+write on " + config.repo + ".");
      }
      var existing = null;
      if (getRes.ok) existing = await getRes.json();

      var data = { site: location.origin, updatedAt: new Date().toISOString(), entries: [] };
      if (existing && existing.content) {
        try {
          var parsed = JSON.parse(b64decode(existing.content));
          if (parsed && Array.isArray(parsed.entries)) data = parsed;
        } catch (e) { /* start fresh if the file is not valid JSON */ }
      }
      data.site = location.origin;
      data.updatedAt = new Date().toISOString();
      data.entries = data.entries.concat(unsent);

      var body = {
        message: "feedback: add " + unsent.length + " entr" + (unsent.length === 1 ? "y" : "ies") + " from portfolio feedback mode",
        content: b64encode(JSON.stringify(data, null, 2)),
        branch: "main",
      };
      if (existing && existing.sha) body.sha = existing.sha;

      var putRes = await fetch(API + "/contents/" + path, {
        method: "PUT",
        headers: Object.assign({ "Content-Type": "application/json" }, authHeaders(token)),
        body: JSON.stringify(body),
      });
      if (!putRes.ok) {
        var err = {};
        try { err = await putRes.json(); } catch (e) { /* ignore */ }
        throw new Error("Save failed (" + putRes.status + "): " + (err.message || "check token permissions"));
      }
      unsent.forEach(function (e) { e.sent = true; });
      persist();
      render();
      applyMarks();
      setStatus("Saved " + unsent.length + " entries to " + path + " on main (Pages will rebuild).");
    } catch (e) {
      setStatus(String(e.message || e));
    }
  }

  // ---------- send as prefilled GitHub issue (no token needed) ----------
  function sendAsIssue() {
    if (!entries.length) {
      setStatus("No feedback yet.");
      return;
    }
    var lines = entries.map(function (en) {
      return (
        "### " + en.page + " | `" + en.selector + "`\n" +
        (en.element && en.element.text ? "> " + en.element.text + "\n" : "") +
        en.note + "\n\n" + en.ts
      );
    });
    var body =
      "Feedback collected on " + location.origin + " via the portfolio feedback mode.\n\n" +
      lines.join("\n---\n\n");
    var url =
      "https://github.com/" + config.repo + "/issues/new?title=" +
      encodeURIComponent("Portfolio feedback (" + entries.length + " entries)") +
      "&body=" + encodeURIComponent(body) +
      (config.issueLabel ? "&labels=" + encodeURIComponent(config.issueLabel) : "");
    window.open(url, "_blank", "noopener");
    setStatus("Opened a prefilled issue in a new tab; submit it on GitHub.");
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
        sent: false,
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

  document.getElementById("fb-save-repo").addEventListener("click", function () {
    saveToRepo();
  });

  document.getElementById("fb-issue").addEventListener("click", sendAsIssue);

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
      setStatus("Cleared.");
    }
  });

  document.getElementById("fb-exit").addEventListener("click", function () {
    setMode(false);
  });

  document.getElementById("fb-connect").addEventListener("click", async function () {
    var t = document.getElementById("fb-token").value.trim();
    if (!t) {
      setStatus("Paste a token first.");
      return;
    }
    setStatus("Checking token...");
    try {
      var res = await fetch(API, { headers: authHeaders(t) });
      if (!res.ok) throw new Error("Token rejected by GitHub (" + res.status + ").");
      localStorage.setItem(TOKEN_KEY, t);
      document.getElementById("fb-token").value = "";
      updateConn();
      setStatus("Connected. Save to repo commits to " + config.feedbackPath + " on main.");
    } catch (e) {
      setStatus(String(e.message || e));
    }
  });

  document.getElementById("fb-disconnect").addEventListener("click", function () {
    localStorage.removeItem(TOKEN_KEY);
    updateConn();
    setStatus("Token removed from this browser.");
  });

  // ---------- init ----------
  render();
  applyMarks();
  updateConn();
  if (sessionStorage.getItem(MODE_KEY) === "1") setMode(true);
})();

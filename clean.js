// lastout.dev/clean.html: cleans pasted terminal output in the visitor's
// browser. The work is done by clean.wasm (crates/lastout-web, built by
// scripts/build-web-tool.sh), the same render, redact and condense code as
// the app.
//
// What a visitor pastes may hold secrets, so this file makes one request,
// for clean.wasm on this site, and no other: no analytics, no storage of
// the text, no third-party script. site/test/clean.test.mjs holds it to that.
(function () {
  "use strict";

  /**
   * Wraps the module's three exports (lo_alloc, lo_free, lo_clean) as
   * clean(command, output, mode) → the parsed result. Strings cross as
   * UTF-8 bytes in the module's memory.
   */
  function makeCleaner(exports) {
    var encoder = new TextEncoder();
    var decoder = new TextDecoder();
    function put(text) {
      var bytes = encoder.encode(text);
      var ptr = exports.lo_alloc(bytes.length) >>> 0;
      // The memory's buffer is replaced whenever it grows: look it up now.
      new Uint8Array(exports.memory.buffer, ptr, bytes.length).set(bytes);
      return { ptr: ptr, len: bytes.length };
    }
    return function clean(command, output, mode) {
      var cmd = put(command);
      var out = put(output);
      var packed;
      try {
        packed = exports.lo_clean(cmd.ptr, cmd.len, out.ptr, out.len, mode);
      } finally {
        exports.lo_free(cmd.ptr, cmd.len);
        exports.lo_free(out.ptr, out.len);
      }
      var ptr = Number(packed >> 32n);
      var len = Number(packed & 0xffffffffn);
      var json = decoder.decode(new Uint8Array(exports.memory.buffer, ptr, len));
      exports.lo_free(ptr, len);
      return JSON.parse(json);
    };
  }

  /** A log that shows every step: repeats, a long middle, an error, secrets. None of the secrets is real. */
  function exampleLog() {
    var lines = ["> shop-api@2.4.1 deploy", "> node scripts/deploy.mjs --env production", ""];
    lines.push("DATABASE_URL=postgres://shop:" + "s3cr3t-Pa55w0rd" + "@db.internal:5432/shop");
    lines.push("GITHUB_TOKEN=" + "ghp_" + "Zx9Qm4Lk2Vb7Nc1Rt8Yw5Hs3Df6Gj0PaEuIo");
    lines.push("Resolving packages...");
    for (var i = 0; i < 6; i++) lines.push("npm warn deprecated inflight@1.0.6: This module is not supported, and leaks memory.");
    for (var n = 1; n <= 1400; n++) lines.push("[" + String(n).padStart(4, " ") + "/1400] transpiled src/modules/module-" + n + ".ts in " + (3 + (n * 7) % 23) + "ms");
    lines.push("Running migrations...");
    lines.push("curl -s -H 'Authorization: Bearer " + "eyJhbGciOiJIUzI1NiJ9" + "." + "eyJzdWIiOiJkZXBsb3kifQ" + "." + "c2lnbmF0dXJlLW5vdC1yZWFs" + "' https://api.internal/migrate");
    lines.push("error: relation \"orders_v2\" does not exist");
    lines.push("    at Parser.parseErrorMessage (node_modules/pg-protocol/dist/parser.js:283:98)");
    lines.push("    at migrate (scripts/deploy.mjs:41:9)");
    for (var k = 1; k <= 900; k++) lines.push("[cleanup] removed .cache/chunk-" + k + ".tmp");
    lines.push("npm error code 1");
    lines.push("npm error command failed: node scripts/deploy.mjs --env production");
    return lines.join("\n") + "\n";
  }

  // The test reads these without a page.
  window.LastoutClean = { makeCleaner: makeCleaner, exampleLog: exampleLog };
  if (!document.getElementById("tool")) return;

  // The page's content policy runs no inline handler: the font sheet is
  // loaded as print (it would hold the page blank where Google is
  // unreachable) and switched on here.
  var fonts = document.getElementById("fonts");
  if (fonts) {
    if (fonts.sheet) fonts.media = "all";
    else fonts.addEventListener("load", function () { fonts.media = "all"; });
  }

  // Language: ?lang= (or #zh), then a choice saved on this site, then the
  // browser's, else English. The same rule as the other pages.
  var LANG_KEY = "lastoutLang";
  var LANGS = { en: true, zh: true };
  var TITLES = {
    en: "Clean terminal output before you paste it into an AI — Lastout",
    zh: "把终端输出清理好再贴给 AI — Lastout",
  };
  var TEXT = {
    en: {
      loading: "Loading the cleaner…",
      ready: "Ready. Nothing is sent anywhere.",
      working: "Cleaning…",
      failed: "The cleaner couldn't start in this browser (it needs WebAssembly). Nothing was sent.",
      crashed: "The cleaner stopped on this input. Nothing was sent; reload the page to try again.",
      tooBig: "That is more than 64 MB. Cut the file down first (for example: tail -n 200000 build.log).",
      unreadable: "That file couldn't be read.",
      lines: function (a, b) { return "<b>" + a + "</b> → <b>" + b + "</b> lines"; },
      chars: function (a, b) { return "<b>" + a + "</b> → <b>" + b + "</b> characters"; },
      masked: function (n) { return n + " recognized secret" + (n === 1 ? "" : "s") + " masked"; },
      none: "no recognized secrets found",
      copied: "Copied",
      copy: "Copy",
    },
    zh: {
      loading: "正在加载清理模块…",
      ready: "可以用了。不会有任何内容发出去。",
      working: "正在清理…",
      failed: "清理模块在这个浏览器里启动不了（需要 WebAssembly）。没有任何内容发出去。",
      crashed: "清理模块在这段输入上停了。没有任何内容发出去；刷新页面可以再试。",
      tooBig: "超过 64 MB 了。先把文件截短（比如：tail -n 200000 build.log）。",
      unreadable: "这个文件读不出来。",
      lines: function (a, b) { return "<b>" + a + "</b> → <b>" + b + "</b> 行"; },
      chars: function (a, b) { return "<b>" + a + "</b> → <b>" + b + "</b> 字符"; },
      masked: function (n) { return "遮盖了 " + n + " 处识别出的密钥"; },
      none: "没有发现认得的密钥",
      copied: "已复制",
      copy: "复制",
    },
  };
  var lang = "en";
  var langButtons = document.querySelectorAll("[data-lang]");

  function savedLang() {
    try { return window.localStorage.getItem(LANG_KEY); } catch (e) { return null; }
  }
  function firstLang() {
    var asked = new URLSearchParams(location.search).get("lang") || (location.hash === "#zh" ? "zh" : "");
    if (LANGS.hasOwnProperty(asked)) return asked;
    var saved = savedLang();
    if (LANGS.hasOwnProperty(saved)) return saved;
    return /^zh\b/i.test((window.navigator && window.navigator.language) || "") ? "zh" : "en";
  }
  // The address outranks the saved choice, so an address that names a
  // language follows the buttons: a reload then shows what was picked.
  function keepInAddress(picked) {
    var query = new URLSearchParams(location.search);
    if (!query.has("lang") && location.hash !== "#zh") return;
    query.set("lang", picked);
    try {
      window.history.replaceState(null, "", location.pathname + "?" + query + (location.hash === "#zh" ? "" : location.hash));
    } catch (e) { /* the page still shows the pick */ }
  }
  function pick(picked) {
    lang = picked;
    document.querySelectorAll("[data-doc]").forEach(function (d) { d.hidden = d.getAttribute("data-doc") !== lang; });
    document.querySelectorAll("[data-ui]").forEach(function (d) { d.hidden = d.getAttribute("data-ui") !== lang; });
    document.title = TITLES[lang];
    langButtons.forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-lang") === lang)); });
    // Links to the other pages open them in the same language.
    document.querySelectorAll("[data-lang-link]").forEach(function (a) {
      var parts = a.getAttribute("href").match(/^([^?#]*)(\?[^#]*)?(#.*)?$/);
      var query = new URLSearchParams(parts[2] || "");
      if (lang === "zh") query.set("lang", "zh");
      else query.delete("lang");
      var q = query.toString();
      a.setAttribute("href", parts[1] + (q ? "?" + q : "") + (parts[3] || ""));
    });
    document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
    input.placeholder = input.getAttribute("data-ph-" + lang);
    render();
  }

  var input = document.getElementById("in");
  var output = document.getElementById("out");
  var command = document.getElementById("cmd");
  var stats = document.getElementById("stats");
  var copy = document.getElementById("copy");
  var file = document.getElementById("file");
  var pane = document.getElementById("in-pane");
  var modeButtons = document.querySelectorAll("#modes [data-mode]");
  var MAX_BYTES = 64 * 1024 * 1024;

  var clean = null; // set once the module has loaded
  var state = "loading"; // loading | ready | failed | crashed
  var mode = 0;
  var last = null; // the last result, for redrawing the stats in the other language
  var problem = ""; // a key of TEXT for a refused file

  function number(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }
  function escapeHtml(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
  }
  /** The line under the panes. Only numbers and rule labels from the module go into it, escaped. */
  function render() {
    var t = TEXT[lang];
    copy.disabled = !last;
    if (problem) { stats.innerHTML = '<span class="bad">' + t[problem] + "</span>"; return; }
    if (state === "failed" || state === "crashed") { stats.innerHTML = '<span class="bad">' + t[state] + "</span>"; return; }
    if (state === "loading") { stats.textContent = t.loading; return; }
    if (!last) { stats.textContent = t.ready; return; }
    var parts = [t.lines(number(last.original_lines), number(last.kept_lines)), t.chars(number(last.original_chars), number(last.chars))];
    var total = last.redactions.reduce(function (sum, r) { return sum + r[1]; }, 0);
    if (total) {
      var rules = last.redactions.map(function (r) { return escapeHtml(r[0]) + (r[1] > 1 ? " ×" + r[1] : ""); }).join(", ");
      parts.push('<span class="hit">' + t.masked(total) + "</span> (" + rules + ")");
    } else {
      parts.push(t.none);
    }
    stats.innerHTML = parts.join(" · ");
  }

  function run() {
    problem = "";
    if (!clean) return render();
    if (!input.value && !command.value.trim()) {
      last = null;
      output.value = "";
      return render();
    }
    try {
      last = clean(command.value, input.value, mode);
      output.value = last.markdown;
    } catch (e) {
      // A trap leaves the module's memory in no known state: stop using it.
      clean = null;
      last = null;
      state = "crashed";
      output.value = "";
    }
    render();
  }

  // A large input takes seconds, on this thread: say so, let the browser
  // paint that, then start.
  var LARGE = 1000000;
  var timer = 0;
  function start() {
    window.clearTimeout(timer);
    if (clean && input.value.length > LARGE) {
      stats.textContent = TEXT[lang].working;
      timer = window.setTimeout(run, 40);
    } else {
      run();
    }
  }
  function soon() {
    window.clearTimeout(timer);
    timer = window.setTimeout(start, input.value.length > LARGE ? 350 : 120);
  }
  input.addEventListener("input", soon);
  command.addEventListener("input", soon);

  modeButtons.forEach(function (b) {
    b.addEventListener("click", function () {
      mode = Number(b.getAttribute("data-mode"));
      modeButtons.forEach(function (o) { o.setAttribute("aria-pressed", String(o === b)); });
      start();
    });
  });

  document.getElementById("example").addEventListener("click", function () {
    command.value = "npm run deploy";
    input.value = exampleLog();
    run();
  });
  document.getElementById("clear").addEventListener("click", function () {
    command.value = "";
    input.value = "";
    run();
    input.focus();
  });

  // A file is read here, by the browser, into the text box: it is not uploaded.
  function readFile(f) {
    if (!f) return;
    if (f.size > MAX_BYTES) { problem = "tooBig"; return render(); }
    var reader = new FileReader();
    reader.onload = function () { input.value = String(reader.result); start(); };
    reader.onerror = function () { problem = "unreadable"; render(); };
    reader.readAsText(f);
  }
  document.getElementById("open").addEventListener("click", function () { file.click(); });
  file.addEventListener("change", function () { readFile(file.files[0]); file.value = ""; });
  pane.addEventListener("dragover", function (e) { e.preventDefault(); pane.classList.add("drop"); });
  pane.addEventListener("dragleave", function () { pane.classList.remove("drop"); });
  pane.addEventListener("drop", function (e) {
    e.preventDefault();
    pane.classList.remove("drop");
    readFile(e.dataTransfer && e.dataTransfer.files[0]);
  });

  var copiedTimer = 0;
  copy.addEventListener("click", function () {
    function done() {
      copy.querySelectorAll("[data-ui]").forEach(function (s) { s.textContent = TEXT[s.getAttribute("data-ui")].copied; });
      window.clearTimeout(copiedTimer);
      copiedTimer = window.setTimeout(function () {
        copy.querySelectorAll("[data-ui]").forEach(function (s) { s.textContent = TEXT[s.getAttribute("data-ui")].copy; });
      }, 1600);
    }
    function byHand() {
      output.focus();
      output.select();
      try { if (document.execCommand("copy")) done(); } catch (e) { /* the text is selected: ⌘C copies it */ }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(output.value).then(done, byHand);
    else byHand();
  });

  langButtons.forEach(function (b) {
    b.addEventListener("click", function () {
      var picked = b.getAttribute("data-lang");
      pick(picked);
      // Blocked storage (some private windows): the choice lasts for this page.
      try { window.localStorage.setItem(LANG_KEY, picked); } catch (e) { /* see above */ }
      keepInAddress(picked);
    });
  });
  pick(firstLang());

  // The one request this script makes: the module, from this site.
  fetch("clean.wasm")
    .then(function (response) {
      if (!response.ok) throw new Error("clean.wasm: " + response.status);
      return response.arrayBuffer();
    })
    .then(function (bytes) { return WebAssembly.instantiate(bytes, {}); })
    .then(function (result) {
      clean = makeCleaner(result.instance.exports);
      state = "ready";
      run();
    })
    .catch(function () {
      state = "failed";
      render();
    });
})();

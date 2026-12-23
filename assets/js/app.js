/* ============================================================
   毛概刷题 · 阶段5 块1 — 块4
   块1：基础页面与答题核心
   块2：主题/标签/来源/题型/难度筛选、仅真题、含自编开关、顺序/随机模式
   块3：错题本（待巩固/已掌握、错题重练、连对 2 次归档与撤销、移出/恢复）
   块4：设置与体验（备份导出/导入/清空、自动字号 1.00—1.35、手动缩放、全屏、键盘、字体预检）
   数据：window.MAOGE_BANK（assets/js/bank-data.js）
   存储：localStorage key = maoge.v1（version 4，兼容 v1 / v2 / v3）
   ============================================================ */
(function () {
  'use strict';

  var BANK = window.MAOGE_BANK;
  var STORAGE_KEY = 'maoge.v1';

  function $(sel, root) {
    return (root || document).querySelector(sel);
  }
  function $$(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  }
  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }
  function uniq(list) {
    var out = [];
    (list || []).forEach(function (x) {
      if (out.indexOf(x) === -1) out.push(x);
    });
    return out;
  }

  /* ---------------- 题库 ---------------- */
  var questions = (BANK && Array.isArray(BANK.questions)) ? BANK.questions : [];
  var basePool = questions.filter(function (q) { return !q.duplicateOf; });
  var baseById = {};
  var baseOrder = {};
  basePool.forEach(function (q, i) { baseById[q.id] = q; baseOrder[q.id] = i; });
  var totalCount = (BANK && BANK.meta && BANK.meta.total) ? BANK.meta.total : questions.length;
  var meta = (BANK && BANK.meta) || {};

  var TAG_LABELS = uniq(meta.markerLabels && meta.markerLabels.length ? meta.markerLabels : [
    '【期末真题】', '【考研真题】', '【必考】', '【常考】', '【帽子题】', '【陷阱题】', '【自编】'
  ]);
  var TAG_GUIDE = (meta.markerGuide && meta.markerGuide.labels) || {};

  var SOURCE_OPTIONS = [
    { value: 'REAL', label: '仅真题' },
    { value: '考研真题', label: '考研真题' },
    { value: '期末真题', label: '期末真题' },
    { value: '补充题库', label: '补充题库' },
    { value: '肖1000', label: '肖1000' },
    { value: '肖八模拟', label: '肖八' },
    { value: '肖四模拟', label: '肖四' },
    { value: '自编', label: '自编' }
  ];
  var TYPE_OPTIONS = ['全部', '单选', '多选'];
  var DIFF_OPTIONS = ['易', '中', '难'];

  /* 各筛选项在默认题池（不含 duplicateOf）中的基数 */
  var counts = { themes: {}, sources: {}, types: {}, diffs: {}, tags: {} };
  basePool.forEach(function (q) {
    (q.themes || []).forEach(function (t) { counts.themes[t] = (counts.themes[t] || 0) + 1; });
    counts.sources[q.sourceType] = (counts.sources[q.sourceType] || 0) + 1;
    counts.types[q.type] = (counts.types[q.type] || 0) + 1;
    counts.diffs[q.difficulty] = (counts.diffs[q.difficulty] || 0) + 1;
    (q.markers || []).forEach(function (t) { counts.tags[t] = (counts.tags[t] || 0) + 1; });
  });
  counts.sources.REAL = basePool.filter(function (q) { return q.isRealExam; }).length;
  var selfCount = basePool.filter(function (q) { return q.isSelfMade; }).length;

  var themeOptions = (meta.themeOrder || []).filter(function (t) { return counts.themes[t]; });
  uniq(basePool.reduce(function (acc, q) { return acc.concat(q.themes || []); }, [])).forEach(function (t) {
    if (themeOptions.indexOf(t) === -1) themeOptions.push(t);
  });

  /* ---------------- 元素 ---------------- */
  var el = {
    views: {
      home: $('#view-home'),
      practice: $('#view-practice'),
      done: $('#view-done'),
      wrongbook: $('#view-wrongbook')
    },
    statTotal: $('#stat-total'),
    statPool: $('#stat-pool'),
    statAnswered: $('#stat-answered'),
    statWrong: $('#stat-wrong'),
    btnStart: $('#btn-start'),
    btnRestart: $('#btn-restart'),
    btnWrongbook: $('#btn-wrongbook'),
    homeAlert: $('#home-alert'),
    filterThemes: $('#filter-themes'),
    filterTags: $('#filter-tags'),
    filterSources: $('#filter-sources'),
    filterTypes: $('#filter-types'),
    filterDiffs: $('#filter-difficulties'),
    filterModes: $('#filter-modes'),
    filterTagMode: $('#filter-tagmode'),
    filterIncludeSelf: $('#filter-include-self'),
    filterSelfNote: $('#filter-self-note'),
    filterSummary: $('#filter-summary'),
    filterCount: $('#filter-count'),
    filterEmpty: $('#filter-empty'),
    btnFilterReset: $('#btn-filter-reset'),
    btnHome: $('#btn-home'),
    pgMode: $('#pg-mode'),
    pgIndex: $('#pg-index'),
    pgProgress: $('#pg-progress'),
    pgFill: $('#pg-fill'),
    card: $('#card'),
    front: $('#front'),
    back: $('#back'),
    frontChips: $('#front-chips'),
    frontMarkers: $('#front-markers'),
    frontIndex: $('#front-index'),
    frontType: $('#front-type'),
    frontKicker: $('#front-kicker'),
    frontStem: $('#front-stem'),
    frontBody: $('#front-body'),
    multiHint: $('#multi-hint'),
    frontOptions: $('#front-options'),
    btnConfirm: $('#btn-confirm'),
    backChips: $('#back-chips'),
    backMarkers: $('#back-markers'),
    backIndex: $('#back-index'),
    backType: $('#back-type'),
    backBody: $('#back-body'),
    btnWrong: $('#btn-wrong'),
    srStatus: $('#sr-status'),
    doneAnswered: $('#done-answered'),
    doneCorrect: $('#done-correct'),
    doneWrong: $('#done-wrong'),
    doneSkipped: $('#done-skipped'),
    btnDoneHome: $('#btn-done-home'),
    btnDoneAgain: $('#btn-done-again'),
    wbStatPending: $('#wb-stat-pending'),
    wbStatMastered: $('#wb-stat-mastered'),
    wbStatTotal: $('#wb-stat-total'),
    wbStatAttempts: $('#wb-stat-attempts'),
    btnWbRetry: $('#btn-wb-retry'),
    btnWbRestart: $('#btn-wb-restart'),
    wbMode: $('#wb-mode'),
    wbUndo: $('#wb-undo'),
    wbEmpty: $('#wb-empty'),
    wbPendingSec: $('#wb-pending-sec'),
    wbPendingList: $('#wb-pending-list'),
    wbPendingEmpty: $('#wb-pending-empty'),
    wbPendingCount: $('#wb-pending-count'),
    wbMasteredSec: $('#wb-mastered-sec'),
    wbMasteredList: $('#wb-mastered-list'),
    wbMasteredEmpty: $('#wb-mastered-empty'),
    wbMasteredCount: $('#wb-mastered-count'),
    btnWbHome: $('#btn-wb-home'),
    btnSettings: $('#btn-settings'),
    btnPracticeSettings: $('#btn-practice-settings'),
    settingsDialog: $('#settings-dialog'),
    btnSettingsClose: $('#btn-settings-close'),
    setZoom: $('#set-zoom'),
    setZoomStatus: $('#set-zoom-status'),
    btnFullscreen: $('#btn-fullscreen'),
    fullscreenStatus: $('#fullscreen-status'),
    fontList: $('#font-list'),
    fontWarning: $('#font-warning'),
    btnExport: $('#btn-export'),
    btnImport: $('#btn-import'),
    importFile: $('#import-file'),
    btnClear: $('#btn-clear'),
    setBackupStatus: $('#set-backup-status'),
    confirmDialog: $('#confirm-dialog'),
    confirmTitle: $('#confirm-title'),
    confirmText: $('#confirm-text'),
    btnConfirmCancel: $('#btn-confirm-cancel'),
    btnConfirmOk: $('#btn-confirm-ok')
  };

  /* ---------------- 筛选口径 ---------------- */
  function defaultFilters() {
    return { themes: [], sources: [], tags: [], tagMode: 'all', type: '全部', difficulties: [], includeSelf: true };
  }

  function normalizeFilters(raw) {
    var f = defaultFilters();
    if (!raw || typeof raw !== 'object') return f;
    f.themes = uniq((raw.themes || []).filter(function (t) { return !!counts.themes[t]; }));
    f.sources = uniq((raw.sources || []).filter(function (s) {
      return s === 'REAL' || s === '考研真题' || s === '期末真题' || s === '补充题库' || s === '肖1000' || s === '肖八模拟' || s === '肖四模拟' || s === '自编';
    }));
    if (f.sources.indexOf('REAL') !== -1) f.sources = ['REAL'];
    f.tags = uniq((raw.tags || []).filter(function (t) { return TAG_LABELS.indexOf(t) !== -1; }));
    f.tagMode = raw.tagMode === 'any' ? 'any' : 'all';
    f.type = (raw.type === '单选' || raw.type === '多选') ? raw.type : '全部';
    f.difficulties = uniq((raw.difficulties || []).filter(function (d) { return DIFF_OPTIONS.indexOf(d) !== -1; }));
    f.includeSelf = raw.includeSelf !== false;
    return f;
  }

  function isFilterActive() {
    return filters.themes.length > 0 || filters.sources.length > 0 || filters.tags.length > 0 ||
      filters.type !== '全部' || filters.difficulties.length > 0 || filters.includeSelf === false;
  }

  function matchesFilter(q, f) {
    if (f.themes.length) {
      var hitTheme = f.themes.some(function (t) { return (q.themes || []).indexOf(t) !== -1; });
      if (!hitTheme) return false;
    }
    if (f.sources.length) {
      if (f.sources.indexOf('REAL') !== -1) {
        if (!q.isRealExam) return false;
      } else if (f.sources.indexOf(q.sourceType) === -1) {
        return false;
      }
    }
    if (f.includeSelf === false && q.isSelfMade) return false;
    if (f.type !== '全部' && q.type !== f.type) return false;
    if (f.difficulties.length && f.difficulties.indexOf(q.difficulty) === -1) return false;
    if (f.tags.length) {
      var hitTag = f.tagMode === 'any'
        ? f.tags.some(function (t) { return (q.markers || []).indexOf(t) !== -1; })
        : f.tags.every(function (t) { return (q.markers || []).indexOf(t) !== -1; });
      if (!hitTag) return false;
    }
    return true;
  }

  /* ---------------- 本地状态 ---------------- */
  function normalizeWrongEntry(raw) {
    if (!raw || typeof raw !== 'object') return null;
    var count = Math.max(0, Math.floor(Number(raw.count) || 0));
    var legacy = raw.status !== 'pending' && raw.status !== 'mastered';
    if (legacy) {
      /* v1 / v2：{ count, createdAt, lastAt } → 待巩固 */
      return {
        status: 'pending',
        count: count,
        streak: 0,
        addedBy: count > 0 ? 'auto' : 'manual',
        createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : null,
        lastAt: typeof raw.lastAt === 'string' ? raw.lastAt : null,
        lastWrongAt: count > 0 && typeof raw.lastAt === 'string' ? raw.lastAt : null,
        masteredAt: null,
        lastAnswerAt: null
      };
    }
    return {
      status: raw.status,
      count: count,
      streak: Math.min(2, Math.max(0, Math.floor(Number(raw.streak) || 0))),
      addedBy: raw.addedBy === 'manual' ? 'manual' : 'auto',
      createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : null,
      lastAt: typeof raw.lastAt === 'string' ? raw.lastAt : null,
      lastWrongAt: typeof raw.lastWrongAt === 'string' ? raw.lastWrongAt : null,
      masteredAt: typeof raw.masteredAt === 'string' ? raw.masteredAt : null,
      lastAnswerAt: typeof raw.lastAnswerAt === 'string' ? raw.lastAnswerAt : null
    };
  }

  function emptyState() {
    return {
      version: 4,
      answered: {},
      wrong: {},
      filters: defaultFilters(),
      settings: { mode: 'order', wrongMode: 'order', zoom: 'auto' },
      round: null,
      wrongRound: null
    };
  }

  function readRound(raw) {
    if (!raw || typeof raw !== 'object') return null;
    if (typeof raw.sig !== 'string' || !Array.isArray(raw.order)) return null;
    if (typeof raw.index !== 'number' || !isFinite(raw.index)) return null;
    var order = raw.order.filter(function (x) { return typeof x === 'string'; });
    if (!order.length || order.length !== raw.order.length) return null;
    var startedAt = (typeof raw.startedAt === 'number' && isFinite(raw.startedAt)) ? raw.startedAt : null;
    return { sig: raw.sig, order: order, index: Math.max(0, Math.floor(raw.index)), startedAt: startedAt };
  }

  /* 将 localStorage 读取或导入的原始状态归一化（v1 / v2 / v3 → v4） */
  function normalizeState(parsed) {
    var s = emptyState();
    if (!parsed || typeof parsed !== 'object') return s;
    if (parsed.answered && typeof parsed.answered === 'object') s.answered = parsed.answered;
    if (parsed.wrong && typeof parsed.wrong === 'object') {
      Object.keys(parsed.wrong).forEach(function (id) {
        if (!baseById[id]) return;
        var entry = normalizeWrongEntry(parsed.wrong[id]);
        if (entry) s.wrong[id] = entry;
      });
    }
    s.filters = normalizeFilters(parsed.filters);
    s.settings.mode = (parsed.settings && parsed.settings.mode === 'random') ? 'random' : 'order';
    s.settings.wrongMode = (parsed.settings && parsed.settings.wrongMode === 'random') ? 'random' : 'order';
    var zoomRaw = parsed.settings && parsed.settings.zoom;
    s.settings.zoom = (zoomRaw === '100' || zoomRaw === '125' || zoomRaw === '150') ? zoomRaw : 'auto';
    s.round = readRound(parsed.round);
    s.wrongRound = readRound(parsed.wrongRound);
    return s;
  }

  function loadState() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return emptyState();
      return normalizeState(JSON.parse(raw));
    } catch (err) {
      return emptyState();
    }
  }

  var state = loadState();
  var filters = state.filters;
  var mode = state.settings.mode;
  var wrongMode = state.settings.wrongMode;
  var zoom = state.settings.zoom;
  var ZOOM_OPTIONS = [
    { value: 'auto', label: '自动适配' },
    { value: '100', label: '100%' },
    { value: '125', label: '125%' },
    { value: '150', label: '150%' }
  ];

  function saveState() {
    state.filters = filters;
    state.settings.mode = mode;
    state.settings.wrongMode = wrongMode;
    state.settings.zoom = zoom;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      /* 本地存储不可用时不影响本页练习 */
    }
  }

  /* ---------------- 运行态 ---------------- */
  var session = new Map();      // id -> { selected: string[], correct: boolean }
  var filteredPool = [];
  var activePool = [];          // 本轮实际出题序列（按 round.order / wrongRound.order）
  var currentIndex = 0;
  var multiSelected = new Set();
  var locked = false;
  var flipTimer = null;
  var currentView = 'home';
  var roundKind = 'filter';     // 当前轮次类型：'filter' 普通练习 | 'wrong' 错题重练
  var lastRoundKind = 'filter'; // 完成页“再练一轮”沿用上一轮类型
  var undo = null;              // 最近一次可撤销的错题本变更：{ id, prev, text }

  function recomputeFiltered() {
    filteredPool = basePool.filter(function (q) { return matchesFilter(q, filters); });
  }
  recomputeFiltered();

  /* ---------------- 工具 ---------------- */
  function currentSig() {
    return JSON.stringify({
      themes: filters.themes.slice().sort(),
      sources: filters.sources.slice().sort(),
      tags: filters.tags.slice().sort(),
      tagMode: filters.tagMode,
      type: filters.type,
      difficulties: filters.difficulties.slice().sort(),
      includeSelf: filters.includeSelf,
      mode: mode
    });
  }

  function validResumeRound() {
    var r = state.round;
    if (!r || r.sig !== currentSig()) return null;
    if (!r.order || !r.order.length || r.order.length !== filteredPool.length) return null;
    if (typeof r.index !== 'number' || r.index < 1 || r.index >= r.order.length) return null;
    var inPool = {};
    filteredPool.forEach(function (q) { inPool[q.id] = true; });
    var seen = {};
    for (var i = 0; i < r.order.length; i++) {
      var id = r.order[i];
      if (!inPool[id] || seen[id]) return null;
      seen[id] = true;
    }
    return r;
  }

  function shuffle(arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = arr[i];
      arr[i] = arr[j];
      arr[j] = t;
    }
    return arr;
  }

  function sameSet(a, b) {
    if (a.length !== b.length) return false;
    var A = a.slice().sort();
    var B = b.slice().sort();
    for (var i = 0; i < A.length; i++) {
      if (A[i] !== B[i]) return false;
    }
    return true;
  }

  function sourceLabel(q) {
    var s = q.source || {};
    switch (q.sourceType) {
      case '考研真题':
        return (s.year ? s.year + ' ' : '') + '考研真题';
      case '期末真题':
        return '期末真题' + (s.academicYear ? ' ' + s.academicYear : '');
      case '补充题库':
        return '补充题库';
      case '肖1000':
        return '肖1000';
      case '肖八模拟':
        return '肖八' + (s.set ? ' · 第' + s.set + '套' : '');
      case '肖四模拟':
        return '肖四' + (s.set ? ' · 第' + s.set + '套' : '');
      case '自编':
        return '自编';
      default:
        return q.sourceType || '';
    }
  }

  function sourceFull(q) {
    var s = q.source || {};
    var parts = [];
    if (s.name) parts.push(s.name);
    if (s.detail) parts.push(s.detail);
    if (s.printedPage) parts.push('试题分册第 ' + s.printedPage + ' 页');
    if (!parts.length) parts.push(sourceLabel(q));
    var text = parts.join(' · ');
    // 去重标注（复核方案 A）：同题的另一条记录不进入默认池，但来源在本题答案面完整保留
    var also = (q.alsoIn || []).filter(function (x) { return x && (x.sourceName || x.sourceType || x.id); });
    if (also.length) {
      text += '；同题亦见：' + also.map(function (x) {
        var one = (x.sourceName || x.sourceType || x.id || '') +
          (x.questionNo ? ' 第 ' + x.questionNo + ' 题' : '');
        if (x.optionTextDiffers) one += '（干扰项设置不同，正确答案按选项文本对应）';
        else if (x.optionOrderDiffers) one += '（选项顺序不同，正确答案按选项文本对应）';
        return one;
      }).join('、');
    }
    return text;
  }

  function setStatus(text) {
    if (el.srStatus) el.srStatus.textContent = text;
  }

  function showHomeAlert(text) {
    if (!el.homeAlert) return;
    el.homeAlert.textContent = text || '';
    el.homeAlert.hidden = !text;
  }

  /* ============================================================
     块4：字号适配 + 设置与体验
     ============================================================ */
  var fitState = { front: 1, back: 1, measured: false };
  var fitTimer = null;
  var settingsOpener = null;
  var confirmAction = null;
  var confirmOpener = null;
  var fontStatus = [];

  /* ---------------- 自动适配（1.00—1.35 倍） ---------------- */
  function setFaceFit(faceEl, value) {
    if (!faceEl) return;
    faceEl.style.setProperty('--fit', String(value));
  }

  function currentBackHasContent() {
    return !!(el.backBody && el.backBody.innerHTML.trim());
  }

  /* 在 1.00—1.35 之间按 0.01 步进二分查找可容纳整题的最大缩放 */
  function measureFaceFit(faceEl, bodyEl) {
    if (!faceEl || !bodyEl) return 1;
    /* 快捷路径：最小或最大缩放即可判定（短题 1 次布局、长题 2 次布局） */
    setFaceFit(faceEl, 1.35);
    if (bodyEl.scrollHeight <= bodyEl.clientHeight + 1) return 1.35;
    setFaceFit(faceEl, 1);
    if (bodyEl.scrollHeight > bodyEl.clientHeight + 1) return 1;

    var lo = 100, hi = 134, best = 100;
    while (lo <= hi) {
      var mid = (lo + hi) >> 1;
      setFaceFit(faceEl, mid / 100);
      if (bodyEl.scrollHeight <= bodyEl.clientHeight + 1) {
        best = mid;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    var out = best / 100;
    setFaceFit(faceEl, out);
    return out;
  }

  function zoomFactor() {
    if (zoom === '100') return 1;
    if (zoom === '125') return 1.25;
    if (zoom === '150') return 1.5;
    return 1;
  }

  function fitFaces(target) {
    if (!el.front || !el.back || !el.frontBody || !el.backBody) return;
    if (el.views.practice.hidden) return;
    if (zoom !== 'auto') {
      var f = zoomFactor();
      setFaceFit(el.front, f);
      setFaceFit(el.back, f);
      fitState.front = f;
      fitState.back = f;
      fitState.measured = true;
      updateZoomStatus();
      return;
    }
    if (target !== 'back') fitState.front = measureFaceFit(el.front, el.frontBody);
    if (target !== 'front') {
      if (currentBackHasContent()) {
        fitState.back = measureFaceFit(el.back, el.backBody);
      } else {
        fitState.back = 1;
        setFaceFit(el.back, 1);
      }
    }
    fitState.measured = true;
    updateZoomStatus();
  }

  function scheduleFit() {
    if (fitTimer) window.clearTimeout(fitTimer);
    fitTimer = window.setTimeout(function () {
      fitTimer = null;
      if (currentView === 'practice') fitFaces('both');
    }, 120);
  }

  /* ---------------- 缩放设置 ---------------- */
  function updateZoomStatus() {
    if (!el.setZoomStatus) return;
    if (zoom === 'auto') {
      if (fitState.measured && currentView === 'practice') {
        el.setZoomStatus.textContent = '当前缩放：自动适配（题目 ' + fitState.front.toFixed(2) +
          '× · 答案面 ' + fitState.back.toFixed(2) + '×）';
      } else {
        el.setZoomStatus.textContent = '当前缩放：自动适配（进入练习后按题目与答案内容自动计算，范围 1.00—1.35 倍）';
      }
    } else {
      el.setZoomStatus.textContent = '当前缩放：手动 ' + zoom + '%（按 ' + zoomFactor().toFixed(2) +
        '× 显示，超出卡片时可在卡片内上下滚动）';
    }
  }

  function renderZoomUI() {
    if (!el.setZoom) return;
    setChipGroup(el.setZoom, function (v) { return zoom === v; });
    updateZoomStatus();
  }

  function setZoomMode(value) {
    if (['auto', '100', '125', '150'].indexOf(value) === -1) return;
    zoom = value;
    state.settings.zoom = zoom;
    saveState();
    renderZoomUI();
    if (currentView === 'practice') {
      fitFaces('both');
    } else {
      var f = zoom === 'auto' ? 1 : zoomFactor();
      fitState = { front: f, back: f, measured: false };
      setFaceFit(el.front, f);
      setFaceFit(el.back, f);
      updateZoomStatus();
    }
  }

  /* ---------------- 全屏 ---------------- */
  function isFullscreen() {
    return !!(document.fullscreenElement || document.webkitFullscreenElement);
  }

  function setFullscreenStatus(text, isError) {
    if (!el.fullscreenStatus) return;
    el.fullscreenStatus.textContent = text || '';
    el.fullscreenStatus.className = 'set-status' + (text ? (isError ? ' is-error' : ' is-ok') : '');
    el.fullscreenStatus.hidden = !text;
  }

  function updateFullscreenUI() {
    if (!el.btnFullscreen) return;
    var on = isFullscreen();
    el.btnFullscreen.textContent = on ? '退出全屏' : '进入全屏';
    el.btnFullscreen.setAttribute('aria-pressed', on ? 'true' : 'false');
  }

  function toggleFullscreen() {
    if (isFullscreen()) {
      var exit = document.exitFullscreen || document.webkitExitFullscreen;
      if (exit) {
        try {
          var p = exit.call(document);
          if (p && typeof p.catch === 'function') p.catch(function () {});
        } catch (err) {}
      }
      return;
    }
    var root = document.documentElement;
    var req = root.requestFullscreen || root.webkitRequestFullscreen;
    if (!req) {
      setFullscreenStatus('当前浏览器不支持网页进入全屏，请按 F11 使用浏览器全屏。', true);
      setStatus('当前浏览器不支持网页进入全屏。');
      return;
    }
    try {
      var pr = req.call(root);
      if (pr && typeof pr.then === 'function') {
        pr.then(function () {
          setFullscreenStatus('已进入全屏；按 F 或 Esc 退出。', false);
        }).catch(function () {
          setFullscreenStatus('浏览器未允许进入全屏，请再点一次或按 F11。', true);
        });
      }
    } catch (err) {
      setFullscreenStatus('浏览器未允许进入全屏，请按 F11。', true);
    }
  }

  /* ---------------- 字体预检 ---------------- */
  var FONT_CHECKS = [
    { label: '华文中宋', role: '标题与题干', names: ['STZhongsong', '华文中宋'] },
    { label: '楷体', role: '选项、解析与说明', names: ['KaiTi', '楷体'] },
    { label: 'Times New Roman', role: '英文与数字', names: ['Times New Roman'] }
  ];

  function isFontAvailable(names) {
    try {
      var canvas = isFontAvailable.canvas || (isFontAvailable.canvas = document.createElement('canvas'));
      var ctx = canvas.getContext && canvas.getContext('2d');
      if (!ctx) return false;
      var text = '永国AWMQwm1230';
      var fallbacks = ['monospace', 'serif', 'sans-serif'];
      var base = fallbacks.map(function (f) {
        ctx.font = '72px ' + f;
        return ctx.measureText(text).width;
      });
      for (var n = 0; n < names.length; n++) {
        for (var i = 0; i < fallbacks.length; i++) {
          ctx.font = '72px "' + names[n] + '", ' + fallbacks[i];
          var w = ctx.measureText(text).width;
          if (Math.abs(w - base[i]) > 0.5) return true;
        }
      }
      return false;
    } catch (err) {
      return false;
    }
  }

  function renderFontList() {
    if (!el.fontList) return;
    el.fontList.innerHTML = fontStatus.map(function (f) {
      return '<li class="font-item ' + (f.ok ? 'is-ok' : 'is-missing') + '">' +
        '<span class="font-mark" aria-hidden="true">' + (f.ok ? '✓' : '✗') + '</span>' +
        '<strong>' + esc(f.label) + '</strong>' +
        '<span class="font-role">' + esc(f.role) + '</span>' +
        '<span class="font-state">' + (f.ok ? '已检测到' : '未检测到 · 用内置字体') + '</span>' +
        '</li>';
    }).join('');
    var missing = fontStatus.filter(function (f) { return !f.ok; }).map(function (f) { return f.label; });
    if (el.fontWarning) {
      if (missing.length) {
        el.fontWarning.hidden = false;
        el.fontWarning.textContent = '未检测到：' + missing.join('、') +
          '。已自动改用站点内置的开源近似字体（思源宋体 / 霞鹜文楷 / Tinos），字体角色保持一致，不影响答题；如需与本机字体完全一致，可安装对应字体后刷新。';
      } else {
        el.fontWarning.hidden = true;
        el.fontWarning.textContent = '';
      }
    }
  }

  function detectFonts() {
    fontStatus = FONT_CHECKS.map(function (f) {
      return { label: f.label, role: f.role, ok: isFontAvailable(f.names) };
    });
    renderFontList();
    return fontStatus;
  }

  /* ---------------- 弹窗基础 ---------------- */
  function restoreFocus(target, fallback) {
    var node = target && document.contains(target) ? target : fallback;
    if (node && typeof node.focus === 'function') {
      try { node.focus({ preventScroll: true }); } catch (err) { try { node.focus(); } catch (err2) {} }
    }
  }

  function openSettings(opener) {
    if (!el.settingsDialog) return;
    settingsOpener = opener || document.activeElement;
    setBackupStatus('', false);
    setFullscreenStatus('', false);
    renderZoomUI();
    renderFontList();
    updateFullscreenUI();
    if (!el.settingsDialog.open) {
      if (typeof el.settingsDialog.showModal === 'function') el.settingsDialog.showModal();
      else el.settingsDialog.setAttribute('open', '');
    }
  }

  function closeSettings() {
    if (!el.settingsDialog || !el.settingsDialog.open) return;
    if (typeof el.settingsDialog.close === 'function') el.settingsDialog.close('close');
    else el.settingsDialog.removeAttribute('open');
  }

  function openConfirm(opts) {
    opts = opts || {};
    if (!el.confirmDialog) {
      if (opts.onOk) opts.onOk();
      return;
    }
    confirmAction = opts.onOk || null;
    confirmOpener = document.activeElement;
    el.confirmTitle.textContent = opts.title || '请确认';
    el.confirmText.textContent = opts.text || '';
    el.btnConfirmOk.textContent = opts.okText || '确认';
    el.btnConfirmOk.className = 'btn ' + (opts.danger ? 'btn-danger' : 'btn-primary');
    el.btnConfirmCancel.textContent = opts.cancelText || '取消';
    if (!el.confirmDialog.open) {
      if (typeof el.confirmDialog.showModal === 'function') el.confirmDialog.showModal();
      else el.confirmDialog.setAttribute('open', '');
    }
    try { el.btnConfirmCancel.focus(); } catch (err) {}
  }

  /* ---------------- 备份导出 / 导入 / 清空 ---------------- */
  function setBackupStatus(text, isError) {
    if (!el.setBackupStatus) return;
    el.setBackupStatus.textContent = text || '';
    el.setBackupStatus.className = 'set-status' + (text ? (isError ? ' is-error' : ' is-ok') : '');
  }

  function backupStamp() {
    var d = new Date();
    return d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + '_' +
      pad2(d.getHours()) + pad2(d.getMinutes()) + pad2(d.getSeconds());
  }

  function exportBackup() {
    saveState();
    try {
      var payload = {
        app: 'maoge',
        kind: 'backup',
        schema: 1,
        exportedAt: new Date().toISOString(),
        bank: { total: totalCount, pool: basePool.length },
        state: state
      };
      var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = '毛概刷题备份_' + backupStamp() + '.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(function () {
        try { URL.revokeObjectURL(url); } catch (err) {}
      }, 1500);
      var ans = Object.keys(state.answered).length;
      var wr = Object.keys(state.wrong).length;
      setBackupStatus('已导出备份文件：已答 ' + ans + ' 题、错题本 ' + wr + ' 条。', false);
      setStatus('已导出备份文件。');
    } catch (err) {
      setBackupStatus('导出失败：' + ((err && err.message) || '浏览器不支持文件导出') + '。', true);
    }
  }

  function validateBackup(data) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('文件内容不是有效的备份对象');
    if (data.app != null && data.app !== 'maoge') throw new Error('这不是毛概刷题网站的备份文件');
    if (data.kind != null && data.kind !== 'backup') throw new Error('备份文件类型不匹配');
    var raw = (data.state && typeof data.state === 'object' && !Array.isArray(data.state)) ? data.state :
      ((data.answered || data.wrong || data.filters) ? data : null);
    if (!raw) throw new Error('备份中未找到练习记录');
    if ((raw.answered != null && typeof raw.answered !== 'object') ||
        (raw.wrong != null && typeof raw.wrong !== 'object')) {
      throw new Error('备份中的记录结构不完整');
    }
    var normalized = normalizeState(raw);
    return {
      state: normalized,
      exportedAt: typeof data.exportedAt === 'string' ? data.exportedAt : null,
      answered: Object.keys(normalized.answered).length,
      wrong: Object.keys(normalized.wrong).length
    };
  }

  function readImportFile(file) {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setBackupStatus('导入失败：文件超过 5MB，不像是本网站的备份文件。', true);
      return;
    }
    var reader = new FileReader();
    reader.onerror = function () {
      setBackupStatus('导入失败：读取文件时出错，请重试。', true);
    };
    reader.onload = function () {
      try {
        var data = JSON.parse(String(reader.result || ''));
        var parsed = validateBackup(data);
        var when = parsed.exportedAt ? fmtTime(parsed.exportedAt) : '未知';
        openConfirm({
          title: '导入备份',
          text: '备份导出时间：' + when + '；包含已答 ' + parsed.answered + ' 题、错题本 ' + parsed.wrong +
            ' 条。导入会覆盖当前全部练习记录、错题本、筛选与设置，且无法撤销；当前记录如需保留请先“导出备份”。',
          okText: '覆盖并导入',
          danger: false,
          onOk: function () { applyImport(parsed); }
        });
      } catch (err) {
        setBackupStatus('导入失败：' + ((err && err.message) || '文件格式无效') + '。', true);
      }
    };
    reader.readAsText(file);
  }

  function applyImport(parsed) {
    state = normalizeState(parsed.state);
    filters = state.filters;
    mode = state.settings.mode;
    wrongMode = state.settings.wrongMode;
    zoom = state.settings.zoom;
    undo = null;
    session.clear();
    if (flipTimer) {
      window.clearTimeout(flipTimer);
      flipTimer = null;
    }
    if (fitTimer) {
      window.clearTimeout(fitTimer);
      fitTimer = null;
    }
    fitState = { front: 1, back: 1, measured: false };
    setFaceFit(el.front, 1);
    setFaceFit(el.back, 1);
    recomputeFiltered();
    saveState();
    lastRoundKind = 'filter';
    if (currentView !== 'home') showView('home');
    renderHome();
    renderZoomUI();
    updateFullscreenUI();
    var when = parsed.exportedAt ? fmtTime(parsed.exportedAt) : '未知';
    setBackupStatus('已导入备份（导出时间 ' + when + '）：已答 ' + Object.keys(state.answered).length +
      ' 题、错题本 ' + Object.keys(state.wrong).length + ' 条，已覆盖本机记录。', false);
    setStatus('已导入备份并覆盖本机记录。');
  }

  function requestClear() {
    var ans = Object.keys(state.answered).length;
    var wr = Object.keys(state.wrong).length;
    openConfirm({
      title: '清空全部记录',
      text: '将删除本机保存的 ' + ans + ' 条作答记录、' + wr +
        ' 条错题本记录，以及筛选、模式、缩放等设置，并回到初始状态。此操作无法撤销，建议先导出备份。',
      okText: '确认清空',
      danger: true,
      onOk: function () {
        state = emptyState();
        filters = state.filters;
        mode = state.settings.mode;
        wrongMode = state.settings.wrongMode;
        zoom = state.settings.zoom;
        undo = null;
        session.clear();
        if (flipTimer) {
          window.clearTimeout(flipTimer);
          flipTimer = null;
        }
        if (fitTimer) {
          window.clearTimeout(fitTimer);
          fitTimer = null;
        }
        fitState = { front: 1, back: 1, measured: false };
        setFaceFit(el.front, 1);
        setFaceFit(el.back, 1);
        recomputeFiltered();
        saveState();
        lastRoundKind = 'filter';
        if (currentView !== 'home') showView('home');
        renderHome();
        renderZoomUI();
        setBackupStatus('已清空全部本地记录（作答、错题本、筛选与设置已恢复初始）。', false);
        setStatus('已清空全部本地记录。');
      }
    });
  }

  /* ---------------- 键盘快捷键 ---------------- */
  function isTypingTarget(target) {
    if (!target) return false;
    var tag = (target.tagName || '').toLowerCase();
    return tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable === true;
  }

  function anyDialogOpen() {
    return !!((el.settingsDialog && el.settingsDialog.open) ||
      (el.confirmDialog && el.confirmDialog.open));
  }

  function onGlobalKeydown(ev) {
    if (ev.defaultPrevented || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (isTypingTarget(ev.target)) return;
    var key = ev.key;
    if (key === 'f' || key === 'F') {
      ev.preventDefault();
      toggleFullscreen();
      return;
    }
    if (anyDialogOpen()) return;
    if (currentView !== 'practice') return;

    var upper = key.length === 1 ? key.toUpperCase() : key;
    var idx = ['1', '2', '3', '4'].indexOf(upper);
    if (idx === -1) idx = ['A', 'B', 'C', 'D'].indexOf(upper);
    if (idx !== -1) {
      var q = activePool[currentIndex];
      var onFront = el.back.getAttribute('aria-hidden') === 'true';
      if (q && !locked && onFront) {
        var opt = q.options[idx];
        if (opt) {
          var btn = el.frontOptions.querySelector('.opt[data-key="' + opt.key + '"]');
          if (btn && !btn.disabled) {
            ev.preventDefault();
            if (q.type === '多选') toggleMulti(opt.key, btn);
            else chooseSingle(opt.key, btn);
          }
        }
      }
      return;
    }

    if (key === 'ArrowLeft') {
      ev.preventDefault();
      goPrev();
      return;
    }
    if (key === 'ArrowRight') {
      ev.preventDefault();
      goNext();
      return;
    }
    if (key === 'Enter') {
      var active = ev.target && ev.target.closest ? ev.target.closest('button, a, summary, input, textarea, select') : null;
      if (active) return;
      if (el.card.classList.contains('is-back')) {
        ev.preventDefault();
        goNext();
        return;
      }
      var cq = activePool[currentIndex];
      if (cq && cq.type === '多选' && !locked && multiSelected.size > 0) {
        ev.preventDefault();
        confirmMulti();
      }
    }
  }

  /* ---------------- 视图切换 ---------------- */
  function showView(name) {
    currentView = name;
    Object.keys(el.views).forEach(function (key) {
      el.views[key].hidden = key !== name;
    });
    document.body.dataset.view = name;
    window.scrollTo(0, 0);
  }

  /* ---------------- 筛选面板 ---------------- */
  function chipHtml(value, label, count, title) {
    return '<button type="button" class="chip-toggle" data-value="' + esc(value) + '" aria-pressed="false"' +
      (title ? ' title="' + esc(title) + '"' : '') + '>' +
      '<span>' + esc(label) + '</span>' +
      (typeof count === 'number' ? '<span class="chip-count">（' + count + '）</span>' : '') +
      '</button>';
  }

  function buildFilterUI() {
    if (!el.filterThemes) return;

    el.filterThemes.innerHTML = themeOptions.map(function (t) {
      return chipHtml(t, t, counts.themes[t] || 0);
    }).join('');

    el.filterTags.innerHTML = TAG_LABELS.map(function (t) {
      return chipHtml(t, t, counts.tags[t] || 0, TAG_GUIDE[t] || '');
    }).join('');

    el.filterSources.innerHTML = SOURCE_OPTIONS.map(function (o) {
      return chipHtml(o.value, o.label, counts.sources[o.value] || 0);
    }).join('');

    el.filterTypes.innerHTML = TYPE_OPTIONS.map(function (t) {
      var n = t === '全部' ? basePool.length : (counts.types[t] || 0);
      return chipHtml(t, t, n);
    }).join('');

    el.filterDiffs.innerHTML = DIFF_OPTIONS.map(function (d) {
      return chipHtml(d, d, counts.diffs[d] || 0);
    }).join('');

    el.filterModes.innerHTML =
      chipHtml('order', '顺序练习') +
      chipHtml('random', '随机练习');

    if (el.filterTagMode) {
      el.filterTagMode.innerHTML =
        chipHtml('all', '同时满足全部') +
        chipHtml('any', '满足任一');
    }

    if (el.filterSelfNote) {
      el.filterSelfNote.textContent = '（关闭后排除 ' + selfCount + ' 道自编题）';
    }
  }

  function setChipGroup(container, isActive) {
    if (!container) return;
    $$('.chip-toggle', container).forEach(function (btn) {
      var on = !!isActive(btn.getAttribute('data-value'));
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function updateFilterSummary() {
    var n = filteredPool.length;
    var resume = validResumeRound();
    var countText;

    if (n === 0) {
      countText = '无匹配题目';
    } else {
      countText = (isFilterActive() ? '命中 ' : '全部 ') + n + ' 题';
    }

    var text = countText + ' · ' + (mode === 'random' ? '随机练习' : '顺序练习');
    if (resume) text += ' · 续练第 ' + (resume.index + 1) + ' 题';

    if (el.filterSummary) {
      el.filterSummary.textContent = text;
      el.filterSummary.classList.toggle('is-zero', n === 0);
    }
    if (el.filterCount) {
      el.filterCount.textContent = n === 0
        ? '当前条件命中 0 题（可练题池 ' + basePool.length + ' 题）'
        : '当前条件命中 ' + n + ' 题（可练题池 ' + basePool.length + ' 题）';
    }
    if (el.filterEmpty) el.filterEmpty.hidden = n !== 0;
    if (el.btnFilterReset) {
      el.btnFilterReset.disabled = !isFilterActive() && filters.tagMode === 'all';
    }
  }

  function syncFilterUI() {
    if (!el.filterThemes) return;

    setChipGroup(el.filterThemes, function (v) { return filters.themes.indexOf(v) !== -1; });
    setChipGroup(el.filterTags, function (v) { return filters.tags.indexOf(v) !== -1; });
    setChipGroup(el.filterSources, function (v) { return filters.sources.indexOf(v) !== -1; });
    setChipGroup(el.filterTypes, function (v) { return filters.type === v; });
    setChipGroup(el.filterDiffs, function (v) { return filters.difficulties.indexOf(v) !== -1; });
    setChipGroup(el.filterModes, function (v) { return mode === v; });
    setChipGroup(el.filterTagMode, function (v) { return filters.tagMode === v; });

    if (el.filterIncludeSelf) el.filterIncludeSelf.checked = filters.includeSelf !== false;

    updateFilterSummary();
  }

  function onFiltersChanged() {
    saveState();
    renderHome();
  }

  function toggleIn(arr, value) {
    var idx = arr.indexOf(value);
    if (idx === -1) arr.push(value);
    else arr.splice(idx, 1);
  }

  /* ---------------- 错题本（块3） ---------------- */
  function cloneWrong(w) {
    return w ? {
      status: w.status, count: w.count, streak: w.streak, addedBy: w.addedBy,
      createdAt: w.createdAt, lastAt: w.lastAt, lastWrongAt: w.lastWrongAt,
      masteredAt: w.masteredAt, lastAnswerAt: w.lastAnswerAt
    } : null;
  }

  function wrongStats() {
    var pending = 0, mastered = 0, attempts = 0;
    Object.keys(state.wrong).forEach(function (id) {
      var w = state.wrong[id];
      if (w.status === 'mastered') mastered += 1;
      else pending += 1;
      attempts += w.count || 0;
    });
    return { pending: pending, mastered: mastered, total: pending + mastered, attempts: attempts };
  }

  function isPending(id) {
    return !!(state.wrong[id] && state.wrong[id].status === 'pending');
  }

  function pendingPool() {
    return basePool.filter(function (q) { return isPending(q.id); });
  }

  function setUndo(id, prevEntry, text) {
    undo = { id: id, prev: cloneWrong(prevEntry), text: text };
  }

  function undoBarHtml(id) {
    if (!undo || undo.id !== id) return '';
    return '<div class="undo-bar" role="status">' +
      '<span class="undo-text">' + esc(undo.text) + '</span>' +
      '<button type="button" class="btn btn-ghost js-undo">撤销</button>' +
      '</div>';
  }

  function applyUndo() {
    if (!undo) return;
    var id = undo.id;
    if (undo.prev) state.wrong[id] = cloneWrong(undo.prev);
    else delete state.wrong[id];
    undo = null;
    saveState();
    if (currentView === 'wrongbook') {
      renderWrongbook();
    } else if (currentView === 'practice') {
      var q = activePool[currentIndex];
      var item = q ? session.get(q.id) : null;
      if (q && item) {
        var top = el.backBody.scrollTop;
        renderBack(q, item);
        fitFaces('back');
        el.backBody.scrollTop = top;
        el.backBody.focus({ preventScroll: true });
      }
    } else if (currentView === 'home') {
      renderHome();
    }
    setStatus('已撤销。');
  }

  function wrongStateHtml(q) {
    var w = state.wrong[q.id];
    var cls = 'wrong-state';
    var text;
    if (!w) {
      text = '错题本：未收录';
    } else if (w.status === 'mastered') {
      cls += ' in-book is-mastered';
      text = '错题本：已掌握（连续答对 2 次，自动归档）';
    } else {
      cls += ' in-book';
      text = '错题本：待巩固 · ' + (w.count > 0 ? '累计答错 ' + w.count + ' 次' : '手动加入') +
        ' · 连对 ' + Math.min(w.streak || 0, 2) + '/2';
    }
    return '<p class="' + cls + '">' + esc(text) + '</p>';
  }

  function pad2(n) {
    return n < 10 ? '0' + n : '' + n;
  }

  function fmtTime(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) +
      ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  function currentWrongSig() {
    return 'wrong:' + wrongMode;
  }

  function validWrongRound() {
    var r = state.wrongRound;
    if (!r || r.sig !== currentWrongSig()) return null;
    if (!r.order || !r.order.length) return null;
    if (typeof r.index !== 'number' || r.index < 1 || r.index >= r.order.length) return null;
    var seen = {};
    var anyPending = false;
    for (var i = 0; i < r.order.length; i++) {
      var id = r.order[i];
      if (!baseById[id] || seen[id]) return null;
      seen[id] = true;
      if (isPending(id)) anyPending = true;
    }
    return anyPending ? r : null;
  }

  function pruneWrongRound() {
    var r = state.wrongRound;
    if (!r || !Array.isArray(r.order)) return;
    var idx = typeof r.index === 'number' ? r.index : 0;
    var currentId = r.order[idx];
    var kept = r.order.filter(function (id) { return !!state.wrong[id] && !!baseById[id]; });
    if (!kept.length) {
      state.wrongRound = null;
      return;
    }
    var newIdx = kept.indexOf(currentId);
    if (newIdx === -1) newIdx = Math.min(idx, kept.length - 1);
    r.order = kept;
    r.index = Math.max(0, Math.min(newIdx, kept.length - 1));
  }

  function startWrongRound(resume) {
    if (flipTimer) {
      window.clearTimeout(flipTimer);
      flipTimer = null;
    }
    var saved = resume ? validWrongRound() : null;
    var r;
    if (saved) {
      r = saved;
    } else {
      var ids = pendingPool().map(function (q) { return q.id; });
      if (!ids.length) {
        renderWrongbook();
        return;
      }
      if (wrongMode === 'random') shuffle(ids);
      r = { sig: currentWrongSig(), order: ids, index: 0, startedAt: Date.now() };
    }
    var pool = r.order.map(function (id) { return baseById[id]; }).filter(Boolean);
    if (!pool.length) {
      state.wrongRound = null;
      saveState();
      renderWrongbook();
      return;
    }
    state.wrongRound = r;
    activePool = pool;
    currentIndex = saved ? saved.index : 0;
    roundKind = 'wrong';
    session.clear();
    saveState();
    showView('practice');
    renderQuestion();
  }

  function wbItemHtml(q, w) {
    var pending = w.status !== 'mastered';
    var meta = [];
    if (w.count > 0) meta.push('累计答错 ' + w.count + ' 次');
    else meta.push('手动加入');
    if (pending) {
      meta.push('连对 ' + Math.min(w.streak || 0, 2) + '/2');
      if (w.lastWrongAt) meta.push('最近答错 ' + fmtTime(w.lastWrongAt));
    } else {
      meta.push('连续答对 2 次');
      if (w.masteredAt) meta.push('归档 ' + fmtTime(w.masteredAt));
    }
    var actions = pending
      ? '<button type="button" class="btn btn-ghost wb-btn" data-act="remove" data-id="' + esc(q.id) + '">移出错题本</button>'
      : '<button type="button" class="btn btn-outline wb-btn" data-act="restore" data-id="' + esc(q.id) + '">恢复待巩固</button>' +
        '<button type="button" class="btn btn-ghost wb-btn" data-act="remove" data-id="' + esc(q.id) + '">移出错题本</button>';
    return '<li class="wb-item' + (pending ? '' : ' is-mastered') + '" data-id="' + esc(q.id) + '">' +
      '<div class="wb-item-head">' +
        '<div class="wb-chips">' +
          '<span class="chip wb-chip wb-chip-chapter">' + esc(q.chapter) + '</span>' +
          '<span class="chip wb-chip wb-chip-source">' + esc(sourceLabel(q)) + '</span>' +
          '<span class="chip wb-chip wb-chip-type">' + esc(q.type) + '</span>' +
        '</div>' +
        '<span class="wb-badge ' + (pending ? 'is-pending' : 'is-mastered') + '">' + (pending ? '待巩固' : '已掌握') + '</span>' +
      '</div>' +
      '<p class="wb-stem">' + esc(q.stem) + '</p>' +
      '<p class="wb-meta">' + esc(meta.join(' · ')) + '</p>' +
      '<details class="wb-more">' +
        '<summary class="wb-more-summary"><span class="wb-more-icon" aria-hidden="true">▸</span>查看答案与解析</summary>' +
        '<div class="wb-more-body">' +
          '<p><strong>正确答案：</strong><span class="wb-ans">' + esc(q.answer.slice().sort().join('、')) + '</span></p>' +
          '<p><strong>本题解析：</strong>' + esc(q.explanation || '（暂无解析）') + '</p>' +
          '<p><strong>教材依据：</strong>' + esc(q.textbookLink || '（暂无教材关联）') + '</p>' +
        '</div>' +
      '</details>' +
      '<div class="wb-item-actions">' + actions + '</div>' +
    '</li>';
  }

  function renderWrongbook() {
    if (!el.wbPendingList) return;
    var ws = wrongStats();
    el.wbStatPending.textContent = String(ws.pending);
    el.wbStatMastered.textContent = String(ws.mastered);
    el.wbStatTotal.textContent = String(ws.total);
    el.wbStatAttempts.textContent = String(ws.attempts);

    setChipGroup(el.wbMode, function (v) { return wrongMode === v; });

    var wr = validWrongRound();
    if (wr) {
      el.btnWbRetry.textContent = '继续重练（第 ' + (wr.index + 1) + ' / ' + wr.order.length + ' 题）';
      el.btnWbRetry.disabled = false;
    } else {
      el.btnWbRetry.textContent = ws.pending ? '重练待巩固（' + ws.pending + ' 题）' : '重练待巩固';
      el.btnWbRetry.disabled = ws.pending === 0;
    }
    el.btnWbRestart.hidden = !wr;

    if (el.wbUndo) {
      if (undo) {
        el.wbUndo.innerHTML = '<span class="undo-text">' + esc(undo.text) + '</span>' +
          '<button type="button" class="btn btn-ghost js-undo">撤销</button>';
        el.wbUndo.hidden = false;
      } else {
        el.wbUndo.innerHTML = '';
        el.wbUndo.hidden = true;
      }
    }

    var empty = ws.total === 0;
    el.wbEmpty.hidden = !empty;
    el.wbPendingSec.hidden = empty;
    el.wbMasteredSec.hidden = empty;
    if (empty) {
      el.wbPendingList.innerHTML = '';
      el.wbMasteredList.innerHTML = '';
      el.wbPendingEmpty.hidden = true;
      el.wbMasteredEmpty.hidden = true;
      return;
    }

    var pendingQs = pendingPool().slice().sort(function (a, b) {
      var wa = state.wrong[a.id], wb = state.wrong[b.id];
      var ta = Date.parse(wa.lastWrongAt || wa.createdAt || '') || 0;
      var tb = Date.parse(wb.lastWrongAt || wb.createdAt || '') || 0;
      if (tb !== ta) return tb - ta;
      return (baseOrder[a.id] || 0) - (baseOrder[b.id] || 0);
    });
    var masteredQs = basePool.filter(function (q) {
      return state.wrong[q.id] && state.wrong[q.id].status === 'mastered';
    }).sort(function (a, b) {
      var ta = Date.parse(state.wrong[a.id].masteredAt || '') || 0;
      var tb = Date.parse(state.wrong[b.id].masteredAt || '') || 0;
      if (tb !== ta) return tb - ta;
      return (baseOrder[a.id] || 0) - (baseOrder[b.id] || 0);
    });

    el.wbPendingCount.textContent = String(ws.pending);
    el.wbMasteredCount.textContent = String(ws.mastered);

    el.wbPendingList.innerHTML = pendingQs.map(function (q) { return wbItemHtml(q, state.wrong[q.id]); }).join('');
    el.wbPendingEmpty.hidden = pendingQs.length > 0;
    el.wbMasteredList.innerHTML = masteredQs.map(function (q) { return wbItemHtml(q, state.wrong[q.id]); }).join('');
    el.wbMasteredEmpty.hidden = masteredQs.length > 0;
  }

  function onWbListClick(ev) {
    var btn = ev.target && ev.target.closest ? ev.target.closest('button[data-act]') : null;
    if (!btn) return;
    var id = btn.getAttribute('data-id');
    var act = btn.getAttribute('data-act');
    var w = state.wrong[id];
    if (!w || !baseById[id]) {
      renderWrongbook();
      return;
    }
    var now = new Date().toISOString();
    if (act === 'remove') {
      setUndo(id, w, '已把该题移出错题本');
      delete state.wrong[id];
      pruneWrongRound();
      setStatus('已把该题移出错题本。');
    } else if (act === 'restore') {
      setUndo(id, w, '已把该题恢复为“待巩固”');
      w.status = 'pending';
      w.streak = 0;
      w.masteredAt = null;
      w.lastAnswerAt = now;
      setStatus('已把该题恢复为待巩固。');
    } else {
      return;
    }
    saveState();
    renderWrongbook();
  }

  /* ---------------- 首页 ---------------- */
  function renderHome() {
    recomputeFiltered();

    var ws = wrongStats();
    el.statTotal.textContent = String(totalCount);
    el.statPool.textContent = String(basePool.length);
    el.statAnswered.textContent = String(Object.keys(state.answered).length);
    el.statWrong.textContent = String(ws.pending);
    el.statWrong.title = '待巩固 ' + ws.pending + ' 题 · 已掌握 ' + ws.mastered + ' 题';

    var resume = validResumeRound();
    var empty = filteredPool.length === 0;

    el.btnStart.textContent = resume ? '继续练习' : '开始练习';
    el.btnStart.disabled = empty;
    el.btnRestart.hidden = !resume;
    el.btnRestart.disabled = empty;

    if (el.btnWrongbook) {
      var wr = validWrongRound();
      if (wr) el.btnWrongbook.textContent = '错题本 · 继续重练（第 ' + (wr.index + 1) + ' / ' + wr.order.length + ' 题）';
      else if (ws.pending) el.btnWrongbook.textContent = '错题本 · 待巩固 ' + ws.pending + ' 题';
      else if (ws.mastered) el.btnWrongbook.textContent = '错题本 · 已掌握 ' + ws.mastered + ' 题';
      else el.btnWrongbook.textContent = '错题本（暂无错题）';
    }

    syncFilterUI();
  }

  /* ---------------- 卡片渲染 ---------------- */
  function chipsHtml(q) {
    return '<span class="chip chip-chapter">' + esc(q.chapter) + '</span>' +
      '<span class="chip chip-source">' + esc(sourceLabel(q)) + '</span>';
  }

  function markersHtml(q) {
    return (q.markers || []).map(function (m) {
      return '<span class="chip">' + esc(m) + '</span>';
    }).join('');
  }

  function updateNav() {
    var atFirst = currentIndex === 0;
    var atLast = currentIndex === activePool.length - 1;
    $$('.js-prev').forEach(function (btn) { btn.disabled = atFirst; });
    $$('.js-next').forEach(function (btn) { btn.textContent = atLast ? '完成本轮' : '下一题 →'; });
  }

  function updateProgress() {
    var total = activePool.length;
    var pos = currentIndex + 1;
    el.pgIndex.textContent = '第 ' + pos + ' / ' + total + ' 题';
    var pct = total ? Math.round(pos / total * 100) : 0;
    el.pgFill.style.width = pct + '%';
    el.pgProgress.setAttribute('aria-valuenow', String(pct));
  }

  function showFront() {
    el.front.setAttribute('aria-hidden', 'false');
    el.back.setAttribute('aria-hidden', 'true');
    el.front.inert = false;
    el.back.inert = true;
    el.card.classList.remove('is-back');
  }

  function showBack() {
    el.front.setAttribute('aria-hidden', 'true');
    el.back.setAttribute('aria-hidden', 'false');
    el.front.inert = true;
    el.back.inert = false;
    el.card.classList.add('is-back');
  }

  function renderQuestion() {
    if (flipTimer) {
      window.clearTimeout(flipTimer);
      flipTimer = null;
    }
    var q = activePool[currentIndex];
    if (!q) return;

    multiSelected = new Set();
    locked = false;

    // 关键帧：切题时不播放上一题的翻面回退动画
    el.card.classList.add('no-anim');

    // 顶部
    el.frontChips.innerHTML = chipsHtml(q);
    el.frontMarkers.innerHTML = markersHtml(q);
    el.frontMarkers.hidden = !(q.markers && q.markers.length);
    el.frontIndex.textContent = (currentIndex + 1) + ' / ' + activePool.length;
    el.frontType.textContent = q.type;

    // 模式标识
    if (el.pgMode) {
      if (roundKind === 'wrong') {
        el.pgMode.textContent = '错题重练';
        el.pgMode.title = '只练待巩固错题（' + (wrongMode === 'random' ? '随机' : '顺序') + '），本轮 ' + activePool.length + ' 题';
      } else {
        el.pgMode.textContent = mode === 'random' ? '随机练习' : '顺序练习';
        el.pgMode.title = (isFilterActive() ? '已筛选：命中 ' : '全部 ') + activePool.length + ' 题';
      }
    }

    // 题干与提示
    el.frontKicker.textContent = q.knowledgePoint ? '考点 · ' + q.knowledgePoint : (q.clusterLabel ? '考点 · ' + q.clusterLabel : '');
    el.frontStem.textContent = q.stem;
    el.multiHint.hidden = q.type !== '多选';

    // 选项
    el.frontOptions.innerHTML = '';
    q.options.forEach(function (opt) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'opt';
      btn.dataset.key = opt.key;
      btn.innerHTML = '<span class="opt-key">' + esc(opt.key) + '</span>' +
        '<span class="opt-text">' + esc(opt.text) + '</span>';
      if (q.type === '多选') {
        btn.setAttribute('aria-pressed', 'false');
        btn.addEventListener('click', function () { toggleMulti(opt.key, btn); });
      } else {
        btn.addEventListener('click', function () { chooseSingle(opt.key, btn); });
      }
      el.frontOptions.appendChild(btn);
    });

    // 确认按钮
    if (q.type === '多选') {
      el.btnConfirm.hidden = false;
      el.btnConfirm.disabled = true;
      el.btnConfirm.textContent = '确认答案';
    } else {
      el.btnConfirm.hidden = true;
      el.btnConfirm.disabled = true;
      el.btnConfirm.textContent = '确认答案';
    }

    el.backChips.innerHTML = '';
    el.backMarkers.innerHTML = '';
    el.backIndex.textContent = '';
    el.backType.textContent = '';
    el.backBody.innerHTML = '';

    var prevItem = session.get(q.id);
    if (prevItem) {
      // 本次会话已作答：回看时直接显示答案面，不重复计错
      locked = true;
      multiSelected = new Set(prevItem.selected);
      $$('.opt', el.frontOptions).forEach(function (btn) {
        btn.disabled = true;
        if (prevItem.selected.indexOf(btn.dataset.key) !== -1) {
          btn.classList.add('is-selected');
          if (q.type === '多选') btn.setAttribute('aria-pressed', 'true');
        }
      });
      if (q.type === '多选') {
        el.btnConfirm.disabled = true;
        el.btnConfirm.textContent = '已作答';
      }
      renderBack(q, prevItem);
      showBack();
    } else {
      showFront();
      el.backBody.innerHTML = '';
    }

    updateNav();
    updateProgress();

    if (roundKind === 'wrong') {
      if (state.wrongRound) {
        state.wrongRound.index = currentIndex;
        saveState();
      }
    } else if (state.round) {
      state.round.index = currentIndex;
      saveState();
    }

    fitFaces('both');

    // 强制一次样式计算后解除“无动画”，后续翻面恢复过渡
    void el.card.offsetWidth;
    el.card.classList.remove('no-anim');
  }

  /* ---------------- 作答 ---------------- */
  function recordAnswer(q, selected, correct) {
    var now = new Date().toISOString();
    session.set(q.id, { selected: selected.slice(), correct: correct });

    var prev = state.answered[q.id];
    state.answered[q.id] = {
      attempts: (prev && prev.attempts ? prev.attempts : 0) + 1,
      correct: correct,
      selected: selected.slice(),
      firstAt: (prev && prev.firstAt) || now,
      lastAt: now
    };

    /* 同一题再次作答后，旧的撤销条不再适用 */
    if (undo && undo.id === q.id) undo = null;

    var w = state.wrong[q.id];
    if (!correct) {
      if (w) {
        w.count = (w.count || 0) + 1;
        w.streak = 0;
        w.status = 'pending';
        w.masteredAt = null;
        w.lastWrongAt = now;
        w.lastAt = now;
        w.lastAnswerAt = now;
      } else {
        state.wrong[q.id] = {
          status: 'pending',
          count: 1,
          streak: 0,
          addedBy: 'auto',
          createdAt: now,
          lastAt: now,
          lastWrongAt: now,
          masteredAt: null,
          lastAnswerAt: now
        };
      }
    } else if (w && w.status === 'pending') {
      w.lastAnswerAt = now;
      w.streak = Math.min(2, (w.streak || 0) + 1);
      if (w.streak >= 2) {
        var before = cloneWrong(w);
        before.status = 'pending';
        before.streak = 1;
        before.masteredAt = null;
        w.status = 'mastered';
        w.streak = 2;
        w.masteredAt = now;
        setUndo(q.id, before, '连续答对 2 次，已自动移入“已掌握”');
      }
    }
    saveState();
  }

  function chooseSingle(key, btn) {
    if (locked) return;
    locked = true;
    var q = activePool[currentIndex];
    $$('.opt', el.frontOptions).forEach(function (b) {
      b.disabled = true;
      if (b.dataset.key === key) b.classList.add('is-selected');
    });
    var selected = [key];
    var correct = sameSet(selected, q.answer);
    recordAnswer(q, selected, correct);
    flipTimer = window.setTimeout(function () {
      flipTimer = null;
      flipToBack(q);
    }, 180);
  }

  function toggleMulti(key, btn) {
    if (locked) return;
    if (multiSelected.has(key)) {
      multiSelected.delete(key);
      btn.classList.remove('is-selected');
      btn.setAttribute('aria-pressed', 'false');
    } else {
      multiSelected.add(key);
      btn.classList.add('is-selected');
      btn.setAttribute('aria-pressed', 'true');
    }
    var n = multiSelected.size;
    el.btnConfirm.disabled = n === 0;
    el.btnConfirm.textContent = n ? '确认答案（已选 ' + n + ' 项）' : '确认答案';
  }

  function confirmMulti() {
    if (locked) return;
    var q = activePool[currentIndex];
    if (!q || q.type !== '多选' || multiSelected.size === 0) return;
    locked = true;
    $$('.opt', el.frontOptions).forEach(function (b) { b.disabled = true; });
    el.btnConfirm.disabled = true;
    var selected = Array.from(multiSelected).sort();
    var correct = sameSet(selected, q.answer);
    recordAnswer(q, selected, correct);
    flipTimer = window.setTimeout(function () {
      flipTimer = null;
      flipToBack(q);
    }, 180);
  }

  function flipToBack(q) {
    var item = session.get(q.id);
    if (!item) return;
    renderBack(q, item);
    showBack();
    var id = q.id;
    window.setTimeout(function () {
      if (currentView === 'practice' && el.card.classList.contains('is-back') &&
          activePool[currentIndex] && activePool[currentIndex].id === id) {
        el.backBody.focus({ preventScroll: true });
      }
    }, 380);
    fitFaces('back');
    setStatus((item.correct ? '回答正确。' : '回答错误。') + '正确答案 ' + q.answer.join('、') + '。');
  }

  function renderBack(q, item) {
    el.backChips.innerHTML = chipsHtml(q);
    el.backMarkers.innerHTML = markersHtml(q);
    el.backMarkers.hidden = !(q.markers && q.markers.length);
    el.backIndex.textContent = (currentIndex + 1) + ' / ' + activePool.length;
    el.backType.textContent = q.type;

    var ok = !!item.correct;
    var yours = (item.selected || []).slice().sort();
    var yoursText = yours.length ? yours.join('、') : '未作答';
    var correctText = q.answer.slice().sort().join('、');

    var review = q.options.map(function (o) {
      var isAns = q.answer.indexOf(o.key) !== -1;
      var isPick = yours.indexOf(o.key) !== -1;
      var cls = '';
      var mark = '';
      if (isAns) {
        cls = ' is-correct';
        mark = isPick ? '正确答案 · 你的选择' : '正确答案';
      } else if (isPick) {
        cls = ' is-wrong';
        mark = '你的选择';
      }
      return '<li class="rv-opt' + cls + '">' +
        '<span class="rv-key">' + esc(o.key) + '</span>' +
        '<span class="rv-text">' + esc(o.text) + '</span>' +
        (mark ? '<span class="rv-mark">' + mark + '</span>' : '') +
        '</li>';
    }).join('');

    var relatedList = (q.relatedKnowledge || []).filter(Boolean);
    var relatedHtml = relatedList.length
      ? '<section class="sec"><h3 class="sec-title">相关知识</h3><ul class="sec-list">' +
        relatedList.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') +
        '</ul></section>'
      : '';

    var evidence = q.markerEvidence || {};
    var evidenceKeys = Object.keys(evidence);
    var evidenceHtml = evidenceKeys.length
      ? '<section class="sec"><h3 class="sec-title">标记依据</h3><p class="sec-text">' +
        evidenceKeys.map(function (k) {
          return '<strong>' + esc(k) + '</strong>：' + esc(evidence[k]);
        }).join('<br>') +
        '</p></section>'
      : '';

    var wrongHtml = wrongStateHtml(q) + undoBarHtml(q.id);

    el.backBody.innerHTML =
      '<div class="result ' + (ok ? 'ok' : 'bad') + '">' +
        '<span class="result-icon" aria-hidden="true">' + (ok ? '✓' : '✗') + '</span>' +
        '<div class="result-main">' +
          '<h2 class="result-title">' + (ok ? '回答正确' : '回答错误') + '</h2>' +
          '<p class="result-detail">' +
            '<span class="detail-item">正确答案：<span class="ans-key ans-ok">' + esc(correctText) + '</span></span>' +
            '<span class="detail-item">你的答案：<span class="ans-key ' + (ok ? 'ans-ok' : 'ans-bad') + '">' + esc(yoursText) + '</span></span>' +
          '</p>' +
        '</div>' +
      '</div>' +
      wrongHtml +
      '<section class="sec"><h3 class="sec-title">题目回顾</h3>' +
        '<p class="back-stem">' + esc(q.stem) + '</p></section>' +
      '<h3 class="sec-title">选项对照</h3>' +
      '<ul class="rv-list">' + review + '</ul>' +
      '<section class="sec"><h3 class="sec-title">本题解析</h3>' +
        '<p class="sec-text">' + esc(q.explanation || '（暂无解析）') + '</p></section>' +
      '<section class="sec"><h3 class="sec-title">教材依据</h3>' +
        '<div class="sec-box"><p class="sec-text">' + esc(q.textbookLink || '（暂无教材关联）') + '</p></div></section>' +
      relatedHtml +
      '<section class="sec"><h3 class="sec-title">来源与考点</h3>' +
        '<dl class="meta-list">' +
          '<dt>来源</dt><dd>' + esc(sourceFull(q)) + '</dd>' +
          '<dt>章节</dt><dd>' + esc(q.chapter) + (q.section ? ' · ' + esc(q.section) : '') + '</dd>' +
          '<dt>考点</dt><dd>' + esc(q.knowledgePoint || q.clusterLabel || '') + '</dd>' +
          '<dt>答案依据</dt><dd>' + esc(q.answerSource || '') + '</dd>' +
          '<dt>难度</dt><dd>' + esc(q.difficulty || '') + '</dd>' +
        '</dl>' +
      '</section>' +
      evidenceHtml;

    updateWrongButton(q);
  }

  function updateWrongButton(q) {
    var inBook = !!state.wrong[q.id];
    el.btnWrong.textContent = inBook ? '移出错题本' : '加入错题本';
    el.btnWrong.setAttribute('aria-label', inBook ? '将本题移出错题本' : '将本题加入错题本');
  }

  function toggleWrong() {
    var q = activePool[currentIndex];
    if (!q) return;
    var item = session.get(q.id);
    if (!item) return;

    var now = new Date().toISOString();
    var before = state.wrong[q.id];
    if (before) {
      setUndo(q.id, before, '已把本题移出错题本');
      delete state.wrong[q.id];
      setStatus('已移出错题本。');
    } else {
      setUndo(q.id, null, '已把本题加入错题本');
      state.wrong[q.id] = {
        status: 'pending',
        count: 0,
        streak: 0,
        addedBy: 'manual',
        createdAt: now,
        lastAt: now,
        lastWrongAt: null,
        masteredAt: null,
        lastAnswerAt: null
      };
      setStatus('已加入错题本（待巩固）。');
    }
    saveState();

    var scrollTop = el.backBody.scrollTop;
    renderBack(q, item);
    fitFaces('back');
    el.backBody.scrollTop = scrollTop;
  }

  /* ---------------- 导航与轮次 ---------------- */
  function goPrev() {
    if (currentIndex <= 0) return;
    currentIndex -= 1;
    renderQuestion();
  }

  function goNext() {
    if (currentIndex >= activePool.length - 1) {
      finishRound();
      return;
    }
    currentIndex += 1;
    renderQuestion();
  }

  function startPractice(resume) {
    recomputeFiltered();
    if (!filteredPool.length) {
      renderHome();
      return;
    }
    if (flipTimer) {
      window.clearTimeout(flipTimer);
      flipTimer = null;
    }

    var saved = resume ? validResumeRound() : null;
    var r;
    if (saved) {
      r = saved;
    } else {
      var ids = filteredPool.map(function (q) { return q.id; });
      if (mode === 'random') shuffle(ids);
      r = { sig: currentSig(), order: ids, index: 0, startedAt: Date.now() };
    }

    state.round = r;
    activePool = r.order.map(function (id) { return baseById[id]; }).filter(Boolean);
    currentIndex = saved ? saved.index : 0;
    roundKind = 'filter';
    session.clear();
    saveState();

    showView('practice');
    renderQuestion();
  }

  function openWrongbook() {
    showView('wrongbook');
    renderWrongbook();
  }

  function finishRound() {
    if (flipTimer) {
      window.clearTimeout(flipTimer);
      flipTimer = null;
    }
    /* 本轮统计：优先取会话记录；若中途返回首页/刷新后续练（会话已清），
       则以本轮开始时间之后的持久化作答记录补齐，避免完成页漏计已答题。
       更早轮次（导入旧轮次缺 startedAt）仍只按当前会话统计。 */
    var startedAt = null;
    if (roundKind === 'wrong') {
      if (state.wrongRound) startedAt = state.wrongRound.startedAt;
    } else if (state.round) {
      startedAt = state.round.startedAt;
    }
    var answered = 0;
    var correct = 0;
    activePool.forEach(function (q) {
      var it = session.get(q.id);
      if (!it && startedAt) {
        var a = state.answered[q.id];
        if (a && a.lastAt && Date.parse(a.lastAt) >= startedAt) it = { correct: !!a.correct };
      }
      if (it) {
        answered += 1;
        if (it.correct) correct += 1;
      }
    });
    var wrong = answered - correct;
    var skipped = activePool.length - answered;

    el.doneAnswered.textContent = String(answered);
    el.doneCorrect.textContent = String(correct);
    el.doneWrong.textContent = String(wrong);
    el.doneSkipped.textContent = String(skipped);

    var kind = roundKind;
    if (kind === 'wrong') {
      state.wrongRound = null;
    } else {
      state.round = null;
    }
    lastRoundKind = kind;
    saveState();

    if (kind === 'wrong') {
      var left = wrongStats().pending;
      el.btnDoneAgain.textContent = left ? '再练一轮' : '暂无待巩固错题';
      el.btnDoneAgain.disabled = !left;
    } else {
      el.btnDoneAgain.textContent = '再练一轮';
      el.btnDoneAgain.disabled = false;
    }

    showView('done');
    setStatus('本轮练习结束，共作答 ' + answered + ' 题，答对 ' + correct + ' 题，答错 ' + wrong + ' 题。');
  }

  /* ---------------- 筛选事件 ---------------- */
  function bindChipGroup(container, handler) {
    if (!container) return;
    container.addEventListener('click', function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest('button[data-value]') : null;
      if (!btn || !container.contains(btn)) return;
      handler(btn.getAttribute('data-value'));
    });
  }

  bindChipGroup(el.filterThemes, function (v) {
    toggleIn(filters.themes, v);
    onFiltersChanged();
  });

  bindChipGroup(el.filterTags, function (v) {
    toggleIn(filters.tags, v);
    onFiltersChanged();
  });

  bindChipGroup(el.filterSources, function (v) {
    if (v === 'REAL') {
      filters.sources = filters.sources.indexOf('REAL') !== -1 ? [] : ['REAL'];
    } else {
      var next = filters.sources.filter(function (x) { return x !== 'REAL'; });
      var idx = next.indexOf(v);
      if (idx === -1) next.push(v);
      else next.splice(idx, 1);
      filters.sources = next;
    }
    onFiltersChanged();
  });

  bindChipGroup(el.filterTypes, function (v) {
    if (TYPE_OPTIONS.indexOf(v) === -1) return;
    filters.type = v;
    onFiltersChanged();
  });

  bindChipGroup(el.filterDiffs, function (v) {
    if (DIFF_OPTIONS.indexOf(v) === -1) return;
    toggleIn(filters.difficulties, v);
    onFiltersChanged();
  });

  bindChipGroup(el.filterModes, function (v) {
    if (v !== 'order' && v !== 'random') return;
    mode = v;
    state.settings.mode = v;
    onFiltersChanged();
  });

  bindChipGroup(el.filterTagMode, function (v) {
    if (v !== 'all' && v !== 'any') return;
    filters.tagMode = v;
    onFiltersChanged();
  });

  if (el.filterIncludeSelf) {
    el.filterIncludeSelf.addEventListener('change', function () {
      filters.includeSelf = !!el.filterIncludeSelf.checked;
      onFiltersChanged();
    });
  }

  if (el.btnFilterReset) {
    el.btnFilterReset.addEventListener('click', function () {
      filters = defaultFilters();
      state.filters = filters;
      onFiltersChanged();
    });
  }

  /* ---------------- 答题事件 ---------------- */
  el.btnStart.addEventListener('click', function () {
    var resume = !!validResumeRound();
    startPractice(resume);
  });

  el.btnRestart.addEventListener('click', function () {
    startPractice(false);
  });

  el.btnHome.addEventListener('click', function () {
    if (flipTimer) {
      window.clearTimeout(flipTimer);
      flipTimer = null;
    }
    showView('home');
    renderHome();
  });

  $$('.js-prev').forEach(function (btn) { btn.addEventListener('click', goPrev); });
  $$('.js-next').forEach(function (btn) { btn.addEventListener('click', goNext); });
  el.btnConfirm.addEventListener('click', confirmMulti);
  el.btnWrong.addEventListener('click', toggleWrong);

  el.btnWrongbook.addEventListener('click', openWrongbook);
  el.btnWbHome.addEventListener('click', function () {
    showView('home');
    renderHome();
  });
  el.btnWbRetry.addEventListener('click', function () {
    startWrongRound(!!validWrongRound());
  });
  el.btnWbRestart.addEventListener('click', function () {
    startWrongRound(false);
  });
  el.wbPendingList.addEventListener('click', onWbListClick);
  el.wbMasteredList.addEventListener('click', onWbListClick);
  el.wbUndo.addEventListener('click', function (ev) {
    var b = ev.target && ev.target.closest ? ev.target.closest('.js-undo') : null;
    if (b) applyUndo();
  });
  el.backBody.addEventListener('click', function (ev) {
    var b = ev.target && ev.target.closest ? ev.target.closest('.js-undo') : null;
    if (b) applyUndo();
  });
  bindChipGroup(el.wbMode, function (v) {
    if (v !== 'order' && v !== 'random') return;
    wrongMode = v;
    state.settings.wrongMode = v;
    saveState();
    renderWrongbook();
  });

  el.btnDoneHome.addEventListener('click', function () {
    showView('home');
    renderHome();
  });

  el.btnDoneAgain.addEventListener('click', function () {
    if (lastRoundKind === 'wrong') startWrongRound(false);
    else startPractice(false);
  });

  /* ---------------- 设置与体验事件（块4） ---------------- */
  function bindSettingsButton(btn) {
    if (!btn) return;
    btn.addEventListener('click', function () { openSettings(btn); });
  }
  bindSettingsButton(el.btnSettings);
  bindSettingsButton(el.btnPracticeSettings);

  if (el.btnSettingsClose) el.btnSettingsClose.addEventListener('click', closeSettings);
  if (el.settingsDialog) {
    el.settingsDialog.addEventListener('click', function (ev) {
      if (ev.target === el.settingsDialog) closeSettings();
    });
    el.settingsDialog.addEventListener('close', function () {
      restoreFocus(settingsOpener, el.btnSettings);
      settingsOpener = null;
      if (currentView === 'practice') scheduleFit();
    });
  }
  bindChipGroup(el.setZoom, function (v) { setZoomMode(v); });
  if (el.btnFullscreen) el.btnFullscreen.addEventListener('click', toggleFullscreen);
  if (el.btnExport) el.btnExport.addEventListener('click', exportBackup);
  if (el.btnImport && el.importFile) {
    el.btnImport.addEventListener('click', function () {
      el.importFile.value = '';
      el.importFile.click();
    });
    el.importFile.addEventListener('change', function () {
      var f = el.importFile.files && el.importFile.files[0];
      readImportFile(f);
      el.importFile.value = '';
    });
  }
  if (el.btnClear) el.btnClear.addEventListener('click', requestClear);

  if (el.confirmDialog) {
    el.btnConfirmOk.addEventListener('click', function () {
      var act = confirmAction;
      confirmAction = null;
      if (el.confirmDialog.open) el.confirmDialog.close('ok');
      if (act) act();
    });
    el.btnConfirmCancel.addEventListener('click', function () {
      confirmAction = null;
      if (el.confirmDialog.open) el.confirmDialog.close('cancel');
    });
    el.confirmDialog.addEventListener('click', function (ev) {
      if (ev.target === el.confirmDialog) {
        confirmAction = null;
        if (el.confirmDialog.open) el.confirmDialog.close('cancel');
      }
    });
    el.confirmDialog.addEventListener('close', function () {
      confirmAction = null;
      restoreFocus(confirmOpener, el.btnImport);
      confirmOpener = null;
    });
  }

  document.addEventListener('keydown', onGlobalKeydown);
  document.addEventListener('fullscreenchange', function () {
    updateFullscreenUI();
    scheduleFit();
  });
  window.addEventListener('resize', scheduleFit);
  window.addEventListener('orientationchange', scheduleFit);

  /* ---------------- 初始化 ---------------- */
  buildFilterUI();
  if (el.wbMode) {
    el.wbMode.innerHTML = chipHtml('order', '顺序') + chipHtml('random', '随机');
  }
  if (el.setZoom) {
    el.setZoom.innerHTML = ZOOM_OPTIONS.map(function (o) {
      return chipHtml(o.value, o.label);
    }).join('');
  }
  detectFonts();
  renderZoomUI();
  updateFullscreenUI();
  if (document.fonts && document.fonts.ready && typeof document.fonts.ready.then === 'function') {
    document.fonts.ready.then(function () {
      detectFonts();
      scheduleFit();
    });
  }

  if (!BANK || !basePool.length) {
    showHomeAlert('题库脚本未加载成功：请确认 assets/js/bank-data.js 与 index.html 目录结构完整。');
    el.btnStart.disabled = true;
    el.btnRestart.hidden = true;
    el.btnWrongbook.disabled = true;
    showView('home');
    return;
  }

  renderHome();
  showView('home');
})();

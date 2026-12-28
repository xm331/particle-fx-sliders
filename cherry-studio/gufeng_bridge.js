(function () {
  if (!document.body || !document.head) return 'no-body';
  if (window.__csGuFengBridge && document.getElementById('cs-effort-trigger') && document.contains(document.getElementById('cs-effort-trigger'))) {
    return 'already-gufeng';
  }

  window.__csGuFengBridge = true;
  if (window.__csMountIv) { clearInterval(window.__csMountIv); window.__csMountIv = null; }
  if (window.__csGuFengIv) { clearInterval(window.__csGuFengIv); window.__csGuFengIv = null; }
  if (window.__csGuFengCtrl) { try { window.__csGuFengCtrl.destroy(); } catch (e) {} window.__csGuFengCtrl = null; }
  if (window.__csPartContainer) { try { window.__csPartContainer.destroy(); } catch (e) {} window.__csPartContainer = null; }
  var oldPart = document.getElementById('cs-particles'); if (oldPart) oldPart.remove();
  var oldTrig = document.getElementById('cs-effort-trigger'); if (oldTrig) oldTrig.remove();
  var oldPop = document.getElementById('cs-effort-pop'); if (oldPop) oldPop.remove();
  document.documentElement.classList.remove('cs-hide-pop');
  var prevHidden = document.querySelectorAll('.cs-native-effort-hidden');
  for (var i = 0; i < prevHidden.length; i++) prevHidden[i].classList.remove('cs-native-effort-hidden');
  var prevMarked = document.querySelectorAll('button[data-cs-effort-native]');
  for (var j = 0; j < prevMarked.length; j++) prevMarked[j].removeAttribute('data-cs-effort-native');

  var LIB_CODE = __GUFENG_LIB_CODE__;
  var st = document.createElement('script');
  st.textContent = LIB_CODE;
  document.head.appendChild(st);
  st.remove();

  var HOST_CSS = [
    '.cs-hide-pop [data-radix-popper-content-wrapper]{visibility:hidden!important;pointer-events:none!important;}',
    '.cs-native-effort-hidden { display: none !important; }',
    '#cs-effort-pop { position: fixed; z-index: 99999; display: none; width: 320px; height: auto; padding: 0 !important; margin: 0 !important;',
    '  background: transparent !important; border: none !important; box-shadow: none !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important;',
    '  transform-origin: bottom right; }',
    '#cs-effort-pop.cs-open { display: block; animation: csGuFengIn 0.22s cubic-bezier(0.2,0.8,0.2,1); }',
    '@keyframes csGuFengIn { from { opacity: 0; transform: translateY(6px) scale(0.97); } to { opacity: 1; transform: translateY(0) scale(1); } }',
    '.cs-effort-trigger { display: inline-flex; align-items: center; gap: 6px; height: 28px; padding: 0 10px; margin-left: 4px;',
    '  border-radius: 999px; border: 1px solid rgba(198,167,92,0.45);',
    '  background: linear-gradient(135deg, rgba(19,43,41,0.88), rgba(11,26,25,0.88));',
    '  color: #cfe3d8; font-size: 12px; line-height: 1; cursor: pointer; white-space: nowrap;',
    '  font-family: "STKaiti","Kaiti SC","KaiTi","Songti SC","STSong","SimSun",serif; letter-spacing: 1px;',
    '  transition: border-color 0.2s, box-shadow 0.2s; user-select: none; }',
    '.cs-effort-trigger:hover { border-color: rgba(240,217,140,0.85); box-shadow: 0 0 12px rgba(198,167,92,0.3); }',
    '.cs-effort-trigger .gs-seal-mini { display: inline-flex; align-items: center; justify-content: center; width: 15px; height: 15px; border-radius: 3px;',
    '  background: #9d3a2c; color: #f6e6c4; font-size: 10px; letter-spacing: 0; }',
    '.cs-effort-trigger .cs-eff-cur { color: #f0d98c; font-weight: 700; }'
  ].join('\n');
  var hostStyle = document.createElement('style');
  hostStyle.id = 'cs-gufeng-host-style';
  hostStyle.textContent = HOST_CSS;
  document.head.appendChild(hostStyle);

  var NATIVE_VALS = ['none', 'low', 'medium', 'high'];
  var LABELS = ['关', '低', '中', '高'];
  var SEALS = ['关', '低', '中', '高'];
  var POEMS = ['止水无波', '微岚初起', '流云出岫', '气象万千'];
  var GEARS = []; // 当前模型真实支持的全部思考档 [{value,label,seal,poem}]（已剔除 default）
  var TEXT_TO_VAL = { '关闭': 'none', '不思考': 'none', '关': 'none', '关闭思考': 'none', '无': 'none', '默认': 'default', '低': 'low', '中': 'medium', '高': 'high', '最大': 'max', '自动': 'auto', '思考': 'auto', '最小': 'minimal', '极低': 'minimal', '轻度': 'minimal', '极高': 'xhigh', '超高': 'xhigh', '极致': 'max', '极限': 'max', '超高级': 'xhigh', '最高': 'max', '高级': 'high', '增强': 'high', '特高': 'xhigh' };
  var EFFORT_WORDS = ['默认', '关闭', '关闭思考', '不思考', '关', '无', '低', '中', '高', '最大', '最小', '极低', '轻度', '极高', '超高', '自动', '思考', '极限', '极致', '最高', '超高级', '高级', '增强', '特高'];
  function isEffortText(t) { t = (t || '').trim(); if (!t || t.length > 6) return false; if (EFFORT_WORDS.indexOf(t) >= 0) return true; if (TEXT_TO_VAL[t]) return true; if (/^(none|minimal|low|medium|high|xhigh|max|ultra|auto|default)$/i.test(t)) return true; return false; }

  var VAL_LABEL = { 'none': '关', 'minimal': '微', 'low': '低', 'medium': '中', 'high': '高', 'xhigh': '极', 'max': '极', 'auto': '自动' };
  var VAL_SEAL = { 'none': '关', 'minimal': '微', 'low': '低', 'medium': '中', 'high': '高', 'xhigh': '极', 'max': '极', 'auto': '思' };
  var VAL_POEM = { 'none': '止水无波', 'minimal': '风起青萍', 'low': '微岚初起', 'medium': '流云出岫', 'high': '气象万千', 'xhigh': '星河入画', 'max': '千里江山', 'auto': '顺其自然' };

  function makeGear(val, nativeText) {
    var label = VAL_LABEL[val] || (nativeText && nativeText.length <= 4 ? nativeText : val);
    return {
      value: val,
      label: label,
      seal: VAL_SEAL[val] || label.slice(0, 1),
      poem: VAL_POEM[val] || '气象万千'
    };
  }
  var currentLevel = 0;
  var ctrl = null;

  function findNativeBtn() {
    var cands = Array.from(document.querySelectorAll('button[data-ui~="part:popover-trigger"]'));
    var best = null, bestScore = -1;
    for (var i = 0; i < cands.length; i++) {
      var b = cands[i];
      if (b.id === 'cs-effort-trigger' || (b.closest && b.closest('#cs-effort-pop'))) continue;
      if (b.style && b.style.display === 'none') continue;
      if (!b.classList.contains('cs-native-effort-hidden') && window.getComputedStyle(b).display === 'none') continue;
      var t = (b.innerText || '').trim();
      if (!isEffortText(t)) continue;
      var r = b.getBoundingClientRect();
      var pr = (b.parentElement ? b.parentElement.getBoundingClientRect() : r);
      var topRef = r.width > 0 ? r.top : pr.top;
      var inToolbar = pr.width > 40 && topRef > window.innerHeight - 300;
      var score = (inToolbar ? 1000 : 0) + (r.width > 0 ? 100 : 0) + (b.getAttribute('data-cs-effort-native') === '1' ? 10 : 0);
      if (inToolbar && score > bestScore) { bestScore = score; best = b; }
    }
    var marked = document.querySelectorAll('button[data-cs-effort-native]');
    for (var j = 0; j < marked.length; j++) {
      if (marked[j] !== best) marked[j].removeAttribute('data-cs-effort-native');
    }
    if (best) best.setAttribute('data-cs-effort-native', '1');
    return best;
  }

  var applying = false;
  function applyEffortNativeOnce(nativeVal, cb) {
    var b = findNativeBtn();
    if (!b) { if (cb) cb(false); return; }
    applying = true;
    document.documentElement.classList.add('cs-hide-pop');
    if (b.getAttribute('aria-expanded') !== 'true') { try { b.click(); } catch (e) {} }
    var startT = Date.now(), doneFlag = false, iv = null, obs = null, clickedRadio = false;
    function findRadio() {
      var rootEl = b.getAttribute('aria-controls') ? document.getElementById(b.getAttribute('aria-controls')) : null;
      var scope = (rootEl && b.getAttribute('aria-expanded') === 'true') ? rootEl : null;
      var radio = scope ? scope.querySelector('button[role="radio"][value="' + nativeVal + '"]') : null;
      if (!radio) {
        radio = document.querySelector('[data-radix-popper-content-wrapper] button[role="radio"][value="' + nativeVal + '"], [data-slot="popover-content"][data-state="open"] button[role="radio"][value="' + nativeVal + '"]');
      }
      return radio;
    }
    function cleanup() {
      if (iv) clearInterval(iv);
      if (obs) { try { obs.disconnect(); } catch (e) {} }
      iv = null; obs = null;
    }
    function finishOk() {
      if (doneFlag) return;
      doneFlag = true;
      cleanup();
      setTimeout(function () {
        if (b.getAttribute('aria-expanded') === 'true') {
          document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        }
        setTimeout(function () {
          document.documentElement.classList.remove('cs-hide-pop');
          applying = false;
          if (cb) cb(true);
        }, 100);
      }, 60);
    }
    function finishFail() {
      if (doneFlag) return;
      doneFlag = true;
      cleanup();
      if (b.getAttribute('aria-expanded') === 'true') {
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      }
      setTimeout(function () {
        document.documentElement.classList.remove('cs-hide-pop');
        applying = false;
        if (cb) cb(false);
      }, 100);
    }
    // 只读检查 + 找到后只点一次（绝不在这个函数里开/关弹窗，杜绝属性监听死循环）
    function checkRadio() {
      if (doneFlag) return false;
      var radio = findRadio();
      if (radio) {
        if (!clickedRadio) {
          clickedRadio = true;
          try {
            var allR = document.querySelectorAll('[data-radix-popper-content-wrapper] button[role="radio"], [data-slot="popover-content"][data-state="open"] button[role="radio"]');
            if (allR.length) updateLabelSet(Array.from(allR).map(function (r) { return r.getAttribute('value'); }).filter(Boolean));
          } catch (e) {}
          if (radio.getAttribute('aria-checked') !== 'true') { try { radio.click(); } catch (e2) {} }
        }
        setTimeout(finishOk, 60);
        return true;
      }
      return false;
    }
    try {
      obs = new MutationObserver(function () { checkRadio(); }); // 仅监听 childList 节点增删
      obs.observe(document.body, { childList: true, subtree: true });
    } catch (e) {}
    iv = setInterval(function () {
      if (doneFlag) return;
      if (checkRadio()) return;
      if (Date.now() - startT > 2800) { finishFail(); return; }
      if (b.getAttribute('aria-expanded') !== 'true') { try { b.click(); } catch (e0) {} }
    }, 200);
    setTimeout(function () { checkRadio(); }, 40);
  }

  var queuedVal = null;
  var queueRunning = false;
  var queueDoneCallbacks = [];
  function applyEffortNative(nativeVal, done) {
    if (probing) { setTimeout(function () { applyEffortNative(nativeVal, done); }, 160); return; }
    queuedVal = nativeVal;
    if (queueRunning) { if (done) queueDoneCallbacks.push(done); return; }
    queueRunning = true;
    if (done) queueDoneCallbacks.push(done);
    function drain() {
      var v = queuedVal;
      queuedVal = null;
      applyEffortNativeOnce(v, function (ok) {
        var cbs = queueDoneCallbacks.splice(0);
        if (queuedVal !== null) drain();
        else queueRunning = false;
        cbs.forEach(function (fn) { try { fn(ok); } catch (e) {} });
      });
    }
    drain();
  }

  function shortTextOf(radioEl) {
    var raw = (radioEl.innerText || radioEl.textContent || '').trim();
    var line = raw.split('\n')[0].trim();
    if (line.length > 4) line = line.slice(0, 4);
    return line;
  }

  // 6 档及以上：均匀抽 5 个代表档（首档、末档必留，中间偏上取整）
  // 例：none/minimal/low/medium/high/max → none / low / medium / high / max
  function pickFive(list) {
    var n = list.length, out = [];
    for (var k = 0; k < 5; k++) {
      var idx = (k === 4) ? n - 1 : Math.ceil(k * (n - 1) / 4);
      if (out.indexOf(list[idx]) < 0) out.push(list[idx]);
    }
    return out;
  }

  // 固定五名「关 低 中 高 极」：模型按第 1..N 档顺序对号入座，底层只记真实原生 value 触发
  var LAYOUT_MAP = [0, 1, 2, 3], lastLayoutSig = ''; // 我们第 i 格对应 GEARS 的第 LAYOUT_MAP[i] 个原生档位
  var POEM_BY_LABEL = { '关': '止水无波', '低': '微岚初起', '中': '流云出岫', '高': '气象万千', '极': '千里江山' };

  function pickFiveIndices(n) {
    var out = [], k, idx;
    for (k = 0; k < 5; k++) {
      idx = (k === 0) ? 0 : (k === 4 ? n - 1 : Math.round(k * (n - 1) / 4));
      if (out.indexOf(idx) < 0) out.push(idx);
    }
    // 兜底：万一四舍五入撞车导致不足 5 个，从中间补未用过的下标
    for (idx = 0; out.length < 5 && idx < n; idx++) if (out.indexOf(idx) < 0) out.splice(out.length - 1, 0, idx);
    out.sort(function (a, b) { return a - b; });
    return out.slice(0, 5);
  }

  function applyGearLayout() {
    if (!GEARS.length) return;
    var nRaw = GEARS.length;
    var map = [];
    if (nRaw >= 5) map = pickFiveIndices(nRaw);
    else { for (var m = 0; m < nRaw; m++) map.push(m); }
    if (nRaw === 1) map = [0, 0];
    LAYOUT_MAP = map.length >= 2 ? map : [0, 1];
    var n = LAYOUT_MAP.length;
    NATIVE_VALS = LAYOUT_MAP.map(function (gi) { return GEARS[gi] ? GEARS[gi].value : 'high'; });
    if (n === 2) LABELS = ['低', '高'];
    else if (n === 3) LABELS = ['低', '中', '高'];
    else if (n === 4) LABELS = ['关', '低', '中', '高'];
    else LABELS = ['关', '低', '中', '高', '极'];
    POEMS = LABELS.map(function (l) { return POEM_BY_LABEL[l] || '气象万千'; });
    SEALS = LABELS.slice();
    var ls = LABELS.join('|') + '#' + LAYOUT_MAP.join(',') + '#' + NATIVE_VALS.join(',');
    if (ctrl && ctrl.setLabels && ls !== lastLayoutSig) { lastLayoutSig = ls; ctrl.setLabels(LABELS, POEMS, SEALS); }
    currentLevel = Math.max(0, Math.min(LABELS.length - 1, currentLevel));
    window.__CS_EFFORT_GEARS__ = GEARS.map(function (g) { return { value: g.value, label: g.label }; });
  }

  // 原生当前值 -> 滑杆第几格（找它在全部原生档位里的序号，再映射到我们的格子；被抽掉的中间档就近靠档）
  function nativeValToLevel(val) {
    if (val === 'default') return -1;
    var gi = -1;
    for (var k = 0; k < GEARS.length; k++) if (GEARS[k].value === val) { gi = k; break; }
    if (gi < 0 && val) {
      var lv = String(val).toLowerCase();
      for (var j = 0; j < GEARS.length; j++) if (String(GEARS[j].value).toLowerCase() === lv) { gi = j; break; }
    }
    if (gi < 0) return -1;
    var pos = LAYOUT_MAP.indexOf(gi);
    if (pos >= 0) return pos;
    var best = 0, bestD = 1e9;
    for (var i = 0; i < LAYOUT_MAP.length; i++) {
      var d = Math.abs(LAYOUT_MAP[i] - gi) - i * 0.01;
      if (d < bestD) { bestD = d; best = i; }
    }
    return best;
  }

  function nativeTextToVal(t) {
    t = (t || '').trim();
    if (!t) return null;
    if (t === '默认') return 'default';
    if (TEXT_TO_VAL[t] && TEXT_TO_VAL[t] !== 'default') { var tv = TEXT_TO_VAL[t]; for (var q = 0; q < GEARS.length; q++) if (GEARS[q].value === tv) return tv; }
    var lv = t.toLowerCase();
    for (var j = 0; j < GEARS.length; j++) if (String(GEARS[j].value).toLowerCase() === lv) return GEARS[j].value;
    if (t.indexOf('极') >= 0 || t.indexOf('超') >= 0 || t.indexOf('极限') >= 0 || t.indexOf('最大') >= 0) {
      if (GEARS.length) return GEARS[GEARS.length - 1].value;
    }
    if (t.indexOf('关') >= 0 || t.indexOf('不思考') >= 0) {
      for (var a = 0; a < GEARS.length; a++) if (GEARS[a].value === 'none') return 'none';
    }
    if (t.indexOf('高') >= 0) {
      for (var b = GEARS.length - 1; b >= 0; b--) if (GEARS[b].value === 'high') return 'high';
    }
    if (t.indexOf('低') >= 0) {
      for (var c = 0; c < GEARS.length; c++) if (GEARS[c].value === 'low') return 'low';
    }
    if (t.indexOf('中') >= 0) {
      for (var d = 0; d < GEARS.length; d++) if (GEARS[d].value === 'medium') return 'medium';
    }
    return null;
  }

  function updateLabelSet(vals, nativeLabels) {
    var raw = (vals || []).filter(function (v) { return !!v; });
    var clean = raw.filter(function (v) { return v !== 'default'; });
    if (!clean.length) clean = raw.slice();
    if (!clean.length) return;
    // 按值去重（防止重复 radio 值）
    var seen = [], uniq = [];
    for (var u = 0; u < clean.length; u++) if (seen.indexOf(clean[u]) < 0) { seen.push(clean[u]); uniq.push(clean[u]); }
    clean = uniq;
    var items = clean.map(function (v, idx) {
      var rawIdx = raw.indexOf(v);
      var nt = nativeLabels && rawIdx >= 0 ? nativeLabels[rawIdx] : null;
      return makeGear(v, nt);
    });
    GEARS = items;
    applyGearLayout();
  }

  var probing = false;
  function probeNativeEfforts(cb) {
    if (applying && !probing) { setTimeout(function () { probeNativeEfforts(cb); }, 180); return; }
    if (probing) { if (cb) cb(); return; }
    var b = findNativeBtn();
    if (!b) { if (cb) cb(); return; }
    probing = true;
    applying = true;
    document.documentElement.classList.add('cs-hide-pop');
    var wasOpen = b.getAttribute('aria-expanded') === 'true';
    if (!wasOpen) { try { b.click(); } catch (e) {} }
    var startT = Date.now(), vals = null, texts = null, iv = null, obs = null, finished = false;
    function cleanup() {
      if (iv) clearInterval(iv);
      if (obs) { try { obs.disconnect(); } catch (e) {} }
      iv = null; obs = null;
    }
    function finish() {
      if (finished) return;
      finished = true;
      cleanup();
      function done() {
        document.documentElement.classList.remove('cs-hide-pop');
        probing = false;
        applying = false;
        if (vals && vals.length) updateLabelSet(vals, texts);
        if (cb) cb();
      }
      if (!wasOpen && b.getAttribute('aria-expanded') === 'true') {
        try { b.click(); } catch (e0) {}
        setTimeout(done, 120);
      } else done();
    }
    function checkRadios() {
      if (finished) return false;
      var radios = document.querySelectorAll('[data-radix-popper-content-wrapper] button[role="radio"], [data-slot="popover-content"][data-state="open"] button[role="radio"]');
      if (radios.length >= 2) {
        vals = Array.from(radios).map(function (r) { return r.getAttribute('value'); }).filter(Boolean);
        texts = Array.from(radios).map(function (r) { return shortTextOf(r); });
        setTimeout(finish, 30);
        return true;
      }
      return false;
    }
    try {
      obs = new MutationObserver(function () { checkRadios(); }); // 仅监听 childList
      obs.observe(document.body, { childList: true, subtree: true });
    } catch (e) {}
    iv = setInterval(function () {
      if (finished) return;
      if (checkRadios()) return;
      if (Date.now() - startT > 3000) { finish(); return; }
      if (b.getAttribute('aria-expanded') !== 'true') { try { b.click(); } catch (e1) {} }
    }, 200);
    setTimeout(function () { checkRadios(); }, 40);
  }

  var trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.id = 'cs-effort-trigger';
  trigger.className = 'cs-effort-trigger';
  trigger.title = '思考强度（古风香篆滑杆）';
  trigger.innerHTML = '<span class="gs-seal-mini">思</span><span>神思</span><span class="cs-eff-cur">关</span>';

  var pop = document.createElement('div');
  pop.id = 'cs-effort-pop';
  document.body.appendChild(pop);
  var mountBox = document.createElement('div');
  mountBox.id = 'cs-gufeng-mount';
  pop.appendChild(mountBox);

  function syncFromNative() {
    var b = findNativeBtn();
    var idx = Math.max(0, Math.min(LABELS.length - 1, currentLevel));
    var chk = document.querySelector('[data-radix-popper-content-wrapper] button[role="radio"][aria-checked="true"], [data-slot="popover-content"] button[role="radio"][aria-checked="true"]');
    if (chk) {
      var cv = chk.getAttribute('value');
      var si0 = nativeValToLevel(cv);
      if (si0 >= 0) idx = si0;
    } else if (b) {
      var t = (b.innerText || '').trim();
      var nv = nativeTextToVal(t);
      if (nv) {
        var si = nativeValToLevel(nv);
        if (si >= 0) idx = si;
      }
    }
    var changed = (idx !== currentLevel);
    currentLevel = idx;
    var curEl = trigger.querySelector('.cs-eff-cur');
    var wantTxt = LABELS[idx] || '';
    if (curEl && curEl.textContent !== wantTxt) curEl.textContent = wantTxt;
    if (ctrl && (changed || !ctrl.__syncedOnce)) { ctrl.setLevel(idx); ctrl.__syncedOnce = true; }
  }

  ctrl = window.GuFengEffortSlider.mount({
    container: mountBox,
    initialLevel: currentLevel,
    labels: LABELS,
    poems: POEMS,
    seals: SEALS,
    onChange: function (idx) {
      idx = Math.max(0, Math.min(NATIVE_VALS.length - 1, parseInt(idx, 10) || 0));
      currentLevel = idx;
      var curEl = trigger.querySelector('.cs-eff-cur');
      if (curEl) curEl.textContent = LABELS[idx];
      if (ctrl) ctrl.setLevel(idx);
      applyEffortNative(NATIVE_VALS[idx], function () {
        setTimeout(syncFromNative, 60);
      });
    }
  });
  window.__csGuFengCtrl = ctrl;

  function positionPop() {
    var r = trigger.getBoundingClientRect();
    pop.classList.add('cs-open');
    var pr = pop.getBoundingClientRect();
    var left = Math.min(Math.max(12, r.right - pr.width), window.innerWidth - pr.width - 12);
    var top = r.top - pr.height - 10;
    if (top < 12) top = Math.min(window.innerHeight - pr.height - 12, r.bottom + 8);
    pop.style.left = left + 'px';
    pop.style.top = top + 'px';
  }
  function openPop() {
    syncFromNative();
    positionPop();
    if (ctrl) ctrl.setActive(true);
    probeNativeEfforts(function () { if (pop.classList.contains('cs-open')) syncFromNative(); });
  }
  function closePop() {
    if (ctrl) ctrl.setActive(false);
    pop.classList.remove('cs-open');
  }

  trigger.addEventListener('click', function (e) {
    e.stopPropagation();
    if (pop.classList.contains('cs-open')) closePop();
    else openPop();
  });
  document.addEventListener('pointerdown', function (e) {
    if (!pop.classList.contains('cs-open')) return;
    if (!pop.contains(e.target) && !trigger.contains(e.target)) closePop();
  }, true);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && pop.classList.contains('cs-open') && !applying) closePop();
  });

  var lastModelSig = null, lastEmptyProbeAt = 0;
  function currentModelSig(nativeBtn) {
    if (!nativeBtn || !nativeBtn.parentElement) return '';
    var scope = nativeBtn.parentElement.parentElement || nativeBtn.parentElement;
    var btns = scope.querySelectorAll('button');
    var parts = [];
    for (var i = 0; i < btns.length; i++) {
      var x = btns[i];
      if (x === nativeBtn || x.id === 'cs-effort-trigger') continue;
      if (x.classList && x.classList.contains('message-tokens')) continue;
      if (x.closest && x.closest('.message-tokens')) continue;
      var t = (x.innerText || '').trim();
      if (!t || t.length > 60) continue;
      if (isEffortText(t)) continue;
      var r = x.getBoundingClientRect();
      if (r.width > 0 && r.top > window.innerHeight - 250) parts.push(t);
    }
    return parts.join('|');
  }

  function mount() {
    var nativeBtn = findNativeBtn();
    if (nativeBtn) {
      var msig = currentModelSig(nativeBtn);
      if (lastModelSig !== null && msig && msig !== lastModelSig && !applying && !probing) {
        lastModelSig = msig;
        probeNativeEfforts(function () { syncFromNative(); });
      } else if (lastModelSig === null && msig) {
        lastModelSig = msig;
      }
    }
    if (!nativeBtn) {
      trigger.style.display = 'none';
      if (pop.classList.contains('cs-open')) closePop();
      return;
    }
    if (!GEARS.length && !probing && !applying && (Date.now() - lastEmptyProbeAt > 3500)) {
      lastEmptyProbeAt = Date.now();
      probeNativeEfforts(function () { syncFromNative(); });
    }
    nativeBtn.classList.add('cs-native-effort-hidden');
    if (trigger.parentNode !== nativeBtn.parentNode || trigger.previousElementSibling !== nativeBtn) {
      nativeBtn.parentNode.insertBefore(trigger, nativeBtn.nextSibling);
    }
    trigger.style.display = 'inline-flex';
    if (!applying && !pop.classList.contains('cs-open')) syncFromNative();
  }

  var nb0 = findNativeBtn();
  if (nb0) {
    var t0 = (nb0.innerText || '').trim();
    var nv0 = nativeTextToVal(t0);
    var idx0 = nv0 ? nativeValToLevel(nv0) : -1;
    if (idx0 >= 0) { currentLevel = idx0; ctrl.setLevel(currentLevel); syncFromNative(); }
  }
  mount();
  applyGearLayout();
  probeNativeEfforts(function () { syncFromNative(); });
  window.__csGuFengIv = setInterval(mount, 1200);
  window.__CS_DBG__ = function () { return { GEARS: GEARS.map(function(g){return g.value;}), NATIVE_VALS: NATIVE_VALS.slice(), LAYOUT_MAP: LAYOUT_MAP.slice(), LABELS: LABELS.slice(), probing: probing, applying: applying, lastModelSig: lastModelSig, curSig: currentModelSig(findNativeBtn()), nbFound: !!findNativeBtn(), popOpen: pop.classList.contains('cs-open'), nativeExpanded: (findNativeBtn() ? findNativeBtn().getAttribute('aria-expanded') : null) }; };
  window.__csGuFengReprobe = function (cb) { probeNativeEfforts(function () { syncFromNative(); if (cb) cb(); }); };
  return 'gufeng-mounted';
})()

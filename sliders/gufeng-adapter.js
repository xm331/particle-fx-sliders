/**
 * 展卷山岚 · 通用桥接适配器（GuFengAdapter）v15
 * ============================================================================
 * 作用：把「古风金莲滑杆（gufeng-jinlian.js）」接到任何网页 / 网站 / AI 中转站 / 自研聊天界面上。
 * 纯浏览器 JS，零框架、零依赖（只需先引入本文件与 gufeng-jinlian.js）。
 *
 * 固定命名规则（不认模型原生档位名，只按档位先后顺序 1~N 对号入座）：
 *   2 档原生 → 低 / 高（无折扇）
 *   3 档原生 → 低 / 中 / 高（无折扇）
 *   4 档原生 → 关 / 低 / 中 / 高（无折扇）
 *   5 档原生 → 关 / 低 / 中 / 高 + 折扇「极」（点击折扇触发底层最高档）
 *   6 档及以上 → 自动抽掉中间水档：首尾必留，中间均匀挑代表档凑成 5 格。
 * 古诗按名字固定配：关=止水无波 / 低=微岚初起 / 中=流云出岫 / 高=气象万千 / 极=千里江山。
 *
 * ----------------------------------------------------------------------------
 * 【用法 1 · 纯内嵌到网页】（滑杆常驻显示在 div 里，用户切档直接回调你的真实值）
 *   <script src="./sliders/gufeng-jinlian.js"></script>
 *   <script src="./sliders/gufeng-adapter.js"></script>
 *   <div id="box"></div>
 *   <script>
 *     var ad = GuFengAdapter.attach({
 *       mount: '#box',                                      // 内嵌容器（不弹窗、不隐藏任何东西）
 *       gears: ['关闭', '轻度', '标准', '超高', '极致'],        // 原生档位名（怎么写都行，按顺序对）
 *       values: ['none', 'low', 'medium', 'high', 'max'],    // 传给 onChange 的真实 API 参数值（可不传，默认用 gears）
 *       initialValue: 'medium',                             // 初始值
 *       onChange: function (val, info) {
 *         // val = 对应的真实值（如 'low'），info = { index, label, nativeIndex }
 *         console.log('用户切到', info.label, '真实参数=', val);
 *       }
 *     });
 *     // 切换模型时只需一行：ad.setGears(newGears, newValues, currentValue)
 *   </script>
 *
 * 【用法 2 · 胶囊 + 浮层按钮接你自己的参数函数】
 *   GuFengAdapter.attach({
 *     trigger: '#my-effort-btn',          // 原生按钮（自动隐藏原生按钮，在旁边插入古风小胶囊）
 *     position: 'above',                  // 浮层在上方 above（默认）或下方 below
 *     triggerTitle: '神思',               // 小胶囊标题文字，可改 '思考'
 *     gears: ['off', 'low', 'med', 'hi', 'ultra'],
 *     onChange: function (val, info) { setEffortInMyApp(val); }
 *   });
 *
 * 【用法 3 · 自动接管原生弹窗菜单】（不传 gears，适配器自己读弹窗里的单选项）
 *   GuFengAdapter.attach({
 *     trigger: 'button.native-thinking-btn',  // 原生思考按钮（选择器 / 元素 / 函数）
 *     popoverItemSelector: 'button[role="radio"]', // 弹窗内每个档位的元素选择器（默认就是这个）
 *     valueAttr: 'value',                     // 档位真实值的属性名（默认依次尝试 value / data-value / 文字）
 *     skipValues: ['default'],                // 忽略的占位档（默认 ['default']）
 *     onApply: null                           // 不传时自动 .click() 对应的原生单选项；也可传 function(value, el)
 *   });
 *
 * 返回实例方法：open() / close() / setGears(gears, values, currentValue) / setValue(v) / getState() / destroy()
 * ============================================================================
 */
(function () {
  var SCRIPT_API = 'GuFengAdapter';
  var apiObj = (typeof window !== 'undefined') ? window : null;
  var liveCount = 0;
  var seq = 0;

  var POEM_BY_LABEL = { '关': '止水无波', '低': '微岚初起', '中': '流云出岫', '高': '气象万千', '极': '千里江山' };
  var TEXT_VAL_MAP = { '关闭': 'none', '不思考': 'none', '关': 'none', '低': 'low', '中': 'medium', '高': 'high', '最大': 'max', '自动': 'auto', '最小': 'minimal', '极致': 'max', '超高': 'xhigh' };

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function pickFiveIndices(n) {
    var out = [], k, idx;
    for (k = 0; k < 5; k++) {
      idx = (k === 0) ? 0 : (k === 4 ? n - 1 : Math.round(k * (n - 1) / 4));
      if (out.indexOf(idx) < 0) out.push(idx);
    }
    for (idx = 0; out.length < 5 && idx < n; idx++) {
      if (out.indexOf(idx) < 0) out.splice(out.length - 1, 0, idx);
    }
    out.sort(function (a, b) { return a - b; });
    return out.slice(0, 5);
  }

  function resolveEl(t) {
    if (!t) return null;
    if (typeof t === 'function') return t();
    if (typeof t === 'string') return document.querySelector(t);
    return t.nodeType ? t : null;
  }

  function ensureStyle() {
    var st = document.getElementById('gu-adapter-style');
    if (st) return;
    st = document.createElement('style');
    st.id = 'gu-adapter-style';
    st.textContent = [
      '.guad-hide-native { display: none !important; }',
      '.guad-hide-pop [data-radix-popper-content-wrapper] { visibility: hidden !important; pointer-events: none !important; }',
      '.guad-pop { position: fixed; z-index: 99999; display: none; width: 320px; padding: 0 !important; margin: 0 !important;',
      '  background: transparent !important; border: none !important; box-shadow: none !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }',
      '.guad-pop.guad-open { display: block; animation: guadIn 0.2s cubic-bezier(0.2,0.8,0.2,1); }',
      '@keyframes guadIn { from { opacity: 0; transform: translateY(6px) scale(0.97); } to { opacity: 1; transform: translateY(0) scale(1); } }',
      '.guad-trigger { display: inline-flex; align-items: center; gap: 6px; height: 28px; padding: 0 10px; margin-left: 4px;',
      '  border-radius: 999px; border: 1px solid rgba(198,167,92,0.45); background: linear-gradient(135deg, rgba(19,43,41,0.92), rgba(11,26,25,0.92));',
      '  color: #cfe3d8; font-size: 12px; line-height: 1; cursor: pointer; white-space: nowrap;',
      '  font-family: "STKaiti","Kaiti SC","KaiTi","Songti SC","STSong","SimSun",serif; letter-spacing: 1px;',
      '  transition: border-color 0.2s, box-shadow 0.2s; user-select: none; }',
      '.guad-trigger:hover { border-color: rgba(240,217,140,0.85); box-shadow: 0 0 12px rgba(198,167,92,0.3); }',
      '.guad-trigger .guad-seal { display: inline-flex; align-items: center; justify-content: center; width: 15px; height: 15px; border-radius: 3px;',
      '  background: #9d3a2c; color: #f6e6c4; font-size: 10px; letter-spacing: 0; }',
      '.guad-trigger .guad-cur { color: #f0d98c; font-weight: 700; }'
    ].join('\n');
    document.head.appendChild(st);
  }

  function removeStyleIfIdle() {
    if (liveCount === 0) {
      var st = document.getElementById('gu-adapter-style');
      if (st) st.remove();
    }
  }

  function normalizeGears(input, values) {
    // input: ['低','中'] 或 [{value:'low',label:'低'}, ...]
    var gears = [], vals = [];
    if (!input) return { gears: gears, values: vals };
    for (var i = 0; i < input.length; i++) {
      var it = input[i];
      if (it && typeof it === 'object') {
        var gv = (it.value !== undefined && it.value !== null) ? it.value : it.label;
        gears.push(String(it.label !== undefined ? it.label : gv));
        vals.push(values && values[i] !== undefined ? values[i] : gv);
      } else {
        gears.push(String(it));
        vals.push(values && values[i] !== undefined ? values[i] : it);
      }
    }
    return { gears: gears, values: vals };
  }

  function attach(opts) {
    opts = opts || {};
    var libApi = (window.FXSliders && window.FXSliders.GuFeng) || window.GuFengEffortSlider;
    if (!libApi || !libApi.mount) {
      throw new Error('[GuFengAdapter] 请先引入滑杆库 sliders/gufeng-jinlian.js（需要 window.FXSliders.GuFeng 或 window.GuFengEffortSlider）');
    }
    var useInline = !!opts.mount;
    if (!useInline && !opts.trigger) {
      throw new Error('[GuFengAdapter] 必须传 mount（内嵌容器）或 trigger（原生按钮/胶囊宿主）之一');
    }

    var myId = ++seq;
    liveCount++;
    ensureStyle();

    var destroyed = false;
    var probing = false, applying = false;
    var GEARS = [], VALUES = [];     // 当前模型真实档位 [{ value, label }] 及 onChange 对外抛出的值
    var LAYOUT_MAP = [0, 1];
    var LABELS = ['低', '高'], POEMS = [], SEALS = [];
    var NATIVE_VALS = [];
    var currentLevel = 0;
    var lastLayoutSig = '';
    var lastNativeValue = undefined; // 记录最近一次程序/原生读取到的真实值（去重同步）
    var pop = null, triggerEl = null, ctrl = null, mountBox = null;
    var hiddenNative = null;
    var mountedInDom = false;
    var ivMount = null;
    var destroyedTimers = [];
    var listeners = [];
    var lastModelSig = null, lastEmptyProbeAt = 0;

    var nativeAuto = (!opts.gears && !useInline && !!opts.trigger);
    var itemSelector = opts.popoverItemSelector || 'button[role="radio"]';
    var valueAttr = opts.valueAttr || 'value';
    var skipValues = opts.skipValues || ['default'];
    var hideNative = opts.hideNative !== false && !useInline;
    var position = opts.position === 'below' ? 'below' : 'above';
    var triggerTitle = opts.triggerTitle || '神思';
    var onChangeCb = typeof opts.onChange === 'function' ? opts.onChange : null;
    var onApplyCb = typeof opts.onApply === 'function' ? opts.onApply : null;

    function addListener(target, evName, fn, useCap) {
      target.addEventListener(evName, fn, useCap);
      listeners.push([target, evName, fn, useCap]);
    }

    // ---------- 布局映射（固定五名 + 按位置对号 + 6档以上抽中间） ----------
    function applyGearLayout() {
      if (!GEARS.length) return;
      var nRaw = GEARS.length;
      var map = [];
      if (nRaw >= 5) map = pickFiveIndices(nRaw);
      else { for (var m = 0; m < nRaw; m++) map.push(m); }
      if (nRaw === 1) map = [0, 0];
      LAYOUT_MAP = map.length >= 2 ? map : [0, 1];
      NATIVE_VALS = LAYOUT_MAP.map(function (gi) { return GEARS[gi] ? GEARS[gi].value : undefined; });
      var n = LAYOUT_MAP.length;
      if (n === 2) LABELS = ['低', '高'];
      else if (n === 3) LABELS = ['低', '中', '高'];
      else if (n === 4) LABELS = ['关', '低', '中', '高'];
      else LABELS = ['关', '低', '中', '高', '极'];
      POEMS = LABELS.map(function (l) { return POEM_BY_LABEL[l]; });
      SEALS = LABELS.slice();
      if (ctrl && ctrl.setLabels) {
        var sig = LABELS.join('|') + '#' + NATIVE_VALS.map(String).join(',') + '#' + LAYOUT_MAP.join(',');
        if (sig !== lastLayoutSig) { lastLayoutSig = sig; ctrl.setLabels(LABELS, POEMS, SEALS); }
      }
      currentLevel = clamp(currentLevel, 0, LABELS.length - 1);
      updateCurPill();
    }

    function updateCurPill() {
      if (!triggerEl) return;
      var curEl = triggerEl.querySelector('.guad-cur');
      if (curEl && curEl.textContent !== (LABELS[currentLevel] || '')) curEl.textContent = LABELS[currentLevel] || '';
    }

    function valueToLevel(val) {
      if (val === undefined || val === null) return -1;
      var s = String(val).toLowerCase();
      for (var i = 0; i < NATIVE_VALS.length; i++) {
        if (NATIVE_VALS[i] !== undefined && String(NATIVE_VALS[i]).toLowerCase() === s) return i;
      }
      // 不在映射中的值（如被抽掉的水档）：按它在 GEARS 中的下标就近映射
      for (var j = 0; j < VALUES.length; j++) {
        if (String(VALUES[j]).toLowerCase() === s) {
          var best = 0, bestD = 1e9;
          for (var k = 0; k < LAYOUT_MAP.length; k++) {
            var d = Math.abs(LAYOUT_MAP[k] - j) - k * 0.01;
            if (d < bestD) { bestD = d; best = k; }
          }
          return best;
        }
      }
      return -1;
    }

    // 若用户传的 initialValue 是被抽掉的中间水档，取最近代表格
    function setValueInternal(val, forceCtrl) {
      var idx = valueToLevel(val);
      if (idx < 0) return false;
      var changed = (idx !== currentLevel);
      currentLevel = idx;
      updateCurPill();
      if (ctrl && (forceCtrl || changed || !ctrl.__synced)) { ctrl.setLevel(idx); ctrl.__synced = true; }
      return true;
    }

    // ---------- 原生 DOM 模式辅助 ----------
    function findNativeBtn() {
      if (useInline) return null;
      var b = resolveEl(opts.trigger);
      if (!b) return null;
      if (b.dataset && b.dataset.guadBound === '1') return b;
      if (hideNative && b.classList.contains('guad-hide-native')) return b;
      return b;
    }

    function findRadios() {
      return Array.prototype.filter.call(document.querySelectorAll(itemSelector), function (el) {
        if (el.disabled || el.getAttribute('aria-disabled') === 'true') return false;
        var r = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
        var inPop = el.closest && (el.closest('[data-radix-popper-content-wrapper]') || el.closest('[data-slot="popover-content"]') || el.closest('.guad-native-test-pop') || el.closest('[role="radiogroup"]'));
        return r ? (r.width > 0 || inPop) : true;
      });
    }

    function radioValue(r) {
      var v = r.getAttribute(valueAttr) || r.getAttribute('value') || r.getAttribute('data-value') || '';
      return String(v || '').trim();
    }

    function updateGearsFromRadios(radios) {
      var rawV = [], rawL = [];
      for (var i = 0; i < radios.length; i++) {
        var v = radioValue(radios[i]);
        var t = ((radios[i].innerText || radios[i].textContent || '').trim().split('\n')[0] || v).slice(0, 6);
        if (skipValues.indexOf(v) >= 0) continue;
        rawV.push(v); rawL.push(t);
      }
      if (!rawV.length) return;
      var cleanV = [], cleanL = [], seen = [];
      for (var u = 0; u < rawV.length; u++) {
        var key = rawV[u] || rawL[u];
        if (seen.indexOf(key) < 0) { seen.push(key); cleanV.push(rawV[u]); cleanL.push(rawL[u]); }
      }
      if (!cleanV.length) return;
      // 仅在真实值集合变化时更新，避免切模型未变时重建
      var vSig = cleanV.join('|');
      if (GEARS.length === cleanV.length && GEARS.map(function (g) { return g.value; }).join('|') === vSig) return;
      GEARS = cleanV.map(function (v, i) { return { value: v, label: cleanL[i] || v }; });
      VALUES = cleanV.slice();
      applyGearLayout();
      syncFromNative();
    }

    function checkedNativeValue() {
      var rs = findRadios();
      for (var i = 0; i < rs.length; i++) {
        if (rs[i].getAttribute('aria-checked') === 'true' || rs[i].getAttribute('data-state') === 'checked') {
          var v = radioValue(rs[i]);
          if (skipValues.indexOf(v) < 0) return v;
        }
      }
      return null;
    }

    function nativeTextOfBtn(b) {
      if (!b) return '';
      return (b.innerText || b.textContent || '').trim();
    }

    function syncFromNative() {
      if (destroyed || nativeAuto === false && !GEARS.length) return;
      var v = checkedNativeValue();
      if (v !== null && v !== undefined && v !== '') {
        lastNativeValue = v;
        setValueInternal(v);
        return;
      }
      // 弹窗关闭时原生 radio 可能卸载：读按钮文字兜底
      if (nativeAuto && hiddenNative) {
        var t = nativeTextOfBtn(hiddenNative);
        if (t && t.length <= 8) {
          var mapped = TEXT_VAL_MAP[t] || t;
          if (setValueInternal(mapped)) lastNativeValue = mapped;
        }
      }
    }

    // ---------- 安全探测与改档（纯 childList MutationObserver + 墙钟超时，杜绝死循环） ----------
    function probeNativeEfforts(cb) {
      if (destroyed || !nativeAuto) { if (cb) cb(false); return; }
      if (probing || applying) { destroyedTimers.push(setTimeout(function () { probeNativeEfforts(cb); }, 180)); return; }
      var b = findNativeBtn();
      if (!b) { if (cb) cb(false); return; }
      probing = true; applying = true;
      document.documentElement.classList.add('guad-hide-pop');
      var wasOpen = b.getAttribute('aria-expanded') === 'true';
      if (!wasOpen) { try { b.click(); } catch (e) {} }
      var startT = Date.now(), finished = false, iv = null, obs = null;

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
          document.documentElement.classList.remove('guad-hide-pop');
          probing = false; applying = false;
          if (!destroyed && cb) cb(true);
        }
        if (destroyed) { done(); return; }
        if (!wasOpen && b.getAttribute('aria-expanded') === 'true') {
          try { b.click(); } catch (e0) {}
          destroyedTimers.push(setTimeout(done, 120));
        } else done();
      }
      function check() {
        if (finished || destroyed) return false;
        var rs = findRadios();
        var vOk = rs.filter(function (r) { return skipValues.indexOf(radioValue(r)) < 0; });
        if (vOk.length >= 2) {
          updateGearsFromRadios(rs);
          destroyedTimers.push(setTimeout(finish, 25));
          return true;
        }
        return false;
      }
      try {
        obs = new MutationObserver(function () { check(); });
        obs.observe(document.body, { childList: true, subtree: true });
      } catch (e) {}
      iv = setInterval(function () {
        if (finished || destroyed) return;
        if (check()) return;
        if (Date.now() - startT > 3000) { finish(); return; }
        if (b.getAttribute('aria-expanded') !== 'true') { try { b.click(); } catch (e1) {} }
      }, 200);
      setTimeout(check, 40);
    }

    // 串行改档队列（快速连点只执行最新一次）
    var queuedVal = null, queueRunning = false, queueCbs = [];
    function applyEffortNative(nativeVal, done) {
      if (destroyed) return;
      if (!nativeAuto) { if (done) done(true); return; }
      if (probing) { destroyedTimers.push(setTimeout(function () { applyEffortNative(nativeVal, done); }, 160)); return; }
      queuedVal = nativeVal;
      if (done) queueCbs.push(done);
      if (queueRunning) return;
      queueRunning = true;
      function drain() {
        if (destroyed) { queueRunning = false; return; }
        var v = queuedVal; queuedVal = null;
        applyOnce(v, function (ok) {
          var cbs = queueCbs.splice(0);
          if (queuedVal !== null) drain();
          else queueRunning = false;
          for (var i = 0; i < cbs.length; i++) { try { cbs[i](ok); } catch (e) {} }
        });
      }
      drain();
    }

    function applyOnce(nativeVal, cb) {
      var b = findNativeBtn();
      if (!b) { if (cb) cb(false); return; }
      applying = true;
      document.documentElement.classList.add('guad-hide-pop');
      if (b.getAttribute('aria-expanded') !== 'true') { try { b.click(); } catch (e) {} }
      var startT = Date.now(), doneFlag = false, clicked = false, clickedEl = null, iv = null, obs = null;

      function findTargetRadio() {
        var rs = findRadios();
        for (var i = 0; i < rs.length; i++) {
          if (String(radioValue(rs[i])) === String(nativeVal)) return rs[i];
        }
        return null;
      }
      function cleanup() {
        if (iv) clearInterval(iv);
        if (obs) { try { obs.disconnect(); } catch (e) {} }
        iv = null; obs = null;
      }
      function finishOk() {
        if (doneFlag) return;
        doneFlag = true; cleanup();
        setTimeout(function () {
          if (b.getAttribute('aria-expanded') === 'true') document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
          setTimeout(function () {
            document.documentElement.classList.remove('guad-hide-pop');
            applying = false;
            if (cb) cb(true);
          }, 90);
        }, 50);
      }
      function finishFail() {
        if (doneFlag) return;
        doneFlag = true; cleanup();
        if (b.getAttribute('aria-expanded') === 'true') document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        setTimeout(function () {
          document.documentElement.classList.remove('guad-hide-pop');
          applying = false;
          if (cb) cb(false);
        }, 90);
      }
      function check() {
        if (doneFlag || destroyed) return false;
        var r = findTargetRadio();
        if (r) {
          if (!clicked) {
            clicked = true; clickedEl = r;
            try { updateGearsFromRadios(findRadios()); } catch (e) {}
            if (r.getAttribute('aria-checked') !== 'true') { try { r.click(); } catch (e2) {} }
            if (onApplyCb) { try { onApplyCb(nativeVal, r); } catch (e3) {} }
          }
          setTimeout(finishOk, 60);
          return true;
        }
        return false;
      }
      try {
        obs = new MutationObserver(function () { check(); });
        obs.observe(document.body, { childList: true, subtree: true });
      } catch (e) {}
      iv = setInterval(function () {
        if (doneFlag) return;
        if (check()) return;
        if (Date.now() - startT > 2800) { finishFail(); return; }
        if (b.getAttribute('aria-expanded') !== 'true') { try { b.click(); } catch (e0) {} }
      }, 200);
      setTimeout(check, 40);
    }

    // ---------- 浮层开关与定位 ----------
    function positionPop() {
      if (!pop || !triggerEl) return;
      pop.classList.add('guad-open');
      var r = triggerEl.getBoundingClientRect();
      var pr = pop.getBoundingClientRect();
      var left = clamp(r.right - pr.width, 12, Math.max(12, window.innerWidth - pr.width - 12));
      var top = r.top - pr.height - 10;
      if (position === 'below' || top < 12) {
        var belowTop = r.bottom + 8;
        top = (position === 'above' && top < 12 && belowTop + pr.height < window.innerHeight) ? belowTop : Math.min(window.innerHeight - pr.height - 12, position === 'below' ? belowTop : r.bottom + 8);
      }
      pop.style.left = left + 'px';
      pop.style.top = Math.max(8, top) + 'px';
    }

    function openPop() {
      if (!pop || pop.classList.contains('guad-open') || destroyed) return;
      syncFromNative();
      positionPop();
      if (ctrl) ctrl.setActive(true);
      if (nativeAuto) probeNativeEfforts(function () { if (pop.classList.contains('guad-open')) syncFromNative(); });
    }
    function closePop() {
      if (!pop || !pop.classList.contains('guad-open')) return;
      if (ctrl) ctrl.setActive(false);
      pop.classList.remove('guad-open');
    }

    // ---------- 创建组件 ----------
    var initialMountEl = null;
    if (useInline) {
      initialMountEl = resolveEl(opts.mount);
      if (!initialMountEl) throw new Error('[GuFengAdapter] 找不到 mount 容器: ' + opts.mount);
      mountBox = document.createElement('div');
      mountBox.style.width = '100%';
      initialMountEl.appendChild(mountBox);
      mountedInDom = true;
    } else {
      pop = document.createElement('div');
      pop.className = 'guad-pop';
      pop.id = 'guad-pop-' + myId;
      document.body.appendChild(pop);
      mountBox = document.createElement('div');
      mountBox.id = 'guad-box-' + myId;
      pop.appendChild(mountBox);

      triggerEl = document.createElement('button');
      triggerEl.type = 'button';
      triggerEl.className = 'guad-trigger';
      triggerEl.id = 'guad-trigger-' + myId;
      triggerEl.innerHTML = '<span class="guad-seal">思</span><span class="guad-title"></span><span class="guad-cur"></span>';
      triggerEl.querySelector('.guad-title').textContent = triggerTitle;
      triggerEl.addEventListener('click', function (e) {
        e.stopPropagation();
        if (pop.classList.contains('guad-open')) closePop(); else openPop();
      });
      addListener(document, 'pointerdown', function (e) {
        if (!pop.classList.contains('guad-open')) return;
        if (!pop.contains(e.target) && !triggerEl.contains(e.target)) closePop();
      }, true);
      addListener(document, 'keydown', function (e) {
        if (e.key === 'Escape' && pop.classList.contains('guad-open') && !applying && !probing) closePop();
      }, false);
    }

    // 初始档位集合
    var initNorm = null;
    if (opts.gears) {
      initNorm = normalizeGears(opts.gears, opts.values);
      GEARS = initNorm.gears.map(function (g, i) { return { value: initNorm.values[i], label: g }; });
      VALUES = initNorm.values.slice();
      // 注意：非 nativeAuto 时 GEARS[i].value 存的就是对外抛出的 value（方便统一走 valueToLevel）
      applyGearLayout();
      var initVal = opts.initialValue !== undefined ? opts.initialValue : VALUES[Math.min(1, VALUES.length - 1)];
      if (opts.initialIndex !== undefined) {
        currentLevel = clamp(opts.initialIndex, 0, LABELS.length - 1);
      } else if (!setValueInternal(initVal)) {
        currentLevel = clamp(opts.initialIndex || 0, 0, LABELS.length - 1);
      }
    } else {
      // 原生自动模式：初始先给保守默认，探测成功后立即重排
      GEARS = [];
      applyGearLayout();
      currentLevel = opts.initialIndex !== undefined ? clamp(opts.initialIndex, 0, 3) : 0;
      POEMS = LABELS.map(function (l) { return POEM_BY_LABEL[l] || '流云出岫'; });
    }

    ctrl = libApi.mount({
      container: mountBox,
      initialLevel: currentLevel,
      labels: LABELS,
      poems: POEMS,
      seals: SEALS,
      onChange: function (posIdx) {
        if (destroyed) return;
        posIdx = clamp(parseInt(posIdx, 10) || 0, 0, NATIVE_VALS.length - 1);
        currentLevel = posIdx;
        updateCurPill();
        if (ctrl) { ctrl.setLevel(posIdx); ctrl.__synced = true; }
        var nativeVal = NATIVE_VALS[posIdx];
        var label = LABELS[posIdx];
        var nativeIdx = LAYOUT_MAP[posIdx];

        if (nativeAuto) {
          applyEffortNative(nativeVal, function (ok) {
            if (!ok) { syncFromNative(); return; }
            lastNativeValue = nativeVal;
            syncFromNative();
            if (onChangeCb) { try { onChangeCb(nativeVal, { index: posIdx, label: label, nativeIndex: nativeIdx }); } catch (e) {} }
          });
        } else {
          lastNativeValue = nativeVal;
          if (onChangeCb) { try { onChangeCb(nativeVal, { index: posIdx, label: label, nativeIndex: nativeIdx }); } catch (e) {} }
        }
      }
    });

    // 原生按钮接管放置与挂载循环
    function placeTrigger() {
      if (useInline || destroyed) return;
      var b = findNativeBtn();
      if (!b) {
        if (triggerEl.style.display !== 'none') triggerEl.style.display = 'none';
        closePop();
        return;
      }
      if (triggerEl.style.display !== 'inline-flex') triggerEl.style.display = 'inline-flex';
      if (hideNative) {
        b.classList.add('guad-hide-native');
        hiddenNative = b;
      }
      if (triggerEl.parentNode !== b.parentNode || triggerEl.previousElementSibling !== b) {
        if (b.parentNode) b.parentNode.insertBefore(triggerEl, b.nextSibling);
      }
    }

    var externalGetters = opts.getCurrent || null;
    function modelSig(b) {
      if (!b || !b.parentElement) return '';
      var scope = b.parentElement.parentElement || b.parentElement;
      var parts = [];
      var btns = scope.querySelectorAll('button');
      for (var i = 0; i < btns.length; i++) {
        var x = btns[i];
        if (x === b || x === triggerEl || x.classList.contains('guad-trigger')) continue;
        if (x.classList && x.classList.contains('cs-native-effort-hidden')) continue;
        var t = (x.textContent || '').trim();
        if (t && t.length <= 50) parts.push(t);
      }
      return parts.join('|');
    }

    function mountTick() {
      if (destroyed) return;
      if (useInline) {
        if (ctrl) ctrl.setActive(document.visibilityState !== 'hidden');
        return;
      }
      placeTrigger();
      if (nativeAuto) {
        var b = findNativeBtn();
        if (b) {
          var ms = modelSig(b);
          if (lastModelSig !== null && ms !== lastModelSig && !probing && !applying) {
            lastModelSig = ms;
            probeNativeEfforts(function () { syncFromNative(); });
          } else if (lastModelSig === null && ms) {
            lastModelSig = ms;
          }
          if (!GEARS.length && !probing && !applying && Date.now() - lastEmptyProbeAt > 3500) {
            lastEmptyProbeAt = Date.now();
            probeNativeEfforts(function () { syncFromNative(); });
          }
        }
      }
      if (!applying && !probing) {
        if (typeof externalGetters === 'function') {
          var v = externalGetters();
          setValueInternal(v);
        } else if (!pop.classList.contains('guad-open')) {
          syncFromNative();
        }
      }
    }

    // 内嵌模式：若初始给了值，确保初始 setLevel 生效并开动画
    if (useInline) {
      ctrl.setLevel(currentLevel); ctrl.__synced = true;
      updateCurPill();
      ctrl.setActive(true);
    } else {
      placeTrigger();
      if (!opts.gears && nativeAuto) probeNativeEfforts(function () { syncFromNative(); });
      else if (opts.gears && opts.initialValue !== undefined) setValueInternal(opts.initialValue, true);
      ctrl.setLevel(currentLevel); ctrl.__synced = true;
      updateCurPill();
      if (nativeAuto) {
        ivMount = setInterval(mountTick, 1200);
      }
    }

    var api = {
      open: function () { if (!useInline) openPop(); },
      close: function () { if (!useInline) closePop(); },
      setGears: function (gears, values, currentValue) {
        if (destroyed || !gears) return;
        var norm = normalizeGears(gears, values);
        GEARS = norm.gears.map(function (g, i) { return { value: norm.values[i], label: g }; });
        VALUES = norm.values.slice();
        currentLevel = 0;
        applyGearLayout();
        if (currentValue !== undefined && currentValue !== null) setValueInternal(currentValue, true);
        else { ctrl.setLevel(currentLevel); ctrl.__synced = true; updateCurPill(); }
      },
      setValue: function (v) { if (!destroyed) setValueInternal(v); },
      getState: function () {
        return {
          gears: GEARS.map(function (g) { return g.value; }),
          labels: LABELS.slice(),
          nativeVals: NATIVE_VALS.slice(),
          layoutMap: LAYOUT_MAP.slice(),
          level: currentLevel,
          label: LABELS[currentLevel] || '',
          value: NATIVE_VALS[currentLevel],
          popOpen: !!(pop && pop.classList.contains('guad-open'))
        };
      },
      destroy: function () {
        if (destroyed) return;
        destroyed = true;
        if (ivMount) clearInterval(ivMount);
        ivMount = null;
        destroyedTimers.forEach(function (t) { clearTimeout(t); });
        destroyedTimers = [];
        listeners.forEach(function (l) { l[0].removeEventListener(l[1], l[2], l[3]); });
        listeners = [];
        if (ctrl) { try { ctrl.destroy(); } catch (e) {} ctrl = null; }
        if (triggerEl && triggerEl.parentNode) triggerEl.parentNode.removeChild(triggerEl);
        if (pop && pop.parentNode) pop.parentNode.removeChild(pop);
        if (mountBox && mountBox.parentNode) mountBox.parentNode.removeChild(mountBox);
        if (hiddenNative) { hiddenNative.classList.remove('guad-hide-native'); hiddenNative = null; }
        document.documentElement.classList.remove('guad-hide-pop');
        liveCount--;
        removeStyleIfIdle();
      }
    };

    return api;
  }

  var API = { attach: attach, pickFiveIndices: pickFiveIndices };
  if (typeof window !== 'undefined') window[SCRIPT_API] = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})();


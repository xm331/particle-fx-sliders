(function () {
  if (!document.body || !document.head) return 'no-body';
  if (window.__csGuFengBridge && document.getElementById('cs-effort-trigger') && document.contains(document.getElementById('cs-effort-trigger'))) {
    return 'already-gufeng';
  }

  // Clean up any previous bridge instances (v4 flame or earlier)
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
  var GEARS = [];            // 当前模型真实支持的全部思考档 [{value, label, seal, poem}]（已剔除 default）
  var SLOT_GEAR = [0, 1, 2, 3]; // 滑杆 4 个物理槽位各对应 GEARS 的第几档
  var OCCUPIED_SLOTS = [0, 1, 2, 3]; // 哪些物理槽位显示刻度文字（2档=[0,3]，3档=[0,1,3]）
  var TEXT_TO_VAL = { '关闭': 'none', '不思考': 'none', '关': 'none', '默认': 'default', '低': 'low', '中': 'medium', '高': 'high', '最大': 'max', '自动': 'auto', '思考': 'auto', '最小': 'minimal', '极低': 'minimal', '极高': 'xhigh', '超高': 'xhigh' };

  var VAL_LABEL = { 'none': '关', 'minimal': '最小', 'low': '低', 'medium': '中', 'high': '高', 'xhigh': '极高', 'max': '最大', 'auto': '自动' };
  var VAL_SEAL = { 'none': '关', 'minimal': '微', 'low': '低', 'medium': '中', 'high': '高', 'xhigh': '极', 'max': '极', 'auto': '思' };
  var VAL_POEM = { 'none': '止水无波', 'minimal': '风起青萍', 'low': '微岚初起', 'medium': '流云出岫', 'high': '气象万千', 'xhigh': '星河入画', 'max': '登峰造极', 'auto': '顺其自然' };

  function makeGear(val, nativeText) {
    var label = VAL_LABEL[val] || (nativeText && nativeText.length <= 4 ? nativeText : val);
    if (val === 'none') label = '关';
    return {
      value: val,
      label: label,
      seal: VAL_SEAL[val] || label.slice(0, 1),
      poem: VAL_POEM[val] || '气象万千'
    };
  }
  var currentLevel = 1;
  var ctrl = null;

  // Find native effort trigger button anchored to the currently visible composer toolbar
  function findNativeBtn() {
    var cands = Array.from(document.querySelectorAll('button[data-ui~="part:popover-trigger"]'));
    var best = null, bestScore = -1;
    for (var i = 0; i < cands.length; i++) {
      var b = cands[i];
      if (b.id === 'cs-effort-trigger' || (b.closest && b.closest('#cs-effort-pop'))) continue;
      var t = (b.innerText || '').trim();
      if (['默认', '关闭', '不思考', '关', '低', '中', '高', '最大', '最小', '极低', '极高', '超高', '自动', '思考'].indexOf(t) < 0) continue;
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
    if (b.getAttribute('aria-expanded') !== 'true') b.click();
    var tries = 0;
    var iv = setInterval(function () {
      tries++;
      var rootEl = b.getAttribute('aria-controls') ? document.getElementById(b.getAttribute('aria-controls')) : null;
      var scope = (rootEl && b.getAttribute('aria-expanded') === 'true') ? rootEl : null;
      var radio = scope ? scope.querySelector('button[role="radio"][value="' + nativeVal + '"]') : null;
      if (!radio) {
        radio = document.querySelector('[data-radix-popper-content-wrapper] button[role="radio"][value="' + nativeVal + '"], [data-slot="popover-content"][data-state="open"] button[role="radio"][value="' + nativeVal + '"]');
      }
      if (radio) {
        try {
          var allR = document.querySelectorAll('[data-radix-popper-content-wrapper] button[role="radio"], [data-slot="popover-content"][data-state="open"] button[role="radio"]');
          if (allR.length) updateLabelSet(Array.from(allR).map(function (r) { return r.getAttribute('value'); }).filter(Boolean));
        } catch (e) {}
        if (radio.getAttribute('aria-checked') !== 'true') radio.click();
        clearInterval(iv);
        setTimeout(function () {
          if (b.getAttribute('aria-expanded') === 'true') {
            document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
          }
          setTimeout(function () {
            document.documentElement.classList.remove('cs-hide-pop');
            applying = false;
            if (cb) cb(true);
          }, 120);
        }, 80);
      } else if (tries > 35) {
        clearInterval(iv);
        if (b.getAttribute('aria-expanded') === 'true') {
          document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        }
        setTimeout(function () {
          document.documentElement.classList.remove('cs-hide-pop');
          applying = false;
          if (cb) cb(false);
        }, 120);
      }
    }, 20);
  }

  var queuedVal = null;
  var queueRunning = false;
  function applyEffortNative(nativeVal, done) {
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
  var queueDoneCallbacks = [];

  function shortTextOf(radioEl) {
    var raw = (radioEl.innerText || radioEl.textContent || '').trim();
    var line = raw.split('\n')[0].trim();
    if (line.length > 4) line = line.slice(0, 4);
    return line;
  }

  function applyGearLayout() {
    // 计算 4 个物理槽位到 GEARS 的映射
    var n = GEARS.length;
    if (n === 0) { NATIVE_VALS = ['none', 'low', 'medium', 'high']; LABELS = ['关', '低', '中', '高']; SEALS = LABELS.slice(); POEMS = ['止水无波', '微岚初起', '流云出岫', '气象万千']; return; }
    if (n === 1) {
      SLOT_GEAR = [0, 0, 0, 0]; OCCUPIED_SLOTS = [0];
    } else if (n === 2) {
      SLOT_GEAR = [0, 0, 1, 1]; OCCUPIED_SLOTS = [0, 3];
    } else if (n === 3) {
      SLOT_GEAR = [0, 1, 1, 2]; OCCUPIED_SLOTS = [0, 1, 3];
    } else if (n === 4) {
      SLOT_GEAR = [0, 1, 2, 3]; OCCUPIED_SLOTS = [0, 1, 2, 3];
    } else {
      // 5 档及以上（在 Claude 的小火箭版组件接入前的过渡方案：均匀映射到 4 格，保证最高档也能直接拉到）
      SLOT_GEAR = [0, Math.round((n - 1) / 3), Math.round(2 * (n - 1) / 3), n - 1];
      OCCUPIED_SLOTS = [0, 1, 2, 3];
    }
    NATIVE_VALS = SLOT_GEAR.map(function (g) { return GEARS[g].value; });
    LABELS = SLOT_GEAR.map(function (g) { return GEARS[g].label; });
    SEALS = SLOT_GEAR.map(function (g) { return GEARS[g].seal; });
    POEMS = SLOT_GEAR.map(function (g) { return GEARS[g].poem; });
    if (ctrl && ctrl.setLabels) ctrl.setLabels(LABELS, POEMS, SEALS);

    // 摆放刻度文字（隐藏的槽位不显示文字，避免 2 档 / 3 档模型出现重复刻度）
    var labels = document.querySelectorAll('#cs-effort-pop .gs-label');
    for (var i = 0; i < labels.length && i < 4; i++) {
      if (OCCUPIED_SLOTS.indexOf(i) >= 0) {
        labels[i].style.display = '';
        labels[i].textContent = LABELS[i];
      } else {
        labels[i].style.display = 'none';
      }
    }
    window.__CS_EFFORT_GEARS__ = GEARS.map(function (g) { return { value: g.value, label: g.label }; });
  }

  function canonicalSlotForGear(gIdx) {
    for (var i = 0; i < OCCUPIED_SLOTS.length; i++) {
      var sl = OCCUPIED_SLOTS[i];
      if (SLOT_GEAR[sl] === gIdx) return sl;
    }
    return 0;
  }

  function updateLabelSet(vals, nativeLabels) {
    var raw = (vals || []).filter(function (v) { return !!v; });
    var clean = raw.filter(function (v) { return v !== 'default'; });
    if (!clean.length) clean = raw.slice();
    if (!clean.length) return;
    var items = clean.map(function (v, idx) {
      var rawIdx = raw.indexOf(v);
      var nt = nativeLabels && rawIdx >= 0 ? nativeLabels[rawIdx] : null;
      return makeGear(v, nt);
    });
    var sig = items.map(function (g) { return g.value + ':' + g.label; }).join('|');
    var prevSig = GEARS.map(function (g) { return g.value + ':' + g.label; }).join('|');
    GEARS = items;
    applyGearLayout();
  }

  var probing = false;
  function probeNativeEfforts(cb) {
    if (probing) { if (cb) cb(); return; }
    var b = findNativeBtn();
    if (!b) { if (cb) cb(); return; }
    probing = true;
    applying = true;
    document.documentElement.classList.add('cs-hide-pop');
    var wasOpen = b.getAttribute('aria-expanded') === 'true';
    if (!wasOpen) b.click();
    var tries = 0, vals = null, texts = null;
    var iv = setInterval(function () {
      tries++;
      var radios = document.querySelectorAll('[data-radix-popper-content-wrapper] button[role="radio"], [data-slot="popover-content"][data-state="open"] button[role="radio"]');
      if (radios.length >= 2) {
        vals = Array.from(radios).map(function (r) { return r.getAttribute('value'); }).filter(Boolean);
        texts = Array.from(radios).map(function (r) { return shortTextOf(r); });
        clearInterval(iv);
        finish();
      } else if (tries > 25) {
        clearInterval(iv);
        finish();
      }
    }, 20);
    function finish() {
      function done() {
        document.documentElement.classList.remove('cs-hide-pop');
        probing = false;
        applying = false;
        if (vals && vals.length) updateLabelSet(vals, texts);
        if (cb) cb();
      }
      if (!wasOpen && b.getAttribute('aria-expanded') === 'true') {
        b.click();
        setTimeout(done, 120);
      } else done();
    }
  }

  // Trigger pill + popover container
  var trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.id = 'cs-effort-trigger';
  trigger.className = 'cs-effort-trigger';
  trigger.title = '思考强度（古风香篆滑杆）';
  trigger.innerHTML = '<span class="gs-seal-mini">思</span><span>神思</span><span class="cs-eff-cur">低</span>';

  var pop = document.createElement('div');
  pop.id = 'cs-effort-pop';
  document.body.appendChild(pop);
  var mountBox = document.createElement('div');
  mountBox.id = 'cs-gufeng-mount';
  pop.appendChild(mountBox);

  function syncFromNative() {
    var b = findNativeBtn();
    var slot = Math.max(0, Math.min(3, SLOT_GEAR.indexOf(currentGearOfSlot(currentLevel))));
    if (b) {
      var t = (b.innerText || '').trim();
      var nv = TEXT_TO_VAL[t];
      if (!nv) {
        // 反查 GEARS 标签
        for (var k = 0; k < GEARS.length; k++) if (GEARS[k].label === t) nv = GEARS[k].value;
      }
      if (nv) {
        var gIdx = -1;
        for (var j = 0; j < GEARS.length; j++) if (GEARS[j].value === nv) { gIdx = j; break; }
        if (gIdx < 0 && (nv === 'default')) gIdx = -1;
        if (gIdx >= 0) slot = canonicalSlotForGear(gIdx);
      }
    }
    currentLevel = slot;
    var curEl = trigger.querySelector('.cs-eff-cur');
    if (curEl) curEl.textContent = LABELS[slot];
    if (ctrl) ctrl.setLevel(slot);
  }

  function currentGearOfSlot(slot) {
    return GEARS.length ? SLOT_GEAR[Math.max(0, Math.min(3, slot))] : 0;
  }

  ctrl = window.GuFengEffortSlider.mount({
    container: mountBox,
    initialLevel: currentLevel,
    onChange: function (slot) {
      slot = Math.max(0, Math.min(3, parseInt(slot, 10) || 0));
      var gIdx = currentGearOfSlot(slot);
      var canonSlot = canonicalSlotForGear(gIdx);
      currentLevel = canonSlot;
      var curEl = trigger.querySelector('.cs-eff-cur');
      if (curEl) curEl.textContent = LABELS[canonSlot];
      if (ctrl) ctrl.setLevel(canonSlot);
      var targetVal = NATIVE_VALS[slot];
      applyEffortNative(targetVal, function () {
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

  var lastModelSig = null;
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
      if (['默认', '关闭', '不思考', '关', '低', '中', '高', '最大', '最小', '极低', '极高', '超高', '自动', '思考'].indexOf(t) >= 0) continue;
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
    var nv0 = TEXT_TO_VAL[t0];
    var idx0 = nv0 ? NATIVE_VALS.indexOf(nv0) : -1;
    if (idx0 >= 0) { currentLevel = idx0; ctrl.setLevel(currentLevel); syncFromNative(); }
  }
  mount();
  applyGearLayout();
  probeNativeEfforts(function () { syncFromNative(); });
  window.__csGuFengIv = setInterval(mount, 1200);
  return 'gufeng-mounted';
})()

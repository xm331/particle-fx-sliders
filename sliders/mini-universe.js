/**
 * ============================================================================
 * 微型宇宙 · 液态白玉珠滑杆 × 黑洞 Pro Max —— 四档交互卡片（通用嵌入版 v4.0.0）
 * 原名：微型宇宙交互组件 V4 · 120分考官版（Gemini 原版）
 * 保留内容：液态玻璃卡片、棱镜流光边框、白玉珠 Squash & Stretch 速度拉伸、十字星芒、
 *           彗尾星尘、标签游标、点左上角小火箭切换 3D 引力透镜黑洞（卡冈图雅吸积盘/
 *           多普勒集束/光子环/变形宽银幕炫光/90 颗旋进粒子）全部 1:1 原样保留。
 * 依赖：零依赖、零框架、零 CDN。单文件即可嵌入任何网页 / H5 / Electron / WebView2 /
 *       浏览器插件 / React / Vue / 任何支持 HTML+JS 的宿主软件。
 * ----------------------------------------------------------------------------
 * 【一、最快上手（普通网页直接抄）】
 *   1. 把本文件复制到你的项目目录（例如 js/mini-universe.js）。
 *   2. 放一个容器（组件固定尺寸 292px × 174px，容器宽度建议 >= 300px）：
 *        <div id="universe-box"></div>
 *   3. 引入并挂载：
 *        <script src="./js/mini-universe.js"></script>
 *        <script>
 *          const ctrl = window.FXSliders.Universe.mount({
 *            container: document.getElementById('universe-box'), // 也可直接传 '#universe-box'
 *            initialLevel: 1,          // 初始档位 0..3，对应默认 Light / Mid / High / Pro（默认 1）
 *            onChange: (level, name) => { // 用户拖动珠子 / 点底部文字 / 键盘方向键时回调
 *              console.log('档位:', level, '名称:', name);
 *              // 例如映射到模型思考参数：['low','medium','high','xhigh'][level]（按你的后端来）
 *            },
 *            onModeChange: (isBlackHole) => { // 可选：用户点左上角小火箭切换黑洞模式时触发
 *              console.log('黑洞模式:', isBlackHole);
 *            }
 *          });
 *          ctrl.setActive(true);  // ★关键★ 常驻在页面里请调 true 启动动画；挂载后默认暂停（静止画面已渲染好）
 *        </script>
 *
 * 【二、放在弹窗 / 抽屉 / 浮层里（省电省显卡）】
 *   - 弹窗打开并显示后：ctrl.setActive(true)
 *   - 弹窗关闭 / 隐藏后：ctrl.setActive(false)  —— 同时停掉白玉珠 rAF、黑洞 rAF 和 CSS 边框旋转动画
 *   - 彻底移除组件：  ctrl.destroy()            —— 解绑所有事件、清定时器、释放 WebGL、移除 DOM 与共享样式
 *
 * 【三、挂载参数 mount(options) 说明】
 *   options.container   : HTMLElement 或 CSS 选择器字符串（必填）
 *   options.initialLevel: 0|1|2|3（可选，默认 1，即 Mid）
 *   options.onChange    : function(level, name)（可选，仅用户交互触发；setLevel 不会触发，避免死循环）
 *   options.onModeChange: function(isBlackHole)（可选，点火箭切换黑洞/滑杆模式时触发）
 *   options.labels      : [string,string,string,string]（可选，默认 ['Light','Mid','High','Pro']）
 *   options.caption     : string（可选，右上角普通模式小标题，默认 '思考强度'）
 *   options.bhLabel     : string（可选，黑洞模式胶囊文字，默认 'Pro Max'）
 *   options.bhCaption   : string（可选，黑洞模式小标题，默认 '宇宙核心'）
 *   options.blackHoleMode: boolean（可选，初始是否直接以黑洞模式展示，默认 false）
 *
 * 【四、返回值 ctrl 方法】
 *   ctrl.setLevel(level)        : 外部同步档位（只改视觉和胶囊文字，绝不触发 onChange）。
 *   ctrl.getLevel()             : 获取当前档位 0..3（另有别名 getIndex()）。
 *   ctrl.setActive(bool)        : 启动/暂停整个卡片（弹窗开关必调）。
 *   ctrl.setBlackHoleMode(bool) : 程序化切换「白玉珠滑杆」/「黑洞」视觉模式（等同点左上角火箭）。
 *   ctrl.isBlackHoleMode()      : 返回当前是否处于黑洞模式。
 *   ctrl.destroy()              : 销毁并清理全部资源（重复调用安全）。
 *   ctrl.el                     : 卡片根 DOM 节点（.mu-card，方便外层排版定位）。
 *
 * 【五、通用性设计说明（给接入方 AI 看的）】
 *   - 不修改 document.body 的 class、不修改 document.documentElement(:root) 的 CSS 变量；
 *     所有主题变量 --accent-rgb / --accent-end-rgb / --ambient-pos 均只写在卡片自身元素上。
 *   - 不依赖任何固定 DOM id（内部查询全部限定在卡片内部），同页可同时挂载多个实例互不干扰。
 *   - 组件不会自动挂载到 body；必须在调用 mount 时页面容器已可见/已插入 DOM。
 *   - 若设备不支持 WebGL，黑洞模块自动退化为 Canvas 2D 绘制的旋涡黑洞，不会报错崩溃。
 * ============================================================================
 */
(function () {
  "use strict";

  var STYLE_ID = "fx-mini-universe-style";
  var instances = 0;
  var liveCount = 0;

  var CSS = [
    "    @property --rim-angle {",
    "      syntax: \"<angle>\";",
    "      inherits: false;",
    "      initial-value: 0deg;",
    "    }",
    "",
    "",
    "    /* 通用嵌入作用域重置：只作用于组件内部，不污染宿主页面的全局样式 */",
    "    .mu-card {",
    "      --font-ui: -apple-system, BlinkMacSystemFont, \"SF Pro Display\", \"SF Pro Text\", \"PingFang SC\", \"Hiragino Sans GB\", \"Helvetica Neue\", Arial, sans-serif;",
    "      --accent-rgb: 92, 110, 250;",
    "      --accent-end-rgb: 146, 116, 255;",
    "      --ambient-pos: 42%;",
    "      font-family: var(--font-ui);",
    "    }",
    "    .mu-card, .mu-card *, .mu-card *::before, .mu-card *::after {",
    "      box-sizing: border-box;",
    "      -webkit-tap-highlight-color: transparent;",
    "      user-select: none;",
    "      -webkit-user-select: none;",
    "    }",
    "    /* 弹窗关闭 / 非激活态暂停 CSS 关键帧动画（不影响静止画面外观） */",
    "    .mu-card.mu-paused::before,",
    "    .mu-card.mu-paused *,",
    "    .mu-card.mu-paused *::before,",
    "    .mu-card.mu-paused *::after {",
    "      animation-play-state: paused !important;",
    "    }",
    "    /* =====================================================================",
    "       1. 核心悬浮组件：严格固定 292px × 174px 外框 + 棱镜流动边缘光环",
    "       ===================================================================== */",
    "    .mu-card {",
    "      position: relative;",
    "      width: 292px;",
    "      height: 174px;",
    "      min-width: 292px;",
    "      max-width: 292px;",
    "      min-height: 174px;",
    "      max-height: 174px;",
    "      border-radius: 26px;",
    "      overflow: hidden;",
    "      isolation: isolate;",
    "      box-sizing: border-box;",
    "      border: 1px solid rgba(255, 255, 255, 0.86);",
    "      background:",
    "        radial-gradient(92% 96% at var(--ambient-pos) 78%, rgba(var(--accent-rgb), 0.14) 0%, rgba(255, 255, 255, 0) 64%),",
    "        linear-gradient(158deg, rgba(255, 255, 255, 0.88) 0%, rgba(238, 243, 255, 0.72) 100%);",
    "      backdrop-filter: blur(30px) saturate(190%);",
    "      -webkit-backdrop-filter: blur(30px) saturate(190%);",
    "      box-shadow:",
    "        0 24px 52px -14px rgba(34, 48, 98, 0.24),",
    "        0 8px 22px -6px rgba(var(--accent-rgb), 0.18),",
    "        inset 0 1px 0 rgba(255, 255, 255, 0.98),",
    "        inset 0 -1px 0 rgba(120, 138, 198, 0.18);",
    "      transition:",
    "        border-color 0.5s cubic-bezier(0.22, 1, 0.36, 1),",
    "        box-shadow 0.55s cubic-bezier(0.22, 1, 0.36, 1);",
    "    }",
    "",
    "    /* 缓慢流动的玻璃边缘棱镜光环（不改变任何尺寸） */",
    "    .mu-card::before {",
    "      content: \"\";",
    "      position: absolute;",
    "      inset: 0;",
    "      border-radius: inherit;",
    "      padding: 1.25px;",
    "      pointer-events: none;",
    "      z-index: 6;",
    "      background: conic-gradient(",
    "        from var(--rim-angle),",
    "        rgba(255, 255, 255, 0.1) 0deg,",
    "        rgba(var(--accent-rgb), 0.42) 60deg,",
    "        rgba(255, 255, 255, 0.92) 120deg,",
    "        rgba(var(--accent-end-rgb), 0.48) 185deg,",
    "        rgba(255, 255, 255, 0.08) 260deg,",
    "        rgba(var(--accent-rgb), 0.3) 320deg,",
    "        rgba(255, 255, 255, 0.1) 360deg",
    "      );",
    "      -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);",
    "      -webkit-mask-composite: xor;",
    "      mask-composite: exclude;",
    "      opacity: 0.72;",
    "      animation: rimRotate 9s linear infinite;",
    "      transition: opacity 0.5s ease;",
    "    }",
    "",
    "    .mu-card.is-blackhole::before {",
    "      background: conic-gradient(",
    "        from var(--rim-angle),",
    "        rgba(255, 212, 136, 0.08) 0deg,",
    "        rgba(255, 178, 72, 0.68) 58deg,",
    "        rgba(255, 246, 224, 0.92) 110deg,",
    "        rgba(126, 146, 255, 0.62) 195deg,",
    "        rgba(10, 12, 24, 0.05) 265deg,",
    "        rgba(242, 152, 48, 0.48) 320deg,",
    "        rgba(255, 212, 136, 0.08) 360deg",
    "      );",
    "      opacity: 0.92;",
    "      animation-duration: 5.2s;",
    "    }",
    "",
    "    @keyframes rimRotate {",
    "      from { --rim-angle: 0deg; }",
    "      to   { --rim-angle: 360deg; }",
    "    }",
    "",
    "    .mu-card__night-bg {",
    "      position: absolute;",
    "      inset: 0;",
    "      border-radius: inherit;",
    "      pointer-events: none;",
    "      z-index: 0;",
    "      opacity: 0;",
    "      background:",
    "        radial-gradient(108% 92% at 50% 64%, rgba(250, 166, 56, 0.28) 0%, rgba(16, 18, 38, 0) 56%),",
    "        radial-gradient(90% 72% at 14% 12%, rgba(92, 114, 244, 0.3) 0%, rgba(7, 8, 15, 0) 60%),",
    "        linear-gradient(162deg, #080a16 0%, #04050c 55%, #020307 100%);",
    "      box-shadow:",
    "        inset 0 1px 0 rgba(255, 240, 206, 0.26),",
    "        inset 0 -1px 0 rgba(116, 122, 232, 0.26),",
    "        inset 0 0 26px rgba(0, 0, 0, 0.65);",
    "      transition: opacity 0.52s cubic-bezier(0.22, 1, 0.36, 1);",
    "    }",
    "",
    "    .mu-card__sheen {",
    "      position: absolute;",
    "      top: 0;",
    "      left: 16px;",
    "      right: 16px;",
    "      height: 1px;",
    "      pointer-events: none;",
    "      z-index: 4;",
    "      background: linear-gradient(90deg, rgba(255, 255, 255, 0) 0%, rgba(255, 255, 255, 0.98) 50%, rgba(255, 255, 255, 0) 100%);",
    "      transition: opacity 0.45s ease;",
    "    }",
    "",
    "    .mu-card.is-blackhole {",
    "      border-color: rgba(255, 214, 148, 0.24);",
    "      box-shadow:",
    "        0 28px 62px -10px rgba(4, 6, 18, 0.7),",
    "        0 12px 32px -6px rgba(246, 152, 42, 0.32),",
    "        0 0 0 1px rgba(255, 224, 168, 0.12),",
    "        inset 0 1px 0 rgba(255, 244, 218, 0.28),",
    "        inset 0 -1px 0 rgba(128, 122, 236, 0.24);",
    "    }",
    "",
    "    .mu-card.is-blackhole .mu-card__night-bg {",
    "      opacity: 1;",
    "    }",
    "",
    "    .mu-card.is-blackhole .mu-card__sheen {",
    "      opacity: 0.78;",
    "      background: linear-gradient(90deg, rgba(255, 232, 196, 0) 0%, rgba(255, 240, 210, 0.96) 50%, rgba(255, 232, 196, 0) 100%);",
    "    }",
    "",
    "    /* =====================================================================",
    "       2. 顶栏：小火箭切换按钮 + 当前档位标签",
    "       ===================================================================== */",
    "    .mu-header {",
    "      position: absolute;",
    "      top: 13px;",
    "      left: 15px;",
    "      right: 16px;",
    "      height: 30px;",
    "      display: flex;",
    "      align-items: center;",
    "      justify-content: space-between;",
    "      z-index: 5;",
    "    }",
    "",
    "    .mu-rocket-btn {",
    "      position: relative;",
    "      width: 30px;",
    "      height: 30px;",
    "      padding: 0;",
    "      border-radius: 11px;",
    "      border: 1px solid rgba(110, 128, 186, 0.26);",
    "      background: linear-gradient(155deg, rgba(255, 255, 255, 0.94), rgba(232, 238, 255, 0.78));",
    "      box-shadow:",
    "        0 3px 10px rgba(48, 66, 128, 0.15),",
    "        inset 0 1px 0 rgba(255, 255, 255, 0.98);",
    "      display: flex;",
    "      align-items: center;",
    "      justify-content: center;",
    "      cursor: pointer;",
    "      outline: none;",
    "      transition:",
    "        transform 0.26s cubic-bezier(0.34, 1.56, 0.64, 1),",
    "        background 0.42s cubic-bezier(0.22, 1, 0.36, 1),",
    "        border-color 0.42s cubic-bezier(0.22, 1, 0.36, 1),",
    "        box-shadow 0.42s cubic-bezier(0.22, 1, 0.36, 1);",
    "    }",
    "",
    "    .mu-rocket-btn:active {",
    "      transform: scale(0.88);",
    "    }",
    "",
    "    .mu-rocket-svg {",
    "      width: 16px;",
    "      height: 16px;",
    "      overflow: visible;",
    "      transition: transform 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);",
    "    }",
    "",
    "    .mu-rocket-body {",
    "      fill: #4b5ba8;",
    "      transition: fill 0.42s ease;",
    "    }",
    "",
    "    .mu-rocket-window {",
    "      fill: #f4f7ff;",
    "      transition: fill 0.42s ease;",
    "    }",
    "",
    "    .mu-rocket-flame {",
    "      fill: url(#rocketFlameGrad);",
    "      opacity: 0;",
    "      transform-origin: 6.5px 17.5px;",
    "      transform: scale(0.4);",
    "      transition: opacity 0.3s ease, transform 0.4s cubic-bezier(0.22, 1, 0.36, 1);",
    "    }",
    "",
    "    .mu-card.is-blackhole .mu-rocket-btn {",
    "      background: linear-gradient(150deg, rgba(72, 48, 24, 0.98), rgba(20, 18, 36, 0.98));",
    "      border-color: rgba(255, 210, 126, 0.72);",
    "      box-shadow:",
    "        0 0 24px rgba(250, 174, 64, 0.56),",
    "        0 4px 12px rgba(0, 0, 0, 0.52),",
    "        inset 0 1px 0 rgba(255, 240, 200, 0.54);",
    "    }",
    "",
    "    .mu-card.is-blackhole .mu-rocket-svg {",
    "      transform: translate(0.6px, -0.6px) rotate(-8deg);",
    "    }",
    "",
    "    .mu-card.is-blackhole .mu-rocket-body {",
    "      fill: #ffe2ac;",
    "    }",
    "",
    "    .mu-card.is-blackhole .mu-rocket-window {",
    "      fill: #241910;",
    "    }",
    "",
    "    .mu-card.is-blackhole .mu-rocket-flame {",
    "      opacity: 1;",
    "      transform: scale(1);",
    "      animation: rocketFlamePulse 0.28s ease-in-out infinite alternate;",
    "    }",
    "",
    "    @keyframes rocketFlamePulse {",
    "      from { transform: scale(0.84, 0.8); opacity: 0.82; }",
    "      to   { transform: scale(1.2, 1.36); opacity: 1; }",
    "    }",
    "",
    "    .mu-title-group {",
    "      display: flex;",
    "      align-items: center;",
    "      gap: 7px;",
    "    }",
    "",
    "    .mu-caption {",
    "      font-size: 11px;",
    "      font-weight: 500;",
    "      letter-spacing: 0.03em;",
    "      color: rgba(58, 70, 110, 0.58);",
    "      transition: color 0.45s ease;",
    "    }",
    "",
    "    .mu-card.is-blackhole .mu-caption {",
    "      color: rgba(236, 216, 184, 0.62);",
    "    }",
    "",
    "    .mu-mode-pill {",
    "      position: relative;",
    "      height: 22px;",
    "      padding: 0 9px;",
    "      border-radius: 999px;",
    "      display: inline-flex;",
    "      align-items: center;",
    "      gap: 5px;",
    "      background: rgba(var(--accent-rgb), 0.11);",
    "      border: 1px solid rgba(var(--accent-rgb), 0.24);",
    "      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.86);",
    "      transition:",
    "        background 0.45s ease,",
    "        border-color 0.45s ease,",
    "        box-shadow 0.45s ease;",
    "    }",
    "",
    "    .mu-mode-dot {",
    "      width: 5.5px;",
    "      height: 5.5px;",
    "      border-radius: 50%;",
    "      background: rgb(var(--accent-rgb));",
    "      box-shadow: 0 0 10px rgba(var(--accent-rgb), 0.92);",
    "      transition: background 0.42s ease, box-shadow 0.42s ease;",
    "    }",
    "",
    "    .mu-mode-label {",
    "      font-size: 12px;",
    "      font-weight: 680;",
    "      letter-spacing: 0.015em;",
    "      color: #202c58;",
    "      line-height: 1;",
    "      transition: opacity 0.18s ease, transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), color 0.42s ease;",
    "    }",
    "",
    "    .mu-mode-label.is-swap {",
    "      opacity: 0;",
    "      transform: translateY(-3px) scale(0.92);",
    "    }",
    "",
    "    .mu-card.is-blackhole .mu-mode-pill {",
    "      background: rgba(250, 188, 86, 0.18);",
    "      border-color: rgba(255, 218, 142, 0.5);",
    "      box-shadow:",
    "        0 0 20px rgba(248, 166, 56, 0.36),",
    "        inset 0 1px 0 rgba(255, 244, 210, 0.24);",
    "    }",
    "",
    "    .mu-card.is-blackhole .mu-mode-dot {",
    "      background: #ffd988;",
    "      box-shadow: 0 0 14px rgba(255, 218, 134, 1);",
    "      animation: promaxDotPulse 1.1s ease-in-out infinite;",
    "    }",
    "",
    "    .mu-card.is-blackhole .mu-mode-label {",
    "      background: linear-gradient(115deg, #fffaf0 0%, #ffd47e 48%, #f09c38 100%);",
    "      -webkit-background-clip: text;",
    "      background-clip: text;",
    "      color: transparent;",
    "      letter-spacing: 0.025em;",
    "    }",
    "",
    "    @keyframes promaxDotPulse {",
    "      0%, 100% { transform: scale(0.9); opacity: 0.82; }",
    "      50%      { transform: scale(1.36); opacity: 1; }",
    "    }",
    "",
    "    /* =====================================================================",
    "       3. 主视觉舞台：严格固定 256px × 100px，双层原地交叉形变",
    "       ===================================================================== */",
    "    .mu-stage {",
    "      position: absolute;",
    "      left: 18px;",
    "      top: 56px;",
    "      width: 256px;",
    "      height: 100px;",
    "      z-index: 3;",
    "    }",
    "",
    "    .mu-layer {",
    "      position: absolute;",
    "      inset: 0;",
    "      width: 256px;",
    "      height: 100px;",
    "      transition:",
    "        opacity 0.4s cubic-bezier(0.22, 1, 0.36, 1),",
    "        transform 0.52s cubic-bezier(0.22, 1, 0.36, 1),",
    "        filter 0.4s cubic-bezier(0.22, 1, 0.36, 1);",
    "      will-change: opacity, transform;",
    "    }",
    "",
    "    /* =====================================================================",
    "       4. 模块 A：液态珠宝滑杆（速度拉伸珠 + 十字星芒 + 游标滑条）",
    "       ===================================================================== */",
    "    .mu-slider-layer {",
    "      display: flex;",
    "      flex-direction: column;",
    "      justify-content: center;",
    "      gap: 11px;",
    "      padding: 0 2px;",
    "      opacity: 1;",
    "      transform: scale(1) translateY(0);",
    "      filter: blur(0px);",
    "      pointer-events: auto;",
    "    }",
    "",
    "    .mu-card.is-blackhole .mu-slider-layer {",
    "      opacity: 0;",
    "      transform: scale(0.84) translateY(4px);",
    "      filter: blur(8px);",
    "      pointer-events: none;",
    "    }",
    "",
    "    .jg-track-wrap {",
    "      position: relative;",
    "      width: 252px;",
    "      height: 46px;",
    "      display: flex;",
    "      align-items: center;",
    "      touch-action: none;",
    "      cursor: pointer;",
    "    }",
    "",
    "    .jg-spark-canvas {",
    "      position: absolute;",
    "      left: -12px;",
    "      top: -16px;",
    "      width: 276px;",
    "      height: 78px;",
    "      pointer-events: none;",
    "      z-index: 4;",
    "    }",
    "",
    "    /* 厚壁内凹水晶槽（32px 高，严丝合缝包裹 24px 液态白玉珠） */",
    "    .jg-track {",
    "      position: relative;",
    "      width: 100%;",
    "      height: 32px;",
    "      border-radius: 999px;",
    "      overflow: hidden;",
    "      z-index: 1;",
    "      background:",
    "        linear-gradient(180deg, rgba(134, 152, 210, 0.36) 0%, rgba(220, 229, 250, 0.54) 56%, rgba(255, 255, 255, 0.86) 100%);",
    "      border: 1px solid rgba(108, 126, 188, 0.3);",
    "      box-shadow:",
    "        inset 0 3.5px 8.5px rgba(32, 48, 112, 0.24),",
    "        inset 0 -1.5px 3.5px rgba(255, 255, 255, 0.96),",
    "        0 1.5px 0 rgba(255, 255, 255, 0.96);",
    "    }",
    "",
    "    .jg-flow-canvas {",
    "      position: absolute;",
    "      inset: 0;",
    "      width: 100%;",
    "      height: 100%;",
    "      display: block;",
    "      pointer-events: none;",
    "      border-radius: inherit;",
    "    }",
    "",
    "    .jg-track-glass {",
    "      position: absolute;",
    "      left: 11px;",
    "      right: 11px;",
    "      top: 2px;",
    "      height: 10px;",
    "      border-radius: 999px;",
    "      background: linear-gradient(180deg, rgba(255, 255, 255, 0.82) 0%, rgba(255, 255, 255, 0) 100%);",
    "      pointer-events: none;",
    "    }",
    "",
    "    .jg-ticks {",
    "      position: absolute;",
    "      inset: 0 16px;",
    "      display: flex;",
    "      align-items: center;",
    "      justify-content: space-between;",
    "      pointer-events: none;",
    "    }",
    "",
    "    .jg-tick {",
    "      width: 4.5px;",
    "      height: 4.5px;",
    "      border-radius: 50%;",
    "      background: rgba(66, 82, 138, 0.32);",
    "      box-shadow: inset 0 1px 1px rgba(24, 34, 78, 0.28);",
    "      transition: opacity 0.16s ease, transform 0.24s cubic-bezier(0.34, 1.56, 0.64, 1), background 0.28s ease, box-shadow 0.28s ease;",
    "    }",
    "",
    "    .jg-tick.is-passed {",
    "      background: rgba(255, 255, 255, 0.98);",
    "      box-shadow: 0 0 10px rgba(255, 255, 255, 1);",
    "    }",
    "",
    "    .jg-tick.is-hidden {",
    "      opacity: 0;",
    "      transform: scale(0.28);",
    "    }",
    "",
    "    /* 24px 液态白玉珠：支持速度驱动的真实 Squash & Stretch 拉伸！ */",
    "    .jg-thumb {",
    "      position: absolute;",
    "      top: 50%;",
    "      left: 0;",
    "      width: 24px;",
    "      height: 24px;",
    "      margin-left: -12px;",
    "      margin-top: -12px;",
    "      border-radius: 50%;",
    "      pointer-events: none;",
    "      z-index: 3;",
    "      transform: translate3d(16px, 0, 0) scale(1, 1);",
    "      will-change: transform;",
    "      background:",
    "        radial-gradient(62% 58% at 34% 26%, rgba(255, 255, 255, 1) 0%, rgba(250, 252, 255, 0.99) 52%, rgba(226, 234, 255, 0.98) 84%, rgba(204, 216, 252, 1) 100%);",
    "      border: 1px solid rgba(255, 255, 255, 1);",
    "      box-shadow:",
    "        0 4px 10px -1px rgba(38, 52, 128, 0.32),",
    "        0 0 16px var(--thumb-caustic, rgba(96, 114, 246, 0.5)),",
    "        inset 0 -2.5px 5px rgba(102, 118, 228, 0.28),",
    "        inset 0 1.5px 2.5px rgba(255, 255, 255, 1);",
    "      transition: box-shadow 0.2s ease;",
    "    }",
    "",
    "    .jg-thumb__prism {",
    "      position: absolute;",
    "      inset: 2px;",
    "      border-radius: 50%;",
    "      background: conic-gradient(",
    "        from 0deg,",
    "        rgba(255, 255, 255, 0) 0deg,",
    "        rgba(120, 178, 255, 0.34) 70deg,",
    "        rgba(255, 255, 255, 0.65) 130deg,",
    "        rgba(176, 120, 255, 0.32) 220deg,",
    "        rgba(255, 255, 255, 0) 320deg",
    "      );",
    "      mix-blend-mode: soft-light;",
    "      will-change: transform;",
    "    }",
    "",
    "    .jg-thumb__caustic {",
    "      position: absolute;",
    "      left: 4px;",
    "      right: 4px;",
    "      bottom: 2px;",
    "      height: 7px;",
    "      border-radius: 50%;",
    "      filter: blur(2px);",
    "      background: var(--thumb-caustic, rgba(96, 136, 248, 0.72));",
    "      transition: background 0.3s ease;",
    "    }",
    "",
    "    .jg-thumb__spec {",
    "      position: absolute;",
    "      left: 5px;",
    "      top: 3px;",
    "      width: 9px;",
    "      height: 5px;",
    "      border-radius: 50%;",
    "      transform: rotate(-26deg);",
    "      background: linear-gradient(180deg, rgba(255, 255, 255, 1), rgba(255, 255, 255, 0.25));",
    "    }",
    "",
    "    .jg-thumb__core {",
    "      position: absolute;",
    "      left: 50%;",
    "      top: 50%;",
    "      width: 7px;",
    "      height: 7px;",
    "      margin: -3.5px 0 0 -3.5px;",
    "      border-radius: 50%;",
    "      background: var(--thumb-core, #586ef4);",
    "      opacity: 0.94;",
    "      box-shadow: 0 0 13px var(--thumb-caustic, rgba(88, 110, 244, 0.98));",
    "      transition: background 0.3s ease, box-shadow 0.3s ease, transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);",
    "    }",
    "",
    "    .jg-track-wrap.is-dragging .jg-thumb__core {",
    "      transform: scale(1.36);",
    "      opacity: 1;",
    "    }",
    "",
    "    .jg-track-wrap.is-dragging .jg-thumb {",
    "      box-shadow:",
    "        0 6px 15px -1px rgba(38, 52, 128, 0.36),",
    "        0 0 24px var(--thumb-caustic, rgba(99, 102, 241, 0.78)),",
    "        inset 0 -2.5px 5px rgba(104, 120, 228, 0.32),",
    "        inset 0 1.5px 2.5px rgba(255, 255, 255, 1);",
    "    }",
    "",
    "    /* 档位标签行 + 底部滑动精密游标 */",
    "    .jg-labels-wrap {",
    "      position: relative;",
    "      padding-bottom: 5px;",
    "    }",
    "",
    "    .jg-labels {",
    "      display: flex;",
    "      justify-content: space-between;",
    "      align-items: center;",
    "      padding: 0 2px;",
    "    }",
    "",
    "    .jg-label {",
    "      width: 44px;",
    "      text-align: center;",
    "      font-size: 11.5px;",
    "      font-weight: 500;",
    "      letter-spacing: 0.015em;",
    "      color: rgba(54, 68, 108, 0.44);",
    "      cursor: pointer;",
    "      transition:",
    "        color 0.24s ease,",
    "        transform 0.24s cubic-bezier(0.34, 1.56, 0.64, 1),",
    "        font-weight 0.2s ease;",
    "    }",
    "",
    "    .jg-label:first-child { text-align: left; padding-left: 4px; }",
    "    .jg-label:last-child  { text-align: right; padding-right: 4px; }",
    "",
    "    .jg-label.is-active {",
    "      color: var(--label-active, #2b42ca);",
    "      font-weight: 700;",
    "      transform: translateY(-1.5px);",
    "    }",
    "",
    "    .jg-active-bar {",
    "      position: absolute;",
    "      bottom: 0;",
    "      left: 0;",
    "      width: 18px;",
    "      height: 2.5px;",
    "      margin-left: -9px;",
    "      border-radius: 999px;",
    "      background: linear-gradient(90deg, rgb(var(--accent-rgb)), rgb(var(--accent-end-rgb)));",
    "      box-shadow: 0 0 8px rgba(var(--accent-rgb), 0.72);",
    "      transform: translate3d(16px, 0, 0);",
    "      will-change: transform;",
    "      transition: background 0.35s ease, box-shadow 0.35s ease;",
    "    }",
    "",
    "    /* =====================================================================",
    "       5. 模块 B：卡冈图雅电影级黑洞 Pro Max（256px × 100px）",
    "       ===================================================================== */",
    "    .mu-blackhole-layer {",
    "      border-radius: 18px;",
    "      overflow: hidden;",
    "      opacity: 0;",
    "      transform: scale(0.88) translateY(-2px);",
    "      filter: blur(8px);",
    "      pointer-events: none;",
    "      background: #020206;",
    "      box-shadow:",
    "        inset 0 0 0 1px rgba(255, 222, 158, 0.26),",
    "        0 0 28px rgba(246, 152, 42, 0.22),",
    "        inset 0 8px 18px rgba(0, 0, 0, 0.58),",
    "        inset 0 -8px 18px rgba(0, 0, 0, 0.5);",
    "      touch-action: none;",
    "    }",
    "",
    "    .mu-card.is-blackhole .mu-blackhole-layer {",
    "      opacity: 1;",
    "      transform: scale(1) translateY(0);",
    "      filter: blur(0px);",
    "      pointer-events: auto;",
    "    }",
    "",
    "    .bh-canvas {",
    "      position: absolute;",
    "      inset: 0;",
    "      width: 256px;",
    "      height: 100px;",
    "      display: block;",
    "    }",
    "",
    "    .bh-vignette {",
    "      position: absolute;",
    "      inset: 0;",
    "      pointer-events: none;",
    "      border-radius: inherit;",
    "      background:",
    "        radial-gradient(98% 115% at 50% 50%, rgba(2, 3, 7, 0) 62%, rgba(2, 3, 8, 0.52) 100%),",
    "        linear-gradient(180deg, rgba(255, 240, 214, 0.12) 0%, rgba(255, 255, 255, 0) 14%, rgba(255, 255, 255, 0) 86%, rgba(124, 128, 255, 0.14) 100%);",
    "      box-shadow: inset 0 1px 0 rgba(255, 240, 204, 0.28);",
    "    }"
  ].join("\n");

  var CARD_HTML = `    <div class="mu-card" aria-label="思考强度与黑洞 Pro Max 控制卡片">
      <div class="mu-card__night-bg"></div>
      <div class="mu-card__sheen"></div>

      <header class="mu-header">
        <button class="mu-rocket-btn" type="button" aria-label="切换黑洞 Pro Max 模式" aria-pressed="false">
          <svg class="mu-rocket-svg" viewBox="0 0 24 24" aria-hidden="true">
            <defs>
              <linearGradient x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#fff8e0" />
                <stop offset="48%" stop-color="#ffc052" />
                <stop offset="100%" stop-color="#e05412" />
              </linearGradient>
            </defs>
            <path class="mu-rocket-flame" d="M7.8 16.2C5.2 16.8 3.6 18.8 3.2 20.8C5.2 20.4 7.2 18.8 7.8 16.2Z" />
            <path class="mu-rocket-body" d="M19.8 4.2C16.2 4.3 12.6 5.9 9.8 8.7L8.4 10.1L5.1 9.8C4.7 9.76 4.3 9.95 4.08 10.3L2.9 12.15C2.68 12.5 2.84 12.98 3.24 13.12L6.62 14.3L9.7 17.38L10.88 20.76C11.02 21.16 11.5 21.32 11.85 21.1L13.7 19.92C14.05 19.7 14.24 19.3 14.2 18.9L13.9 15.6L15.3 14.2C18.1 11.4 19.7 7.8 19.8 4.2Z" />
            <circle class="mu-rocket-window" cx="14.2" cy="9.8" r="2.05" />
          </svg>
        </button>

        <div class="mu-title-group">
          <span class="mu-caption">思考强度</span>
          <div class="mu-mode-pill">
            <span class="mu-mode-dot"></span>
            <span class="mu-mode-label">Mid</span>
          </div>
        </div>
      </header>

      <div class="mu-stage">
        <div class="mu-layer mu-slider-layer">
          <div class="jg-track-wrap" role="slider" tabindex="0" aria-valuemin="0" aria-valuemax="3" aria-valuenow="1" aria-valuetext="Mid" aria-label="思考强度档位">
            <div class="jg-track">
              <canvas class="jg-flow-canvas"></canvas>
              <div class="jg-ticks">
                <span class="jg-tick"></span>
                <span class="jg-tick"></span>
                <span class="jg-tick"></span>
                <span class="jg-tick"></span>
              </div>
              <div class="jg-track-glass"></div>
            </div>
            <div class="jg-thumb">
              <span class="jg-thumb__prism"></span>
              <span class="jg-thumb__caustic"></span>
              <span class="jg-thumb__core"></span>
              <span class="jg-thumb__spec"></span>
            </div>
            <canvas class="jg-spark-canvas"></canvas>
          </div>

          <div class="jg-labels-wrap">
            <div class="jg-labels">
              <span class="jg-label" data-index="0">Light</span>
              <span class="jg-label is-active" data-index="1">Mid</span>
              <span class="jg-label" data-index="2">High</span>
              <span class="jg-label" data-index="3">Pro</span>
            </div>
            <span class="jg-active-bar"></span>
          </div>
        </div>

        <div class="mu-layer mu-blackhole-layer" aria-hidden="true">
          <canvas class="bh-canvas"></canvas>
          <canvas class="bh-canvas"></canvas>
          <div class="bh-vignette"></div>
        </div>
      </div>
    </div>`;

  // 同步 clamp 辅助
  function toLevel(v) {
    var n = Math.round(Number(v));
    if (!isFinite(n)) return 0;
    return n < 0 ? 0 : n > 3 ? 3 : n;
  }

      function createJewelGlassSlider(options) {
        const {
          cardEl,
          wrapEl,
          thumbEl,
          prismEl,
          activeBarEl,
          flowCanvasEl,
          sparkCanvasEl,
          ticksEl,
          labelsEl,
          initialIndex = 1,
          onChange
        } = options;

        const LEVELS = [
          {
            name: "Light",
            rgbStart: [54, 154, 255],
            rgbMid:   [68, 126, 252],
            rgbEnd:   [118, 166, 255],
            coreHex:  "#3b82f6",
            caustic:  "rgba(66, 148, 255, 0.76)",
            labelHex: "#1d4ec4",
            speedMul: 0.95,
            ampMul:   0.85
          },
          {
            name: "Mid",
            rgbStart: [54, 126, 255],
            rgbMid:   [92, 102, 252],
            rgbEnd:   [146, 114, 255],
            coreHex:  "#5668f6",
            caustic:  "rgba(96, 110, 255, 0.82)",
            labelHex: "#2840ca",
            speedMul: 1.38,
            ampMul:   1.06
          },
          {
            name: "High",
            rgbStart: [72, 100, 255],
            rgbMid:   [118, 84, 255],
            rgbEnd:   [176, 112, 255],
            coreHex:  "#744ef8",
            caustic:  "rgba(132, 92, 255, 0.88)",
            labelHex: "#432cc4",
            speedMul: 1.85,
            ampMul:   1.28
          },
          {
            name: "Pro",
            rgbStart: [90, 86, 255],
            rgbMid:   [146, 76, 255],
            rgbEnd:   [212, 126, 255],
            coreHex:  "#9642ff",
            caustic:  "rgba(170, 98, 255, 0.94)",
            labelHex: "#5d24c8",
            speedMul: 2.45,
            ampMul:   1.5
          }
        ];

        // 通用化：支持外部传入 4 个档位文案（默认不传则完全保持 Light/Mid/High/Pro 原样）
        if (Array.isArray(options.labels) && options.labels.length === 4) {
          for (let i = 0; i < 4; i++) LEVELS[i].name = String(options.labels[i]);
        }

        const tickEls = Array.from(ticksEl.querySelectorAll(".jg-tick"));
        const labelEls = Array.from(labelsEl.querySelectorAll(".jg-label"));
        const ctx = flowCanvasEl.getContext("2d", { alpha: true });
        const sCtx = sparkCanvasEl.getContext("2d", { alpha: true });

        const PAD = 16;
        const SPARK_OX = 12;
        const SPARK_W = 276;
        const SPARK_H = 78;

        let trackW = 252;
        let trackH = 32;
        let dpr = 1;

        let active = true;
        let isDragging = false;
        let currentIndex = initialIndex;
        let normPos = initialIndex / 3;
        let targetPos = normPos;
        let velPos = 0;
        let scaleBase = 1;
        let scaleBaseTarget = 1;
        let prismAngle = 0;
        let lastTime = 0;
        let animTime = 0;
        let rafId = null;
        let wakeTimer = 0;

        // 沿双层波浪轨道有序奔向玻璃珠的彗尾星尘（充能感极强）
        const motes = [];
        for (let i = 0; i < 36; i++) {
          motes.push({
            u: Math.random(),
            lane: i % 2,
            offset: (Math.random() - 0.5) * 0.24,
            r: 0.72 + Math.random() * 1.3,
            speed: 0.22 + Math.random() * 0.28,
            tail: 8 + Math.random() * 16,
            phase: Math.random() * Math.PI * 2,
            alpha: 0.62 + Math.random() * 0.38
          });
        }

        const sparks = [];
        const rings = [];

        const orbiters = [];
        for (let i = 0; i < 12; i++) {
          orbiters.push({
            angle: (Math.PI * 2 * i) / 12,
            radius: 13.5 + (i % 3) * 4.4,
            speed: (2.3 + Math.random() * 2.1) * (i % 2 === 0 ? 1 : -1),
            size: 0.9 + Math.random() * 1.2,
            phase: Math.random() * Math.PI * 2,
            diamond: i % 3 === 0
          });
        }

        function lerp(a, b, t) {
          return a + (b - a) * t;
        }

        function lerpColor(c1, c2, t) {
          return [
            Math.round(lerp(c1[0], c2[0], t)),
            Math.round(lerp(c1[1], c2[1], t)),
            Math.round(lerp(c1[2], c2[2], t))
          ];
        }

        function rgbaStr(c, a) {
          return `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${a})`;
        }

        function samplePalette(p) {
          const scaled = Math.max(0, Math.min(3, p * 3));
          const i0 = Math.floor(scaled);
          const i1 = Math.min(3, i0 + 1);
          const t = scaled - i0;
          return {
            start: lerpColor(LEVELS[i0].rgbStart, LEVELS[i1].rgbStart, t),
            mid:   lerpColor(LEVELS[i0].rgbMid,   LEVELS[i1].rgbMid,   t),
            end:   lerpColor(LEVELS[i0].rgbEnd,   LEVELS[i1].rgbEnd,   t),
            speed: lerp(LEVELS[i0].speedMul, LEVELS[i1].speedMul, t),
            amp:   lerp(LEVELS[i0].ampMul,   LEVELS[i1].ampMul,   t)
          };
        }

        // 绘制锐利高级的十字钻星芒（4-point diamond flare）
        function drawDiamondStar(c, x, y, r, color, alpha) {
          c.save();
          c.translate(x, y);
          c.globalAlpha = alpha;
          c.fillStyle = color;
          c.beginPath();
          c.moveTo(0, -r * 1.75);
          c.quadraticCurveTo(0.25 * r, -0.25 * r, r * 1.75, 0);
          c.quadraticCurveTo(0.25 * r, 0.25 * r, 0, r * 1.75);
          c.quadraticCurveTo(-0.25 * r, 0.25 * r, -r * 1.75, 0);
          c.quadraticCurveTo(-0.25 * r, -0.25 * r, 0, -r * 1.75);
          c.closePath();
          c.fill();
          c.restore();
        }

        function emitBurst(xPx, count, power = 1, addRing = false) {
          const pal = samplePalette(normPos);
          const cx = xPx + SPARK_OX;
          const cy = SPARK_H * 0.5;
          if (addRing) {
            rings.push({
              x: cx,
              y: cy,
              r: 10,
              maxR: 34 * power,
              life: 0,
              maxLife: 0.44,
              color: pal.end
            });
          }
          for (let i = 0; i < count; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = (34 + Math.random() * 94) * power;
            const isDiamond = i % 4 === 0;
            const c = i % 3 === 0 ? [255, 255, 255] : (i % 2 === 0 ? pal.end : pal.start);
            sparks.push({
              x: cx,
              y: cy,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd * 0.8,
              life: 0,
              maxLife: 0.36 + Math.random() * 0.42,
              size: isDiamond ? (1.8 + Math.random() * 1.8) : (1.0 + Math.random() * 1.8),
              color: c,
              diamond: isDiamond
            });
          }
        }

        function resize() {
          // 必须使用 offsetWidth（不受 CSS transform: scale() 过渡影响），彻底根除退出黑洞后尺寸缩小穿模！
          trackW = wrapEl.offsetWidth || 252;
          trackH = 32;
          dpr = Math.min(window.devicePixelRatio || 1, 2);

          const nextFlowW = Math.round(trackW * dpr);
          const nextFlowH = Math.round(trackH * dpr);
          if (flowCanvasEl.width !== nextFlowW || flowCanvasEl.height !== nextFlowH) {
            flowCanvasEl.width = nextFlowW;
            flowCanvasEl.height = nextFlowH;
          }
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

          const nextSparkW = Math.round(SPARK_W * dpr);
          const nextSparkH = Math.round(SPARK_H * dpr);
          if (sparkCanvasEl.width !== nextSparkW || sparkCanvasEl.height !== nextSparkH) {
            sparkCanvasEl.width = nextSparkW;
            sparkCanvasEl.height = nextSparkH;
          }
          sCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }

        function applyLevelVisuals(idx) {
          const lvl = LEVELS[idx];
          thumbEl.style.setProperty("--thumb-core", lvl.coreHex);
          thumbEl.style.setProperty("--thumb-caustic", lvl.caustic);
          wrapEl.style.setProperty("--label-active", lvl.labelHex);
          wrapEl.setAttribute("aria-valuenow", String(idx));
          wrapEl.setAttribute("aria-valuetext", lvl.name);

          labelEls.forEach((el, i) => {
            el.classList.toggle("is-active", i === idx);
          });
          tickEls.forEach((el, i) => {
            el.classList.toggle("is-passed", i < idx);
            el.classList.toggle("is-hidden", i === idx);
          });
        }

        function setIndex(idx, triggerCallback = true, burst = true) {
          const clamped = Math.max(0, Math.min(3, idx));
          const changed = clamped !== currentIndex;
          currentIndex = clamped;
          targetPos = clamped / 3;
          applyLevelVisuals(clamped);

          if (burst) {
            const xPx = PAD + targetPos * (trackW - PAD * 2);
            emitBurst(xPx, changed ? 24 : 10, changed ? 1.28 : 0.78, changed);
          }

          if (changed && navigator.vibrate) {
            try { navigator.vibrate(10); } catch (_) {}
          }
          if (triggerCallback && typeof onChange === "function") {
            onChange(clamped, LEVELS[clamped].name);
          }
        }

        function renderFlowAndSparks(dt) {
          ctx.clearRect(0, 0, trackW, trackH);
          sCtx.clearRect(0, 0, SPARK_W, SPARK_H);

          const thumbX = PAD + normPos * (trackW - PAD * 2);
          const fillEnd = Math.min(trackW - 1, thumbX);
          const pal = samplePalette(normPos);

          // 通用化：环境色温只写到当前卡片自身（不影响宿主页面的 :root 与其他实例）
          const root = cardEl.style;
          root.setProperty("--accent-rgb", `${pal.mid[0]}, ${pal.mid[1]}, ${pal.mid[2]}`);
          root.setProperty("--accent-end-rgb", `${pal.end[0]}, ${pal.end[1]}, ${pal.end[2]}`);
          root.setProperty("--ambient-pos", `${(12 + normPos * 76).toFixed(1)}%`);

          // ---- 1. 轨道内高能量宝石液态流光 ----
          const grad = ctx.createLinearGradient(0, 0, Math.max(fillEnd, 44), 0);
          const shimmer = 0.5 + 0.5 * Math.sin(animTime * 3.2 * pal.speed);
          grad.addColorStop(0, rgbaStr(pal.start, 0.94));
          grad.addColorStop(0.42 + 0.16 * shimmer, rgbaStr(pal.mid, 0.97));
          grad.addColorStop(1, rgbaStr(pal.end, 1));

          ctx.save();
          ctx.beginPath();
          ctx.roundRect(0, 0, fillEnd, trackH, trackH * 0.5);
          ctx.clip();

          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, fillEnd, trackH);

          // 棱镜扫光幕
          const sweepX = ((animTime * 116 * pal.speed) % (Math.max(fillEnd, 64) + 100)) - 50;
          const sweepGrad = ctx.createLinearGradient(sweepX - 44, 0, sweepX + 44, 0);
          sweepGrad.addColorStop(0, "rgba(255,255,255,0)");
          sweepGrad.addColorStop(0.5, "rgba(255,255,255,0.56)");
          sweepGrad.addColorStop(1, "rgba(255,255,255,0)");
          ctx.fillStyle = sweepGrad;
          ctx.fillRect(sweepX - 46, 0, 92, trackH);

          // 双层主能量波浪
          ctx.strokeStyle = "rgba(255, 255, 255, 0.54)";
          ctx.lineWidth = 4.2;
          ctx.lineCap = "round";
          ctx.beginPath();
          for (let x = -4; x <= fillEnd + 4; x += 5) {
            const y = trackH * 0.42 + Math.sin(x * 0.06 - animTime * 4.8 * pal.speed) * (3.6 * pal.amp);
            if (x === -4) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();

          ctx.strokeStyle = "rgba(218, 232, 255, 0.44)";
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          for (let x = -4; x <= fillEnd + 4; x += 5) {
            const y = trackH * 0.68 + Math.cos(x * 0.072 - animTime * 3.7 * pal.speed + 1.4) * (3.0 * pal.amp);
            if (x === -4) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();

          // 36 颗沿主波浪轨道有序奔向玻璃珠的彗尾星尘（充能汇流）
          ctx.globalCompositeOperation = "lighter";
          for (let i = 0; i < motes.length; i++) {
            const m = motes[i];
            m.u += m.speed * pal.speed * dt;
            if (m.u > 1.04) m.u -= 1.08;
            const mx = m.u * Math.max(fillEnd, 24);
            const waveY = m.lane === 0
              ? trackH * 0.42 + Math.sin(mx * 0.06 - animTime * 4.8 * pal.speed) * (3.6 * pal.amp)
              : trackH * 0.68 + Math.cos(mx * 0.072 - animTime * 3.7 * pal.speed + 1.4) * (3.0 * pal.amp);
            const my = waveY + m.offset * trackH;
            const twinkle = 0.6 + 0.4 * Math.sin(animTime * 6.4 + m.phase * 2.2);
            const edgeFade = Math.min(1, mx / 10) * Math.min(1, Math.max(0, (fillEnd - mx) / 6));
            const a = m.alpha * twinkle * edgeFade;
            if (a <= 0.03) continue;

            const tailLen = m.tail * (0.72 + pal.speed * 0.48);
            const tg = ctx.createLinearGradient(mx - tailLen, my, mx, my);
            tg.addColorStop(0, "rgba(255, 255, 255, 0)");
            tg.addColorStop(1, `rgba(255, 255, 255, ${(a * 0.92).toFixed(3)})`);
            ctx.strokeStyle = tg;
            ctx.lineWidth = m.r * 1.15;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(mx - tailLen, my);
            ctx.lineTo(mx, my);
            ctx.stroke();

            const g = ctx.createRadialGradient(mx, my, 0, mx, my, m.r * 2.8);
            g.addColorStop(0, `rgba(255, 255, 255, ${a.toFixed(3)})`);
            g.addColorStop(0.5, rgbaStr(pal.end, (a * 0.45).toFixed(3)));
            g.addColorStop(1, "rgba(255, 255, 255, 0)");
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(mx, my, m.r * 2.8, 0, Math.PI * 2);
            ctx.fill();
          }

          // 拖柄后侧高能聚光
          const leadGlow = ctx.createRadialGradient(thumbX - 2, trackH * 0.5, 1, thumbX - 2, trackH * 0.5, 40);
          leadGlow.addColorStop(0, "rgba(255, 255, 255, 0.92)");
          leadGlow.addColorStop(0.42, rgbaStr(pal.end, 0.46));
          leadGlow.addColorStop(1, "rgba(255, 255, 255, 0)");
          ctx.fillStyle = leadGlow;
          ctx.fillRect(Math.max(0, thumbX - 44), 0, 46, trackH);

          ctx.restore();

          // 右侧未填充区微弱星点
          for (let i = 0; i < 8; i++) {
            const m = motes[i];
            const mx = fillEnd + 14 + ((m.u * 1.15) % 1) * Math.max(0, trackW - fillEnd - 22);
            if (mx >= trackW - 6) continue;
            const my = (0.28 + (i % 3) * 0.22 + Math.sin(animTime * 2.6 + i * 2) * 0.08) * trackH;
            const a = 0.24 + 0.28 * Math.sin(animTime * 3.6 + i * 1.7);
            ctx.fillStyle = rgbaStr(pal.mid, a.toFixed(3));
            ctx.beginPath();
            ctx.arc(mx, my, 1.1, 0, Math.PI * 2);
            ctx.fill();
          }

          // ---- 2. 珠子外圈溢出十字星芒、磁吸冲击波、爆发星火 ----
          sCtx.save();
          sCtx.globalCompositeOperation = "lighter";

          const beadCx = thumbX + SPARK_OX;
          const beadCy = SPARK_H * 0.5;

          for (let i = rings.length - 1; i >= 0; i--) {
            const rg = rings[i];
            rg.life += dt;
            if (rg.life >= rg.maxLife) {
              rings.splice(i, 1);
              continue;
            }
            const t = rg.life / rg.maxLife;
            const ease = 1 - Math.pow(1 - t, 3);
            const r = rg.r + (rg.maxR - rg.r) * ease;
            const a = (1 - t) * 0.85;
            sCtx.strokeStyle = rgbaStr(rg.color, a.toFixed(3));
            sCtx.lineWidth = (1 - t) * 3.2;
            sCtx.beginPath();
            sCtx.arc(rg.x, rg.y, r, 0, Math.PI * 2);
            sCtx.stroke();
          }

          for (let i = 0; i < orbiters.length; i++) {
            const ap = orbiters[i];
            ap.angle += ap.speed * (isDragging ? 2.2 : 0.92) * pal.speed * 0.6 * dt;
            const pulseR = ap.radius + Math.sin(animTime * 4.0 + ap.phase) * 2.8 + (isDragging ? 3.5 : 0);
            const px = beadCx + Math.cos(ap.angle) * pulseR;
            const py = beadCy + Math.sin(ap.angle) * pulseR * 0.78;
            const a = (isDragging ? 0.98 : 0.6) * (0.48 + 0.52 * Math.sin(animTime * 5.6 + ap.phase));

            if (ap.diamond) {
              drawDiamondStar(sCtx, px, py, ap.size * 1.9, "rgba(255,255,255,1)", a);
            } else {
              const g = sCtx.createRadialGradient(px, py, 0, px, py, ap.size * 3.0);
              g.addColorStop(0, `rgba(255, 255, 255, ${a.toFixed(3)})`);
              g.addColorStop(0.5, rgbaStr(pal.end, (a * 0.58).toFixed(3)));
              g.addColorStop(1, "rgba(255, 255, 255, 0)");
              sCtx.fillStyle = g;
              sCtx.beginPath();
              sCtx.arc(px, py, ap.size * 3.0, 0, Math.PI * 2);
              sCtx.fill();
            }
          }

          if (isDragging || Math.abs(velPos) > 0.22) {
            wakeTimer += dt;
            if (wakeTimer > 0.015) {
              wakeTimer = 0;
              emitBurst(thumbX, 3, 0.74, false);
            }
          }

          for (let i = sparks.length - 1; i >= 0; i--) {
            const sp = sparks[i];
            sp.life += dt;
            if (sp.life >= sp.maxLife) {
              sparks.splice(i, 1);
              continue;
            }
            const t = sp.life / sp.maxLife;
            sp.x += sp.vx * dt;
            sp.y += sp.vy * dt;
            sp.vx *= Math.exp(-dt * 2.9);
            sp.vy *= Math.exp(-dt * 2.9);

            const a = (1 - t) * (1 - t);
            const r = sp.size * (1 - t * 0.4);
            if (sp.diamond) {
              drawDiamondStar(sCtx, sp.x, sp.y, r * 1.6, rgbaStr(sp.color, 1), a);
            } else {
              const g = sCtx.createRadialGradient(sp.x, sp.y, 0, sp.x, sp.y, r * 2.9);
              g.addColorStop(0, `rgba(255, 255, 255, ${a.toFixed(3)})`);
              g.addColorStop(0.45, rgbaStr(sp.color, (a * 0.74).toFixed(3)));
              g.addColorStop(1, "rgba(255, 255, 255, 0)");
              sCtx.fillStyle = g;
              sCtx.beginPath();
              sCtx.arc(sp.x, sp.y, r * 2.9, 0, Math.PI * 2);
              sCtx.fill();
            }
          }

          sCtx.restore();
        }

        function tick(now) {
          if (!active || document.hidden) {
            rafId = null;
            return;
          }
          if (!lastTime) lastTime = now;
          const dt = Math.min((now - lastTime) / 1000, 0.05);
          lastTime = now;
          animTime += dt;

          const stiffness = isDragging ? 500 : 330;
          const damping = isDragging ? 28 : 19;
          const accel = (targetPos - normPos) * stiffness - velPos * damping;
          velPos += accel * dt;
          normPos = Math.max(0, Math.min(1, normPos + velPos * dt));

          scaleBase += (scaleBaseTarget - scaleBase) * Math.min(1, dt * 22);

          // 真实速度驱动的液态 Squash & Stretch 拉伸！
          const stretch = Math.min(0.22, Math.abs(velPos) * 0.065);
          const sx = scaleBase * (1 + stretch);
          const sy = scaleBase * (1 - stretch * 0.55);

          const xPx = PAD + normPos * (trackW - PAD * 2);
          thumbEl.style.transform = `translate3d(${xPx.toFixed(2)}px, 0, 0) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
          activeBarEl.style.transform = `translate3d(${xPx.toFixed(2)}px, 0, 0)`;

          // 珠内棱镜随速度与时间优雅偏转
          prismAngle += (42 + velPos * 160) * dt;
          prismEl.style.transform = `rotate(${prismAngle.toFixed(1)}deg)`;

          tickEls.forEach((el, i) => {
            const tickPos = i / 3;
            const dist = Math.abs(normPos - tickPos);
            el.classList.toggle("is-hidden", dist < 0.085);
            el.classList.toggle("is-passed", tickPos < normPos - 0.03);
          });

          renderFlowAndSparks(dt);
          rafId = requestAnimationFrame(tick);
        }

        function start() {
          if (!active || document.hidden || rafId !== null) return;
          lastTime = 0;
          rafId = requestAnimationFrame(tick);
        }

        function stop() {
          if (rafId !== null) {
            cancelAnimationFrame(rafId);
            rafId = null;
          }
          lastTime = 0;
        }

        function pointerToNorm(clientX) {
          const rect = wrapEl.getBoundingClientRect();
          const layoutW = wrapEl.offsetWidth || 252;
          const scaleX = rect.width > 0 ? layoutW / rect.width : 1;
          const localX = (clientX - rect.left) * scaleX;
          const usable = Math.max(1, layoutW - PAD * 2);
          return Math.max(0, Math.min(1, (localX - PAD) / usable));
        }

        function handlePointerDown(e) {
          if (!active) return;
          isDragging = true;
          scaleBaseTarget = 1.07;
          wrapEl.classList.add("is-dragging");
          try { wrapEl.setPointerCapture(e.pointerId); } catch (_) {}

          const n = pointerToNorm(e.clientX);
          targetPos = n;
          emitBurst(PAD + n * (trackW - PAD * 2), 16, 1.05, true);

          const nearest = Math.round(n * 3);
          if (nearest !== currentIndex) {
            currentIndex = nearest;
            applyLevelVisuals(nearest);
            if (navigator.vibrate) {
              try { navigator.vibrate(8); } catch (_) {}
            }
            if (typeof onChange === "function") {
              onChange(nearest, LEVELS[nearest].name);
            }
          }
        }

        function handlePointerMove(e) {
          if (!isDragging || !active) return;
          const n = pointerToNorm(e.clientX);
          targetPos = n;
          const nearest = Math.round(n * 3);
          if (nearest !== currentIndex) {
            currentIndex = nearest;
            applyLevelVisuals(nearest);
            emitBurst(PAD + (nearest / 3) * (trackW - PAD * 2), 20, 1.22, true);
            if (navigator.vibrate) {
              try { navigator.vibrate(8); } catch (_) {}
            }
            if (typeof onChange === "function") {
              onChange(nearest, LEVELS[nearest].name);
            }
          }
        }

        function handlePointerUp(e) {
          if (!isDragging) return;
          isDragging = false;
          scaleBaseTarget = 1;
          wrapEl.classList.remove("is-dragging");
          try { wrapEl.releasePointerCapture(e.pointerId); } catch (_) {}
          setIndex(Math.round(targetPos * 3), true, true);
        }

        function handleKeyDown(e) {
          if (!active) return;
          if (e.key === "ArrowRight" || e.key === "ArrowUp") {
            e.preventDefault();
            setIndex(currentIndex + 1, true, true);
          } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
            e.preventDefault();
            setIndex(currentIndex - 1, true, true);
          }
        }

        wrapEl.addEventListener("pointerdown", handlePointerDown);
        wrapEl.addEventListener("pointermove", handlePointerMove);
        wrapEl.addEventListener("pointerup", handlePointerUp);
        wrapEl.addEventListener("pointercancel", handlePointerUp);
        wrapEl.addEventListener("keydown", handleKeyDown);

        const labelClickFns = labelEls.map((el) => {
          const fn = () => {
            if (!active) return;
            setIndex(Number(el.dataset.index), true, true);
          };
          el.addEventListener("click", fn);
          return fn;
        });

        resize();
        labelEls.forEach((el, i) => { el.textContent = LEVELS[i].name; });
        applyLevelVisuals(currentIndex);
        renderFlowAndSparks(0.016);
        start();

        return {
          setActive(flag) {
            active = !!flag;
            if (active) {
              resize();
              renderFlowAndSparks(0);
              start();
            } else {
              stop();
            }
          },
          getIndex() {
            return currentIndex;
          },
          getLabel() {
            return LEVELS[currentIndex].name;
          },
          setIndex(idx) {
            setIndex(idx, true, true);
          },
          syncVisibility() {
            if (document.hidden) stop();
            else if (active) start();
          },
          resize,
          setIndexSilent(idx) {
            const c = Math.max(0, Math.min(3, Math.round(Number(idx) || 0)));
            setIndex(c, false, false);
          },
          destroy() {
            stop();
            wrapEl.removeEventListener("pointerdown", handlePointerDown);
            wrapEl.removeEventListener("pointermove", handlePointerMove);
            wrapEl.removeEventListener("pointerup", handlePointerUp);
            wrapEl.removeEventListener("pointercancel", handlePointerUp);
            wrapEl.removeEventListener("keydown", handleKeyDown);
            labelEls.forEach((el, i) => el.removeEventListener("click", labelClickFns[i]));
          }
        };
      }

      /* =====================================================================
         独立模块 2：BlackHoleProMax V4（120 分考官终极版）
         升级重点：
         - 领域扭曲（Domain-Warped）非对称等离子纤维，彻底消灭规则 sin 圈味
         - Sgr A* 式白热磁重联耀斑热点（Orbiting Hotspots），高速掠过视界！
         - 电影变形宽银幕水平光学炫光（Anamorphic Lens Streak）+ 空气感 Halation Bloom
         - 火箭开启瞬间的时空坍缩点燃冲击波（Gravitational Ignition）
         - 叠加 90 颗高速旋进星尘与十字星芒
         ===================================================================== */
      function createBlackHoleProMax(options) {
        const {
          containerEl,
          glCanvasEl,
          fxCanvasEl
        } = options;

        const CSS_W = 256;
        const CSS_H = 100;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        glCanvasEl.width = Math.round(CSS_W * dpr);
        glCanvasEl.height = Math.round(CSS_H * dpr);
        fxCanvasEl.width = Math.round(CSS_W * dpr);
        fxCanvasEl.height = Math.round(CSS_H * dpr);

        const fxCtx = fxCanvasEl.getContext("2d", { alpha: true });
        fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const VERT_SRC = `
          attribute vec2 a_pos;
          void main() {
            gl_Position = vec4(a_pos, 0.0, 1.0);
          }
        `;

        const FRAG_SRC = `
          precision highp float;

          uniform vec2 u_res;
          uniform float u_time;
          uniform vec2 u_pointer;
          uniform float u_pulse;
          uniform float u_ignite;

          float hash21(vec2 p) {
            p = fract(p * vec2(127.1, 311.7));
            p += dot(p, p + 34.56);
            return fract(p.x * p.y);
          }

          float vnoise(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            vec2 u = f * f * (3.0 - 2.0 * f);
            return mix(
              mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
              mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
              u.y
            );
          }

          float fbm(vec2 p) {
            float v = 0.0;
            float a = 0.52;
            mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
            for (int i = 0; i < 4; i++) {
              v += a * vnoise(p);
              p = rot * p * 2.08 + vec2(11.3, 7.1);
              a *= 0.49;
            }
            return v;
          }

          vec3 aces(vec3 x) {
            const float a = 2.51;
            const float b = 0.03;
            const float c = 2.43;
            const float d = 0.59;
            const float e = 0.14;
            return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
          }

          vec3 kerrPalette(float temp, float approach, float outerMix) {
            vec3 cIndigo  = vec3(0.14, 0.10, 0.48);
            vec3 cCrimson = vec3(0.82, 0.16, 0.05);
            vec3 cSolar   = vec3(1.00, 0.54, 0.10);
            vec3 cGold    = vec3(1.00, 0.84, 0.44);
            vec3 cWhite   = vec3(1.00, 0.97, 0.90);
            vec3 cBlueHot = vec3(0.80, 0.92, 1.00);

            vec3 col = mix(cIndigo, cCrimson, smoothstep(0.0, 0.24, temp));
            col = mix(col, cSolar, smoothstep(0.18, 0.50, temp));
            col = mix(col, cGold,  smoothstep(0.45, 0.80, temp));
            col = mix(col, mix(cWhite, cBlueHot, approach * 0.64), smoothstep(0.76, 1.32, temp));
            col = mix(col, vec3(0.30, 0.26, 0.78) * (0.45 + temp * 0.85), outerMix);
            return col;
          }

          /* 领域扭曲吸积盘 + Sgr A* 磁重联耀斑热点 */
          vec2 evalDisk(vec3 q, float r, float t) {
            float inner = smoothstep(1.36, 1.60, r);
            float outer = exp(-pow(max(r - 1.55, 0.0) / 2.85, 1.38));
            float mask = inner * outer;
            if (mask < 0.002) return vec2(0.0);

            float ang = atan(q.z, q.x);
            float omega = 4.9 / pow(max(r, 1.18), 1.16);
            float a1 = ang + t * omega * 1.18 + r * 3.4;
            float a2 = ang + t * omega * 0.72 + r * 5.6;

            // 领域扭曲（Domain Warping）：撕裂、沸腾的真实等离子体涡流
            vec2 baseA = vec2(cos(a1), sin(a1)) * (1.3 + r * 0.82) + vec2(r * 1.5, -t * 0.42);
            vec2 warp = vec2(fbm(baseA), fbm(baseA + vec2(5.2, 1.3)));
            float turb = fbm(baseA + warp * 1.65);

            vec2 baseB = vec2(cos(a2), sin(a2)) * (2.4 + r * 1.25) + warp * 0.9;
            float fine = fbm(baseB);

            // 非对称高频纤维撕裂（零规则正弦感）
            float fiber = pow(smoothstep(0.16, 0.92, turb * 0.65 + fine * 0.52), 1.35);
            float darkGap = smoothstep(0.12, 0.55, fine + 0.12 * turb);

            // 绕 ISCO 呼啸而过的双白热耀斑热点（Orbiting Hotspots）
            float hsAng1 = -t * 3.45;
            float hs1 = exp(-pow(length(vec2(cos(ang - hsAng1) - 1.0, sin(ang - hsAng1))) / 0.52, 2.0))
                      * exp(-pow((r - 2.05) / 0.68, 2.0));
            float hsAng2 = -t * 2.15 + 3.14;
            float hs2 = exp(-pow(length(vec2(cos(ang - hsAng2) - 1.0, sin(ang - hsAng2))) / 0.66, 2.0))
                      * exp(-pow((r - 2.75) / 0.88, 2.0));
            float hotspot = hs1 * 2.2 + hs2 * 1.35;

            float density = mask * (0.18 + 1.75 * fiber * darkGap + hotspot * 0.92);
            float temp = mix(1.48, 0.22, smoothstep(1.48, 5.9, r)) * (0.58 + 0.78 * fiber + hotspot * 0.52);
            return vec2(density, temp);
          }

          void main() {
            vec2 uv = (gl_FragCoord.xy - 0.5 * u_res) / u_res.y;
            float t = u_time;

            vec2 p = uv * 1.04;
            float roll = -0.105 + u_pointer.x * 0.085;
            float cr = cos(roll), sr = sin(roll);
            p = mat2(cr, -sr, sr, cr) * p;

            float pitch = 0.135 - u_pointer.y * 0.115 + 0.025 * sin(t * 0.78);
            float yaw   = u_pointer.x * 0.28;
            float dist  = 7.85 - u_pulse * 0.72 + (1.0 - u_ignite) * 2.4;

            vec3 ro = vec3(
              sin(yaw) * cos(pitch),
              sin(pitch),
              cos(yaw) * cos(pitch)
            ) * dist;

            vec3 fwd = normalize(-ro);
            vec3 right = normalize(cross(fwd, vec3(0.0, 1.0, 0.0)));
            vec3 up = cross(right, fwd);
            vec3 rd = normalize(fwd * 1.94 + right * p.x + up * p.y);

            vec3 hVec = cross(ro, rd);
            float h2 = dot(hVec, hVec);

            vec3 pos = ro;
            vec3 vel = rd;
            vec3 accum = vec3(0.0);
            float trans = 1.0;
            float minR = 999.0;
            float rs = 0.98 - u_pulse * 0.04;
            bool captured = false;

            // 56 步精准引力偏折追踪 + 多重赤道盘穿越
            for (int i = 0; i < 56; i++) {
              float r2 = dot(pos, pos);
              float r = sqrt(max(r2, 0.0001));
              minR = min(minR, r);

              if (r < rs) {
                captured = true;
                break;
              }
              if (r > 14.5 && i > 10) {
                break;
              }

              float dt = clamp(0.06 * r + 0.02 * abs(pos.y), 0.052, 0.44);
              vec3 acc = -1.52 * h2 * pos / max(r2 * r2 * r, 0.0001);
              vec3 nextVel = normalize(vel + acc * dt);
              vec3 nextPos = pos + nextVel * dt;

              if (pos.y * nextPos.y <= 0.0) {
                float frac = abs(pos.y) / max(abs(pos.y - nextPos.y), 0.00001);
                vec3 hit = mix(pos, nextPos, clamp(frac, 0.0, 1.0));
                float hr = length(hit);

                vec2 d = evalDisk(hit, hr, t);
                if (d.x > 0.002) {
                  vec3 tangent = normalize(vec3(-hit.z, 0.0, hit.x));
                  float beta = 0.48 / sqrt(max(hr / 1.4, 0.78));
                  float cosT = dot(tangent, -nextVel);
                  float dopp = 1.0 / max(1.0 - beta * cosT, 0.40);
                  float beam = clamp(pow(dopp, 2.4), 0.36, 2.85);
                  float approach = clamp(cosT * 0.5 + 0.5, 0.0, 1.0);

                  float outerMix = smoothstep(3.8, 6.2, hr) * 0.44;
                  vec3 colHit = kerrPalette(d.y * (0.74 + 0.5 * dopp), approach, outerMix);

                  accum += trans * colHit * d.x * beam * 0.76;
                  trans *= exp(-d.x * 0.66);
                }
              }

              if (r > rs * 1.15 && r < 6.5) {
                float haze = exp(-abs(pos.y) * 5.8) * exp(-(r - 1.38) * 0.58) * smoothstep(1.2, 1.8, r);
                vec3 tangent = normalize(vec3(-pos.z, 0.0, pos.x));
                float app = clamp(dot(tangent, -vel) * 0.5 + 0.5, 0.0, 1.0);
                accum += trans * mix(vec3(0.95, 0.38, 0.08), vec3(1.0, 0.80, 0.42), app) * haze * dt * 0.28;

                // 极轴克制的蓝紫相对论喷流
                float axisDist = length(pos.xz);
                float jet = exp(-axisDist * axisDist * 6.2) * exp(-abs(pos.y) * 0.65) * smoothstep(0.85, 1.9, abs(pos.y));
                float jetWave = 0.65 + 0.35 * sin(abs(pos.y) * 4.5 - t * 7.2);
                accum += trans * vec3(0.46, 0.58, 1.0) * jet * jetWave * dt * 0.36;
              }

              pos = nextPos;
              vel = nextVel;
            }

            // 锐利光子环 + 空气感扩散 Bloom
            float photonDist = abs(minR - rs * 1.38);
            float ringSharp = exp(-pow(photonDist / 0.048, 2.0)) * (captured ? 0.6 : 1.0);
            float ringHalo  = exp(-pow(max(minR - rs * 1.05, 0.0) / 0.46, 1.2)) * (captured ? 0.0 : 0.88);
            float sideBias  = mix(0.68, 1.72, clamp(0.5 - p.x * 0.72, 0.0, 1.0));
            float appSide   = clamp(0.5 - p.x * 0.82, 0.0, 1.0);

            accum += mix(vec3(1.0, 0.74, 0.30), vec3(0.88, 0.94, 1.0), appSide * 0.68) * ringSharp * 1.65 * sideBias;
            accum += mix(vec3(0.95, 0.40, 0.10), vec3(1.0, 0.76, 0.36), appSide) * ringHalo * 0.5 * sideBias;

            // 电影变形宽银幕水平炫光（Anamorphic Lens Streak — 一眼 120 分的电影感！）
            float streakCore = exp(-pow(p.y / 0.042, 2.0)) * exp(-abs(p.x) * 1.45);
            float streakWide = exp(-pow(p.y / 0.11, 2.0)) * exp(-abs(p.x) * 0.85);
            vec3 streakCol = mix(vec3(1.0, 0.68, 0.28), vec3(0.76, 0.88, 1.0), clamp(0.5 - p.x * 0.9, 0.0, 1.0));
            accum += streakCol * (streakCore * 0.28 + streakWide * 0.14);

            // 背景扭曲星空与深邃星云
            if (!captured) {
              vec3 bg = vec3(0.005, 0.007, 0.022);
              float neb = fbm(vel.xy * 3.8 + vec2(t * 0.035, -t * 0.02));
              bg += mix(vec3(0.05, 0.04, 0.19), vec3(0.16, 0.09, 0.30), neb) * smoothstep(0.28, 0.92, neb) * 0.98;

              vec2 sg = vel.xy * 44.0;
              vec2 sid = floor(sg);
              vec2 sf = fract(sg) - 0.5;
              float rnd = hash21(sid);
              if (rnd > 0.948) {
                float d = length(sf);
                float tw = 0.55 + 0.45 * sin(t * 4.5 + rnd * 96.0);
                vec3 sc = rnd > 0.982 ? vec3(1.0, 0.90, 0.72) : vec3(0.74, 0.86, 1.0);
                bg += sc * smoothstep(0.2, 0.0, d) * tw * 1.28;
              }
              accum += trans * bg;
            }

            // 轻触脉冲能量涟漪 + 开启瞬间的奇点点燃冲击波
            float rp = length(uv);
            float pulseRing = exp(-pow((rp - (0.22 + (1.0 - u_pulse) * 0.88)) / 0.036, 2.0)) * u_pulse;
            accum += vec3(1.0, 0.86, 0.54) * pulseRing * 1.05;

            float igniteFlash = exp(-pow((rp - (1.0 - u_ignite) * 1.1) / 0.12, 2.0)) * (1.0 - u_ignite);
            accum += vec3(1.0, 0.90, 0.68) * igniteFlash * 0.85;
            accum *= mix(0.32, 1.2, u_ignite);

            vec3 col = aces(accum * 1.2);
            col = pow(col, vec3(0.92));

            float dither = (hash21(gl_FragCoord.xy + fract(t) * 100.0) - 0.5) * 0.006;
            col = clamp(col + dither, 0.0, 1.0);

            gl_FragColor = vec4(col, 1.0);
          }
        `;

        function compileShader(gl, type, source) {
          const sh = gl.createShader(type);
          gl.shaderSource(sh, source);
          gl.compileShader(sh);
          if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
            console.warn("BlackHole shader compile error:", gl.getShaderInfoLog(sh));
            gl.deleteShader(sh);
            return null;
          }
          return sh;
        }

        let gl = null;
        let program = null;
        let uniforms = null;
        let useWebGL = false;

        try {
          gl = glCanvasEl.getContext("webgl", {
            alpha: false,
            antialias: false,
            depth: false,
            stencil: false,
            powerPreference: "high-performance",
            preserveDrawingBuffer: false
          });
          if (gl) {
            const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
            const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
            if (vs && fs) {
              program = gl.createProgram();
              gl.attachShader(program, vs);
              gl.attachShader(program, fs);
              gl.linkProgram(program);
              if (gl.getProgramParameter(program, gl.LINK_STATUS)) {
                gl.useProgram(program);
                const buf = gl.createBuffer();
                gl.bindBuffer(gl.ARRAY_BUFFER, buf);
                gl.bufferData(
                  gl.ARRAY_BUFFER,
                  new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
                  gl.STATIC_DRAW
                );
                const loc = gl.getAttribLocation(program, "a_pos");
                gl.enableVertexAttribArray(loc);
                gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

                uniforms = {
                  res:     gl.getUniformLocation(program, "u_res"),
                  time:    gl.getUniformLocation(program, "u_time"),
                  pointer: gl.getUniformLocation(program, "u_pointer"),
                  pulse:   gl.getUniformLocation(program, "u_pulse"),
                  ignite:  gl.getUniformLocation(program, "u_ignite")
                };
                gl.viewport(0, 0, glCanvasEl.width, glCanvasEl.height);
                useWebGL = true;
              }
            }
          }
        } catch (err) {
          useWebGL = false;
        }

        const particles = [];
        const P_COUNT = 90;

        function resetParticle(pt, randomR) {
          pt.r = randomR ? (0.28 + Math.pow(Math.random(), 0.7) * 0.98) : (0.98 + Math.random() * 0.3);
          pt.angle = Math.random() * Math.PI * 2;
          pt.speed = (2.8 + Math.random() * 1.95) / Math.pow(pt.r, 1.1);
          pt.infall = 0.10 + Math.random() * 0.13;
          pt.tilt = 0.155 + (Math.random() - 0.5) * 0.05;
          pt.size = 0.75 + Math.random() * 1.35;
          pt.alpha = 0.48 + Math.random() * 0.52;
          pt.kind = Math.random() < 0.7 ? "gold" : "ice";
          pt.flare = Math.random() > 0.88;
        }

        for (let i = 0; i < P_COUNT; i++) {
          const pt = {};
          resetParticle(pt, true);
          particles.push(pt);
        }

        function drawFlare(c, x, y, r, color, alpha) {
          c.save();
          c.translate(x, y);
          c.globalAlpha = alpha;
          c.fillStyle = color;
          c.beginPath();
          c.moveTo(0, -r * 2.0);
          c.quadraticCurveTo(0.2 * r, -0.2 * r, r * 2.0, 0);
          c.quadraticCurveTo(0.2 * r, 0.2 * r, 0, r * 2.0);
          c.quadraticCurveTo(-0.2 * r, 0.2 * r, -r * 2.0, 0);
          c.quadraticCurveTo(-0.2 * r, -0.2 * r, 0, -r * 2.0);
          c.closePath();
          c.fill();
          c.restore();
        }

        function drawParticles(dt, px, py) {
          fxCtx.clearRect(0, 0, CSS_W, CSS_H);

          const cx = CSS_W * 0.5;
          const cy = CSS_H * 0.5;
          const unit = CSS_H;
          const bhPx = 21.8;
          const tilt = 0.105 - px * 0.085;
          const cosT = Math.cos(tilt);
          const sinT = Math.sin(tilt);
          const yScaleMod = Math.max(0.1, 0.17 - py * 0.05);

          fxCtx.save();
          fxCtx.globalCompositeOperation = "lighter";

          for (let i = 0; i < particles.length; i++) {
            const pt = particles[i];
            const prevAngle = pt.angle;
            const prevR = pt.r;

            pt.angle -= pt.speed * dt;
            pt.r -= pt.infall * dt * (1.0 + 0.72 / Math.max(pt.r, 0.24));

            if (pt.r < 0.23) {
              resetParticle(pt, false);
              continue;
            }

            const yTilt = pt.tilt * (yScaleMod / 0.16);
            const x1 = Math.cos(pt.angle) * pt.r * unit * 1.07;
            const y1 = Math.sin(pt.angle) * pt.r * unit * yTilt;
            const x0 = Math.cos(prevAngle) * prevR * unit * 1.07;
            const y0 = Math.sin(prevAngle) * prevR * unit * yTilt;

            const rx1 = cx + (x1 * cosT - y1 * sinT);
            const ry1 = cy + (x1 * sinT + y1 * cosT);
            const rx0 = cx + (x0 * cosT - y0 * sinT);
            const ry0 = cy + (x0 * sinT + y0 * cosT);

            const isBehind = Math.sin(pt.angle) < 0;
            const distCenter = Math.hypot(rx1 - cx, ry1 - cy);
            if (isBehind && distCenter < bhPx) continue;

            const dopp = Math.max(0.32, Math.min(1.5, 0.9 - (rx1 - cx) / 124));
            const fadeR = Math.min(1, (pt.r - 0.23) / 0.08) * Math.min(1, (1.28 - pt.r) / 0.24);
            const alpha = pt.alpha * fadeR * dopp * igniteNow;
            if (alpha <= 0.025) continue;

            const color = pt.kind === "gold"
              ? (dopp > 1.02
                  ? `rgba(255, 248, 220, ${Math.min(1, alpha).toFixed(3)})`
                  : `rgba(255, 170, 62, ${Math.min(1, alpha).toFixed(3)})`)
              : `rgba(190, 220, 255, ${(alpha * 0.84).toFixed(3)})`;

            fxCtx.strokeStyle = color;
            fxCtx.lineWidth = pt.size;
            fxCtx.lineCap = "round";
            fxCtx.beginPath();
            fxCtx.moveTo(rx0, ry0);
            fxCtx.lineTo(rx1, ry1);
            fxCtx.stroke();

            if (pt.flare && dopp > 0.95) {
              drawFlare(fxCtx, rx1, ry1, pt.size * 1.45, color, Math.min(1, alpha * 0.92));
            }
          }

          fxCtx.restore();
        }

        function drawFallbackBlackHole(t) {
          const cx = CSS_W * 0.5;
          const cy = CSS_H * 0.5;
          fxCtx.fillStyle = "#03040a";
          fxCtx.fillRect(0, 0, CSS_W, CSS_H);
          const g = fxCtx.createRadialGradient(cx - 10, cy, 12, cx, cy, 94);
          g.addColorStop(0, "rgba(255, 236, 188, 0.7)");
          g.addColorStop(0.45, "rgba(248, 138, 34, 0.3)");
          g.addColorStop(1, "rgba(28, 22, 74, 0)");
          fxCtx.fillStyle = g;
          fxCtx.fillRect(0, 0, CSS_W, CSS_H);
          fxCtx.fillStyle = "#020205";
          fxCtx.beginPath();
          fxCtx.arc(cx, cy, 22, 0, Math.PI * 2);
          fxCtx.fill();
          fxCtx.strokeStyle = "rgba(255, 238, 194, 0.98)";
          fxCtx.lineWidth = 2.4;
          fxCtx.beginPath();
          fxCtx.ellipse(cx, cy, 98 + Math.sin(t * 2.8) * 2, 11, 0.1, 0, Math.PI * 2);
          fxCtx.stroke();
        }

        let active = false;
        let rafId = null;
        let lastTime = 0;
        let simTime = 0;

        let pointerTargetX = 0;
        let pointerTargetY = 0;
        let pointerX = 0;
        let pointerY = 0;
        let pulse = 0;
        let igniteNow = 0;

        function render(now) {
          if (!active || document.hidden) {
            rafId = null;
            return;
          }
          if (!lastTime) lastTime = now;
          const dt = Math.min((now - lastTime) / 1000, 0.05);
          lastTime = now;
          simTime += dt;

          pointerX += (pointerTargetX - pointerX) * Math.min(1, dt * 8);
          pointerY += (pointerTargetY - pointerY) * Math.min(1, dt * 8);
          pulse *= Math.exp(-dt * 2.3);
          igniteNow += (1 - igniteNow) * Math.min(1, dt * 4.2);

          if (useWebGL) {
            gl.uniform2f(uniforms.res, glCanvasEl.width, glCanvasEl.height);
            gl.uniform1f(uniforms.time, simTime);
            gl.uniform2f(uniforms.pointer, pointerX, pointerY);
            gl.uniform1f(uniforms.pulse, pulse);
            gl.uniform1f(uniforms.ignite, igniteNow);
            gl.drawArrays(gl.TRIANGLES, 0, 6);
            drawParticles(dt, pointerX, pointerY);
          } else {
            drawFallbackBlackHole(simTime);
          }

          rafId = requestAnimationFrame(render);
        }

        function start() {
          if (!active || document.hidden || rafId !== null) return;
          lastTime = 0;
          rafId = requestAnimationFrame(render);
        }

        function stop() {
          if (rafId !== null) {
            cancelAnimationFrame(rafId);
            rafId = null;
          }
          lastTime = 0;
        }

        function handlePointerMove(e) {
          if (!active) return;
          const rect = containerEl.getBoundingClientRect();
          pointerTargetX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          pointerTargetY = ((e.clientY - rect.top) / rect.height) * 2 - 1;
        }

        function handlePointerLeave() {
          pointerTargetX = 0;
          pointerTargetY = 0;
        }

        function handlePointerDown(e) {
          if (!active) return;
          handlePointerMove(e);
          pulse = 1.0;
          if (navigator.vibrate) {
            try { navigator.vibrate(12); } catch (_) {}
          }
        }

        containerEl.addEventListener("pointermove", handlePointerMove);
        containerEl.addEventListener("pointerleave", handlePointerLeave);
        containerEl.addEventListener("pointerdown", handlePointerDown);

        return {
          setActive(flag) {
            active = !!flag;
            if (active) {
              igniteNow = 0.08;
              pulse = 0.94;
              start();
            } else {
              stop();
              pointerTargetX = 0;
              pointerTargetY = 0;
            }
          },
          syncVisibility() {
            if (document.hidden) stop();
            else if (active) start();
          },
          isRunning() {
            return rafId !== null;
          },
          destroy() {
            stop();
            containerEl.removeEventListener("pointermove", handlePointerMove);
            containerEl.removeEventListener("pointerleave", handlePointerLeave);
            containerEl.removeEventListener("pointerdown", handlePointerDown);
            if (gl) {
              try {
                const lose = gl.getExtension("WEBGL_lose_context");
                if (lose) lose.loseContext();
              } catch (_) {}
            }
          }
        };
      }

  function mount(opts) {
    opts = opts || {};
    var container = typeof opts.container === "string" ? document.querySelector(opts.container) : opts.container;
    if (!container || !container.appendChild) {
      throw new Error("FXSliders.Universe.mount: 缺少有效的 opts.container（DOM 元素或选择器字符串）");
    }
    if (!document.getElementById(STYLE_ID)) {
      var st = document.createElement("style");
      st.id = STYLE_ID;
      st.textContent = CSS;
      document.head.appendChild(st);
    }
    liveCount++;
    instances++;

    // 在容器内创建包裹节点（便于 destroy 完整清理）
    var host = document.createElement("div");
    host.className = "fx-mu-host";
    host.innerHTML = CARD_HTML;
    container.appendChild(host);
    var cardEl = host.querySelector(".mu-card");

    // 给火箭火焰渐变分配本实例唯一的 id（避免多实例引用冲突）
    var gradEl = cardEl.querySelector("linearGradient");
    var gradId = "mu-rocket-grad-" + instances;
    if (gradEl) gradEl.id = gradId;
    var flameEl = cardEl.querySelector(".mu-rocket-flame");
    if (flameEl) flameEl.style.fill = "url(#" + gradId + ")";

    var rocketBtn = cardEl.querySelector(".mu-rocket-btn");
    var modeLabelEl = cardEl.querySelector(".mu-mode-label");
    var modeCaptionEl = cardEl.querySelector(".mu-caption");

    var captionText = opts.caption != null ? String(opts.caption) : "思考强度";
    var bhLabel = opts.bhLabel != null ? String(opts.bhLabel) : "Pro Max";
    var bhCaption = opts.bhCaption != null ? String(opts.bhCaption) : "宇宙核心";
    var userOnChange = typeof opts.onChange === "function" ? opts.onChange : null;
    var userOnModeChange = typeof opts.onModeChange === "function" ? opts.onModeChange : null;

    var masterActive = false;
    var isBlackHoleMode = false;
    var destroyed = false;
    var labelSwapTimer = null;

    function updateModeLabel(text, caption) {
      if (labelSwapTimer) clearTimeout(labelSwapTimer);
      modeLabelEl.classList.add("is-swap");
      labelSwapTimer = setTimeout(function () {
        labelSwapTimer = null;
        if (destroyed) return;
        modeLabelEl.textContent = text;
        if (caption) modeCaptionEl.textContent = caption;
        modeLabelEl.classList.remove("is-swap");
      }, 110);
    }

    function setLevelVisualSilent(idx) {
      slider.setIndexSilent(idx);
      if (!isBlackHoleMode) {
        modeLabelEl.textContent = slider.getLabel();
        modeLabelEl.classList.remove("is-swap");
        modeCaptionEl.textContent = captionText;
      }
    }

    var slider = createJewelGlassSlider({
      cardEl: cardEl,
      wrapEl: cardEl.querySelector(".jg-track-wrap"),
      thumbEl: cardEl.querySelector(".jg-thumb"),
      prismEl: cardEl.querySelector(".jg-thumb__prism"),
      activeBarEl: cardEl.querySelector(".jg-active-bar"),
      flowCanvasEl: cardEl.querySelector(".jg-flow-canvas"),
      sparkCanvasEl: cardEl.querySelector(".jg-spark-canvas"),
      ticksEl: cardEl.querySelector(".jg-ticks"),
      labelsEl: cardEl.querySelector(".jg-labels"),
      initialIndex: toLevel(opts.initialLevel != null ? opts.initialLevel : 1),
      labels: opts.labels,
      onChange: function (idx, name) {
        if (!isBlackHoleMode) updateModeLabel(name, captionText);
        if (userOnChange) userOnChange(idx, name);
      }
    });

    var blackHole = createBlackHoleProMax({
      containerEl: cardEl.querySelector(".mu-blackhole-layer"),
      glCanvasEl: cardEl.querySelectorAll(".bh-canvas")[0],
      fxCanvasEl: cardEl.querySelectorAll(".bh-canvas")[1]
    });

    // 挂载后先保持静止（初始画面已在模块内绘制完毕）
    slider.setActive(false);
    blackHole.setActive(false);
    cardEl.classList.add("mu-paused");
    modeLabelEl.textContent = slider.getLabel();
    modeCaptionEl.textContent = captionText;

    function setBlackHoleMode(enabled) {
      if (destroyed) return;
      isBlackHoleMode = !!enabled;
      cardEl.classList.toggle("is-blackhole", isBlackHoleMode);
      rocketBtn.setAttribute("aria-pressed", String(isBlackHoleMode));

      if (isBlackHoleMode) {
        slider.setActive(false);
        blackHole.setActive(masterActive);
        updateModeLabel(bhLabel, bhCaption);
      } else {
        blackHole.setActive(false);
        if (masterActive) slider.setActive(true);
        updateModeLabel(slider.getLabel(), captionText);
      }
      if (userOnModeChange) userOnModeChange(isBlackHoleMode);
    }

    function onRocketClick() {
      if (destroyed || !masterActive) return;
      setBlackHoleMode(!isBlackHoleMode);
      if (navigator.vibrate) { try { navigator.vibrate([10, 18, 16]); } catch (_) {} }
    }
    rocketBtn.addEventListener("click", onRocketClick);

    function onVisibility() {
      if (destroyed) return;
      slider.syncVisibility();
      blackHole.syncVisibility();
    }
    document.addEventListener("visibilitychange", onVisibility);

    var resizeObs = null;
    if (typeof ResizeObserver !== "undefined") {
      resizeObs = new ResizeObserver(function () {
        if (destroyed || !masterActive) return;
        if (!isBlackHoleMode) slider.resize();
      });
      resizeObs.observe(cardEl);
    }

    if (opts.blackHoleMode) setBlackHoleMode(true);

    return {
      el: cardEl,
      setLevel: function (v) {
        if (destroyed) return;
        setLevelVisualSilent(toLevel(v));
      },
      getLevel: function () { return slider.getIndex(); },
      getIndex: function () { return slider.getIndex(); },
      setBlackHoleMode: setBlackHoleMode,
      isBlackHoleMode: function () { return isBlackHoleMode; },
      setActive: function (flag) {
        if (destroyed) return;
        masterActive = !!flag;
        cardEl.classList.toggle("mu-paused", !masterActive);
        if (masterActive) {
          if (isBlackHoleMode) blackHole.setActive(true);
          else slider.setActive(true);
        } else {
          slider.setActive(false);
          blackHole.setActive(false);
        }
      },
      destroy: function () {
        if (destroyed) return;
        destroyed = true;
        masterActive = false;
        if (labelSwapTimer) clearTimeout(labelSwapTimer);
        labelSwapTimer = null;
        if (resizeObs) resizeObs.disconnect();
        document.removeEventListener("visibilitychange", onVisibility);
        rocketBtn.removeEventListener("click", onRocketClick);
        slider.destroy();
        blackHole.destroy();
        host.remove();
        if (--liveCount === 0) {
          var st = document.getElementById(STYLE_ID);
          if (st) st.remove();
        }
      }
    };
  }

  var api = { mount: mount };
  if (typeof window !== "undefined") {
    window.FXSliders = window.FXSliders || {};
    window.FXSliders.Universe = api;
  }
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();

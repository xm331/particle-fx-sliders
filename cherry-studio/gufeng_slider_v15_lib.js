/**
 * ============================================================================
 * 古风 · 展卷山岚 · 金莲极境 —— 思考强度滑杆 v15.0.0（固定五名 关低中高极 + 立体金莲 + 双飞金绸）
 * 视觉/材质/WebGL 山水 1:1 沿用原版；档位按序号对号入座固定名（2档低高/3档低中高/4档关低中高/5档关低中高+折扇极）；新排版=左上大档字、右侧古诗、无红印章。
 * 零依赖、零框架、零 CDN，单文件即可嵌入任何网页 / H5 / Electron / WebView2 / 插件 / React / Vue 宿主。
 * ----------------------------------------------------------------------------
 * 【档位规则（滑轨格数跟着真实档数走）】
 *   2 档 → 滑轨 2 格：低 / 高                      （无折扇）
 *   3 档 → 滑轨 3 格，一档一格                    （无折扇）
 *   4 档 → 滑轨 4 格，一档一格                    （无折扇）
 *   5 档 → 滑轨 4 格（关/低/中/高）+ 顶部折扇「极」（折扇进极境：长卷尽展 + 靛青夜空 + 星河灯火）
 *   6 档及以上 → 由调用方先均匀抽 5 个代表档（首尾必留）再传进来，按 5 档渲染
 *   铺卷规则：
 *     - 滑轨拖到最右可拖档（如 5 档模型的第 4 格「高」）：画轴滑出隐去、长卷顺滑摊开铺满，山水缓慢流动；
 *     - 5 档模型点折扇进「极」：长卷瞬间铺开 + explode 瞬间炸开（流星金芒/金箔/金莲/流光）+ 极境夜色星河快速流动。
 * ----------------------------------------------------------------------------
 * 【一、最快上手】
 *   <div id="slider-box"></div>
 *   <script src="./gufeng_slider_v14_lib.js"></script>
 *   <script>
 *     var ctrl = window.FXSliders.GuFeng.mount({
 *       container: '#slider-box',        // 元素或 CSS 选择器都行
 *       initialLevel: 0,                 // 初始档位下标
 *       labels: ['关','低','中','高','极'], // 2~5 个，长度决定几档；不传 = 默认 5 档
 *       poems:  ['止水无波','微岚初起','流云出岫','气象万千','千里江山'],
 *       seals:  ['关','低','中','高','极'], // 印章字，可省（默认取 labels 首字）
 *       onChange: function (level) { ... }     // 用户拖 / 键盘 / 点折扇改档，level 为 0 起的下标
 *     });
 *     ctrl.setActive(true);              // 常驻页面请开动画；弹窗关闭时 setActive(false)
 *   </script>
 *   （同时挂 window.GuFengEffortSlider 兼容旧名；也支持 CommonJS require()）
 *
 * 【二、mount(options) 参数】
 *   container    : HTMLElement 或 CSS 选择器（必填）
 *   initialLevel : number（可选，默认 0）
 *   labels       : string[]（可选，2~5 个；默认 5 档 ['关','低','中','高','极']）
 *   poems        : string[]（可选，同长度；不传默认 '气象万千'）
 *   seals        : string[]（可选，同长度；决定右侧红印章字）
 *   title        : string（可选，左上书法标题，默认 '神思'）
 *   subtitle     : string（可选，标题下小字，默认 '思考强度'）
 *   onChange     : function(level)（可选，仅用户交互触发；setLevel 不触发）
 *
 * 【三、ctrl 方法】
 *   ctrl.setLabels(labels, poems, seals) : 运行中换档位（切模型用；长度 2~5，自动重排刻度与折扇显隐）
 *   ctrl.setLevel(level)                 : 外部同步档位，不触发 onChange
 *   ctrl.getLevel()                      : 当前档位下标 0..(档数-1)
 *   ctrl.setActive(bool)                 : 开关动画循环
 *   ctrl.destroy()                       : 销毁并清理（可重复调用）
 *   ctrl.el                              : 根 DOM 节点
 * ============================================================================
 */
(function () {
  'use strict';

  var STYLE_ID = 'gs-effort-style';
  var NAMES = ['关', '低', '中', '高', '极'];
  var POEMS = ['止水无波', '微岚初起', '流云出岫', '气象万千', '千里江山'];
  var SEALS = ['关', '低', '中', '高', '极'];
  var MAXL = 4; // 当前模型最高档索引，由 setLabels 按真实档数更新
  var TRACK_MAX = 3; // 滑杆轨道最高格（5 档模型时轨道 0~3，极档走折扇）
  var R = 22; // 滑块中心到轨道两端的距离
  var instances = 0;

  // 字体：Ma Shan Zheng，(c) 2018 The Ma Shan Zheng Project Authors，SIL Open Font License 1.1
  // http://scripts.sil.org/OFL —— 仅子集化保留本组件用到的汉字
  var FONT_CSS = "@font-face{font-family:'gs-brush';src:url(data:font/woff2;base64,d09GMgABAAAAAANMAA4AAAAABhQAAAL7AAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGyAcIAZgADQRCAqDOIJqATYCJAMGCwYABCAFg14HIAwHG8oEUVQtMhQ/D2xjeKNhqGHZjmPR0GE9+FKllH4aPhr+KHqK4Ps1dN/9CxAoIOEiCXzYmagIE3YZDyhZU2urG2EKeBatbf49ZAE24pK0mUoO5EuJzDz7yxM8EkmR+PeWCEY5lLlvMJEDpURbrBf61E2OBiX0ywo5kbfWwr8XaZ+3McJAX0ugi7IQClDTbYKQezrsEBEJGeHV5wlU6mbGTU7nalDlUBRAaT9PXyIS2U4WCRbcttjkDy/TyrWtrmTTYP5669J0KmohfQQgIH5nP0E/HhkSmglCSFE/yMvB8nhRqOHsswAnEl5HBydvcnYFnAC3QTpIEHAKOrDaMfoYr5HPxw4taY9atC1jLWNjTey2VgxAU42yJn1HMUAzo53R3IxZbrw6Ot4Vq7G3sRRoc6alPd3cjnBJ7TmywUZaI7Dewhi/ETS36EysWHgoI8o6woaHMYOtvE4WSz6E1Y6BSpUtzJYeZssMuKyZsR4agVm+kgG0wUZ+E72J3URvG7JQZWXkB3Gh4jwY4rs1JEkfDGIm6jIfW3BWvb9bN84t5DokIh2gnFoKQQSUa1xwW8Yl2zEckh8NypHLYYnOerIQEhJLquBGmBTZ2YOHcFhsG6NFY4/3lWdzrGqaWO9zs6yU21yOOjp9q/krSFIem0KjQ+lo1BucWHDY8fHlL3MxyLCGt2NLkCtJFEKOA5O4gn0I2PpPoDZQq0sDGTIYywEgkHkm/nhbRNtvqJQ+4CV78QK+Rmx0YP8mVQqCUhkIPoBuFXS38mdOxHwbo/BdwvUyOyqzShB5Ba4hAKHTF2RqvYJkwg/kRkIDJTojc06pgRhIOzp5u1hbWrkhfl4+UaQWS3Nx3ljVythBB1cdLJGSi6ONuakbknR3s3J0cUWsvVTEJ1dxHh5L65robsJt6mifUUdBLu3MLXYObq489sau6PLHsz0VEaYEp+LeZuluZ+zCz83LKyChoy0rLTFpwdXQlbREYA3z0WztWLfYQ/AygZkVR/zyt/FfdZrXAw==) format('woff2');unicode-range:U+4E2D;}@font-face{font-family:'gs-brush';src:url(data:font/woff2;base64,d09GMgABAAAAAAQEAA4AAAAABzAAAAOzAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGyAcIAZgADQRCAqFVIQ0ATYCJAMGCwYABCAFg14HIAwHG5QFCB6FcZsTYguV6nynzgMhHr7fr53731/ELRSPYiGJJhqVIVRCJAWxSIYQ2QQhrw7O7WKh4ou4JDzdDRFLr4lMShz/njXZlEpe2wVwttM7B0vi60BPncpPuVAugPM8yBEZa3WCjWlrYQkr3K2x0kKuFZBrnimivTGzEHUisqi+9vUEWoyJg7d3p88HSg71/wBix/N0F7sJONmD2WKQI39YXCiHDxikyaiT4wnj4GcFjpL47vplgNI/dgAkIEpmP4ApCABJ64MRQDFTIO8Nzh7/14UWtQlg0IJVOynByBmnRLQCAV6fZk4s25REMD16upvWh3v4NztE6+hoknXnqhDXj+tDUdgZblEdMvUQBR60Pz0/PMAQUOGY0CA1NSHuTFCohSGYEAieRwXEQxAvoU5nO/UujO3EzpBsKsmSLA2BhGLd3PTxg6NZcw59wN0ulSjPNrFBpgbE2YchjglgdP60nmZciUV9UQg5xWb3r3agycCmZVwcwRBMgMVpCO3VccbAIEeGIRICUgIkDdYFv3eeochAloyVdHdPjnaJpiGgaAkVuId6RlLroL7RTCCY8Nnoc47jLpXlqTOHFn8B+zNB2N4s1w/4qVH4rlvN2v63jZMObzyg0rn1WxgdeN9nFm/q1sfRumE398bvli7tPP+4oUxMQS8MAaYVioupWg2Mb1CRUOC3dsDADIHgVZz7dLGgQMDnzyxO5E1atZgowCfcL9d7LhpwR6g2SOvtk9vtfxnY3Sf6bfB1ciI35osu8XiiI0XVJN81sYcv9/tfk3sPXDTGO3TtK5iB+bS2ZrLX855e63VZm+I16+3p7UsPzSckowcF4RHjZ5fm7e3oKYLT3Z0BG7Hlv0gpkt3IT64RjrmGYaPNq9OuW8Qy8SiB4KdYqunn1q+ozscwRmOXSThVHdjWbwqi97m7ClvnnsWzHsy+gg11BAgCma9O0bgbq5TDv4pw/AUA35vsJgD+1KIgWNRv46dxb4A0yNLyb2ZDsNWeF2C0INXzsOiplqT8HD3V6AQqcjHwBNCKCiO+VKbDD5Vs+VO5lTBSBSMx/nMNFmKlvqOTt4u1pZUboKyopAmQrMwBNJ9oxXdgsPaDJYDT7qONuSnSrrvnYtjRxdVIFrMod3LVVlCwtHazcjeRN3W0p6zXjortzC20Q1S78nTPV6kf+hipvRyATYBfRDC3dLfjuyjLKyqq6DDohvo6R+3IVSzatQugUMzPLtaOCaV9FY0ByjDVg6Gs8wX7fyGddw0=) format('woff2');unicode-range:U+5C9A;}@font-face{font-family:'gs-brush';src:url(data:font/woff2;base64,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) format('woff2');unicode-range:U+5173,U+51FA,U+5EA6,U+5FAE,U+65E0,U+9AD8;}@font-face{font-family:'gs-brush';src:url(data:font/woff2;base64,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) format('woff2');unicode-range:U+4E07,U+6C14,U+6C34,U+6D41,U+8D77,U+91CC;}@font-face{font-family:'gs-brush';src:url(data:font/woff2;base64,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) format('woff2');unicode-range:U+4E91,U+4F4E,U+5C71,U+5F3A,U+6C5F,U+795E,U+8003;}@font-face{font-family:'gs-brush';src:url(data:font/woff2;base64,d09GMgABAAAAAAPIAA4AAAAABtgAAAN2AAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGyAcIAZgADQRCAqEfIN4ATYCJAMGCwYABCAFg14HIAwHG1gFCB6HcUyyyOWoVMpjH0G23Ozf/lM08TiBw7YiBcriCcYRTzxdmP7zedb7aTJEmhEzANAuGQykBW+QT3slLraJWIlfEY0QOULxbQ3TR7yn/f2pmkfBXATeeZAj9Clr4QQei8c0DFB4tdVeeaPXCsiF/822MepdOhgSIiaf2KmvJ4AubbrQICQqCQQ44P8fAHL7WV6hI0CAaoulAWHo58UGrLADw7SVLebBgfDPWjxuFNT93wNQLqgZCAGIF/YD6MMAUKQeCoLF6UOmEVjt/v+fnMkUIAESinxF0OKTdziFT4AILOcoiZbLHV2V3X9Gnb0uZ6k+eKhPye5XZ4W83iQvHDRhz4BoSHusMQxJOm1NqfWRHBK7PfSf0R3Q4gc3kZgX8uomIGLU2SdITC7QvOz+1EL+hPq0NTu0xjo/emTOjiX1PaQYasns9DsXXCRnhHzQPpmt0yCaIjmSm1j/nwExyY0IxQjR5wz62VmaNpokuS21OXJGiz9Hu/K87uPky2pMP9XH0rQ6K5qT2Tf1UI1h90+DiJXdPyjkN5FYa/AJySVxj7mrokei/fQs/ymSNkUSRqpkW4qWiy2NHU8iKUpcoCGlYZWmkZx1WVFS4iOlcynifnunKXHr0NZxfUmVr8XqxY9l8aPl3R5lyoakVUDjT2k3135lx2CKwFsDrrwn5HB+x0d1f25VNByrVXIyWz6A0u50VWxy0ooYd2Gwh4P58ZJS2R80TaPvY5hynayM9fZG9+73sornrXM826UIHR3JhFLVxH+quAqGlF/uXPvsUEj/YOh4K0NBwcCliDQVgVsmbZDYm6PgIimpQ0ToSBtSFtLYdQKrdznsISeXEihZrOZ69YcuERfoJqkUqCORijsDQACVS4ffXgvMVfT6KiUQfADgWLF1A4Bz6rlBsKFUTmHrABoYQIAfSVKUPfEVRorA3wE2Gv8F4PWaddSSgYZSGsAe4AkRTScRo+AuCnh5jTiL0ESCZgRdL8E0csCFZo9Vq9bYAQd27LmdUlIA5Uq0VKCRmvwQndRAXD2JOqWcdX+HXQOtNsCsmbAy29hs2SrVSt7zkNEUQiNdKYRqg1IFTXYbXbXUpqdfRfyWAQyBX8RXqh0GqZXFhh07jjxl+PK4nK0m1I6mqinAjZV7uy0sCPIuhA7N8P2HwEH8gP7vXMMPAgA=) format('woff2');unicode-range:U+5CAB;}@font-face{font-family:'gs-brush';src:url(data:font/woff2;base64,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) format('woff2');unicode-range:U+521D,U+5343,U+601D,U+6781,U+6B62,U+8C61;}@font-face{font-family:'gs-brush';src:url(data:font/woff2;base64,d09GMgABAAAAAARQAA4AAAAAB5AAAAP9AAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGyAcIAZgADQRCAqGNIR6ATYCJAMGCwYABCAFg14HIAwHG9oFCB6FTdlb+EiHyWR0PjLVTyee5zn83ffXok9/05hAH4uicAMl1ImiNJJOIHEBt4H3VU5dm4NOGkl2AAgKLBXxBIYSszN+FZBHtyFW4iuikfoRimj7EZGSiBH//0/VfMoJDYF3PMgReZT8m6Sb5sIxfSwsYUFD3dQN0lP0gmptsxEyj0GBQ+LaxCT27OcJGgZs8PZSsopAUIL//wAwd7xUvJtFIKJwzS8DwoHfLudgxQ+MXjPu+Cg5Ef6uR+1NQd//WQDFz4wEQiBfhR+Y4ANRRBd+YApNRElJ7eL5//9hWWoLPEBYXkbKZUookz5AtgDsU1Du4lqZrJLd4BzsvkmpQMhp7XrCg6EIppRdt49ctwmnNRjaqD/HZXMAQ6iKN+jYYZfaYO42IJVajKSd17myXTovGICQXBsf24utvUoiIHlJzs7F0doH5NGtbZzDGI4Dsng4o2340iGcVpLvBK09i6H1Lus3688piNmsmuOmTVrrhOYQDBt5RefLsoTPZuo4NUczh9tKop0chm5ia93ektt7iWBU8vPpDaVnLFmWR23ZgtMbOQXSWiEOx313UFtYudpyjeWYLlWveMjahrsrOCsrD3r9YbntCkdH/TlnMUQwBFFMrScYBCSGOKXBXF0Ro71KNL7pGP4mO3jUmqg7+3lkwqyUpFUL9vMTS68evWbY9OfII21Ao8QsMqFA1NHhJBJa7XqW2vrhZu78XAxktwkFPOGTkvRiOVssHoBPdPZG0REcLBhhmDn68FX/ppwrsiajE2K9LQOFF41e1DGppbFdaGBs2RT4pBUaxPkm+Qv5GY5Tv1ENB5zzHUxlG36dHH+9QSDl/lw5rf/2MNuFp3jhkBpsv05emj5thZvz7XmSVIm0SBw1ID6qexGWifp1h66UfOlfosNLxxzCzfa5hGUPrevaKORLhCamuS3UeLw23TpLpdw3LIqe7Lx33o9It+DronRi/VKR/tX9u2qxODCQm16Hnp09LxB4RshMbJrmckUbmL+GkseX+ZiBaZmZm4gv9U3wv9RSaTSnye2+S6tIUCERngeCgodn9mp1rSzqqyAQvIDHjr1XAB+lRzTg8L9acFxgD6CiEHb+BE9pPDa8YBCSuwKHmnosQRSfIKeqjtFS0gPuAO4oevZTQccTFe3co5JlLKisl6TnK6apAWgye6waldoOCODHX5iiiIgiPBviqSGjFOxRceTFeyetQoZ0vEPStUmwie+WzOicbWy+Q7ZVMxl2wDSNJgNlj0mv6xVKk9Fuo+uGbPXq64vfigEsA8D1z1UOPWRl8eHHT6BIFRIOiCm2WqNmTFu1DiAbKvbONqaAWz6PwhTN2P1rIED3Pe//9J3C+QAA) format('woff2');unicode-range:U+6CE2;}";

  var CSS = [
    '.gs-card{position:relative;width:100%;max-width:320px;box-sizing:border-box;margin:4px auto;padding:12px 16px 7px;',
    'border-radius:16px;background:linear-gradient(165deg,#14251f,#0a1412 70%);',
    'border:1px solid rgba(212,178,108,.42);box-shadow:0 10px 26px rgba(5,14,12,.38),inset 0 1px 0 rgba(255,238,196,.08);',
    'user-select:none;-webkit-user-select:none;-webkit-app-region:no-drag;color:#e8dcb8;',
    'font-family:\'gs-brush\',"KaiTi",serif;}',
    '.gs-card::after{content:"";position:absolute;inset:4px;border:1px solid rgba(212,178,108,.16);border-radius:12px;pointer-events:none;}',
    '.gs-head{display:flex;justify-content:space-between;align-items:center;padding:0 3px 11px;}',
    '.gs-brand{display:flex;flex-direction:column;align-items:flex-start;}',
    '.gs-title{font-family:\'gs-brush\',"KaiTi",serif;font-size:25px;line-height:25px;letter-spacing:2px;min-height:25px;',
    'background:linear-gradient(165deg,#fff5d2 15%,#e6c06c 50%,#a57c34 70%,#f6dea0);-webkit-background-clip:text;background-clip:text;color:transparent;}',
    '.gs-sub{font-style:normal;font-size:11px;line-height:11px;letter-spacing:3px;color:rgba(160,202,186,.62);}',
    // 小折扇：平时半掩，悬停舒一点，启用时全开生辉
    '.gs-ultra{position:absolute;left:50%;top:8px;width:54px;height:42px;margin-left:-27px;padding:0;z-index:2;',
    'cursor:pointer;border:0;background:none;outline:none;-webkit-app-region:no-drag;--open:.6;}',
    '.gs-fan{display:block;width:54px;height:42px;overflow:visible;transition:transform .25s,filter .35s;',
    'filter:drop-shadow(0 2px 2px rgba(0,0,0,.55));}',
    '.gs-blade{transform:rotate(calc(var(--a) * var(--open)));transition:transform .45s cubic-bezier(.3,1.35,.5,1);}',
    '.gs-ultra:hover{--open:.84;}.gs-ultra:hover .gs-fan{transform:translateY(-1px);}',
    '.gs-ultra:active .gs-fan{transform:scale(.92);}',
    '.gs-ultra.gs-on{--open:1;}',
    '.gs-ultra.gs-on .gs-fan{filter:drop-shadow(0 0 4px rgba(255,214,120,.95)) drop-shadow(0 0 10px rgba(255,190,80,.6));}',
    '.gs-ultra:focus-visible .gs-fan{filter:drop-shadow(0 0 3px #9fe0cc);}',
    '.gs-corner{position:absolute;width:17px;height:17px;fill:none;stroke:#d9b76c;stroke-width:1.1;opacity:.85;pointer-events:none;}',
    '.gs-fx{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;border-radius:15px;}',
    '.gs-aura{position:absolute;inset:-1px;border-radius:17px;pointer-events:none;opacity:0;',
    'box-shadow:0 0 0 2px rgba(255,226,150,.9),0 0 22px 6px rgba(255,196,90,.75),0 0 48px 14px rgba(120,220,190,.35);}',
    '.gs-state{display:flex;align-items:center;justify-content:flex-end;flex:1;min-width:0;padding-left:10px;}',
    '.gs-poem{font-family:\'gs-brush\',"KaiTi",serif;font-size:16px;line-height:26px;letter-spacing:3px;white-space:nowrap;text-align:right;',
    'background:linear-gradient(170deg,#fff4cf 10%,#ebc873 55%,#c99b42 90%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 6px rgba(232,190,95,.32));}',
    '.gs-zone{position:relative;height:89px;cursor:grab;touch-action:none;outline:none;}',
    '.gs-zone.gs-drag{cursor:grabbing;}',
    '.gs-track{position:absolute;left:-9px;right:-9px;top:-5px;height:92px;overflow:hidden;background:#07110f;}',
    '.gs-frame{position:absolute;border-radius:14px;pointer-events:none;',
    'box-shadow:0 0 0 1px rgba(218,184,112,.62),0 0 0 3px rgba(5,12,10,.9),0 0 0 4px rgba(218,184,112,.2);}',
    '.gs-canvas{display:block;width:100%;height:100%;}',
    // 显卡加速不可用时的静态兜底
    '.gs-fallback{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,#163f3c,#4f9f8c 60%,#caa25a);}',
    '.gs-inner{position:absolute;inset:0;border-radius:14px;pointer-events:none;',
    'box-shadow:inset 0 2px 8px rgba(0,0,0,.5),inset 0 0 0 1px rgba(255,236,190,.12);}',
    '.gs-thumb{position:absolute;left:0;top:-1px;width:22px;height:66px;pointer-events:none;will-change:transform;}',
    '.gs-thumb i{position:absolute;display:block;box-sizing:border-box;}',
    '.gs-halo{left:-15px;top:-3px;width:52px;height:72px;',
    'background:radial-gradient(closest-side,rgba(255,224,156,.62),rgba(150,220,196,.2) 55%,transparent);}',
    // 卷起的绢本：左暗右暗中间亮，做出圆柱体积
    '.gs-roll{left:3px;top:8px;width:16px;height:50px;border-radius:3px;overflow:hidden;',
    'box-shadow:-5px 0 9px rgba(0,0,0,.5),4px 0 8px rgba(0,0,0,.45);}',
    '.gs-silk{inset:0;background:repeating-linear-gradient(90deg,transparent 0 6px,rgba(120,92,44,.3) 6px 7px);}',
    '.gs-shade{inset:0;background:linear-gradient(90deg,rgba(52,38,14,.78),rgba(120,92,44,.12) 24%,',
    'rgba(255,255,244,.5) 40%,rgba(120,92,44,.08) 62%,rgba(44,32,12,.8));}',
    '.gs-roll{background:#e6d5a8;}',
    // 上下织锦边
    '.gs-brocade{left:0;width:16px;height:6px;border-top:1px solid #e9c97c;border-bottom:1px solid #e9c97c;',
    'background:linear-gradient(90deg,#0d2b38,#2b6f86 40%,#0b222c);}',
    '.gs-cord{left:0;top:23.5px;width:16px;height:3px;background:linear-gradient(90deg,#5c1c14,#d0563c 40%,#4e170f);}',
    // 金箍与玉轴头
    '.gs-collar{left:1px;width:20px;height:5px;border-radius:2px;',
    'background:linear-gradient(90deg,#6e5020,#fff0bd 36%,#c2953f 62%,#5f441a);box-shadow:0 1px 2px rgba(0,0,0,.55);}',
    '.gs-cap{left:6px;width:10px;height:6px;',
    'background:radial-gradient(circle at 36% 34%,#fbfff6,#a9d3bf 48%,#3f7d69);}',
    '.gs-zone:focus-visible .gs-collar{box-shadow:0 0 0 1.5px #9fe0cc;}',
    '.gs-label{position:absolute;bottom:2px;transform:translateX(-50%);padding-bottom:4px;font-family:"Georgia","Times New Roman",serif;font-size:10px;line-height:12px;letter-spacing:.5px;pointer-events:none;',
    'color:rgba(190,214,202,.76);transition:color .25s;}',
    '.gs-label.gs-on{color:#ffe9b0;text-shadow:0 0 10px rgba(255,204,110,.8);}',
    '.gs-label::after{content:"";position:absolute;left:50%;bottom:0;width:0;height:1.5px;transform:translateX(-50%);',
    'background:linear-gradient(90deg,transparent,#f5d58a,transparent);transition:width .3s;}',
    '.gs-label.gs-on::after{width:28px;}'
  ].join('');

  var VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';

  // 一卷会动的青绿山水：天 → 远峰 → 山岚 → 主峰(皴擦·点苔·亭) → 江水 → 扁舟 → 鹤 → 洒金
  // 未展开处只有淡墨白描；画轴走到哪，颜色与云烟就铺到哪
  var FRAG = [
    'precision highp float;',
    'uniform vec2 uRes;uniform float uDpr,uX,uT,uFlow,uE,uVel,uBurst,uBoom,uOpen,uSpread,uU,uBase,uVH;',
    'float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}',
    'float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);',
    ' return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}',
    'float fbm(vec2 p){float v=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);',
    ' for(int i=0;i<4;i++){v+=a*noise(p);p=m*p;a*=.5;}return v/.9375;}',
    // 一座奇峰：尖顶、缓坡
    'float peak(float x,float c,float w,float h){return h*exp(-pow(abs(x-c)/w,1.45)*1.9);}',
    'float rough(float x,float s){return (noise(vec2(x*9.+s,s))-.5)*.075+(noise(vec2(x*23.,s*2.))-.5)*.028;}',
    'float farH(float x){float h=max(max(peak(x,.22,.34,.52),peak(x,1.52,.40,.76)),max(peak(x,2.72,.52,.60),peak(x,3.88,.34,.80)));',
    ' h=max(h,max(peak(x,4.62,.36,.56),peak(x,2.12,.22,.50)));return .20+h*.82+rough(x,2.3);}',
    'float midH(float x){float h=max(max(peak(x,.86,.36,.62),peak(x,1.14,.20,.40)),max(peak(x,2.34,.40,.34),peak(x,3.34,.38,.56)));',
    ' h=max(h,max(peak(x,3.58,.20,.42),peak(x,4.45,.55,.34)));return .13+h*.86+rough(x,7.9);}',
    'float seg(vec2 p,vec2 a,vec2 b,float r0,float r1){vec2 pa=p-a,ba=b-a;',
    ' float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-mix(r0,r1,h);}',
    'float fillOf(float d){return 1.-smoothstep(-.35,.45,d);}',
    'vec3 crane(vec2 d,float flap){',
    ' vec2 m=vec2(-1.8,5.*flap),t=vec2(-7.,8.5*flap+1.);',
    ' float wing=min(seg(d,vec2(.6,0.),m,2.3,1.7),seg(d,m,t,1.7,.25));',
    ' float body=seg(d,vec2(-3.5,0.),vec2(2.5,0.),.7,1.6);',
    ' float neck=min(seg(d,vec2(2.5,.2),vec2(7.8,1.7),.75,.45),length(d-vec2(8.2,1.8))-.85);',
    ' float thin=min(seg(d,vec2(8.6,1.7),vec2(11.2,1.3),.35,.15),seg(d,vec2(-3.5,-.3),vec2(-11.,-1.5),.35,.2));',
    ' float cov=fillOf(min(min(wing,body),min(neck,thin)));',
    ' float dark=max(1.-smoothstep(1.6,3.4,length(d-t)),1.-smoothstep(-.1,.4,thin));',
    ' float red=1.-smoothstep(.5,1.,length(d-vec2(8.2,2.5)));',
    ' return vec3(cov,dark,red);}',
    'void main(){',
    ' vec2 css=gl_FragCoord.xy/uDpr;css.y-=uBase;float H=uVH;float W=uRes.x/uDpr;vec2 p=css/H;float aa=1./(H*uDpr);',
    ' float e=uE;float warm=smoothstep(.45,1.,e);float px=1./H;',
    ' float wob=(fbm(vec2(p.y*3.,uT*.35))-.5)*22.;',
    ' float open=1.-smoothstep(-1.,7.,css.x-uOpen+wob*.16);',
    ' vec2 c=vec2(uX/H,.5),d=p-c;float ang=uVel*exp(-dot(d,d)*1.1)*2.8*sign(d.y+.001);',
    ' vec2 sp=c+mat2(cos(ang),-sin(ang),sin(ang),cos(ang))*d;',
    ' vec2 s=vec2(sp.x*.55-uFlow*.6,sp.y*2.0);',
    ' vec2 q=vec2(fbm(s+vec2(0.,uT*.13)),fbm(s+vec2(5.2,1.3)-uT*.11));',
    ' vec2 r=vec2(fbm(s+1.5*q+vec2(1.7,9.2)+uT*.12),fbm(s+1.5*q+vec2(8.3,2.8)-uT*.10));',
    ' float f=fbm(s+1.7*r);',
    ' vec3 gold=vec3(.98,.78,.38),pale=vec3(1.,.96,.84),celadon=vec3(.60,.88,.78);',
    // 天
    ' vec3 col=mix(vec3(.13,.31,.32),vec3(.022,.066,.11),smoothstep(.2,1.,p.y));',
    ' col+=gold*warm*.38*exp(-pow((p.y-.58-.12*(r.x-.5))*3.2,2.));',
    ' vec2 mp=css-vec2(W*.66,H*(.56+.24*e));float md=length(mp);',
    ' col+=vec3(1.,.87,.57)*((1.-smoothstep(4.6,6.0,md))*.72+exp(-md*.10)*.28+(1.-smoothstep(0.,1.2,abs(md-10.5-1.5*sin(uT*1.3))))*.18)*smoothstep(.2,.8,e);',
    // 极·星河：靛青夜空、一道银河、流动霞光
    ' if(uU>0.){vec3 night=mix(vec3(.10,.16,.30),vec3(.018,.026,.09),smoothstep(.3,1.,p.y));',
    '  float way=exp(-pow((p.y-.70-.10*sin(p.x*1.1+.6))*5.5,2.));',
    '  night+=vec3(.42,.46,.72)*way*(.25+.75*fbm(vec2(p.x*3.-uT*.08,p.y*9.)));',
    '  vec2 sg=css/4.6;vec2 si=floor(sg);float sh=hash(si);',
    '  vec2 sv=fract(sg)-.2-.6*vec2(hash(si+3.1),hash(si+7.7));',
    '  float star=step(.94-.12*way,sh)*exp(-dot(sv,sv)*(30.+70.*hash(si+9.)))*(.55+.45*sin(uT*3.+sh*50.));',
    '  night+=pale*star*1.3;',
    '  float au=exp(-pow((p.y-.62-.14*sin(p.x*1.7+uT*.55)-.1*(r.x-.5))*9.,2.));',
    '  night+=mix(vec3(.25,.85,.68),gold,.5+.5*sin(p.x*1.3-uT*.4))*au*.42;',
    '  col=mix(col,night+col*.12,uU*.92);',
    '  col+=vec3(1.,.87,.57)*((1.-smoothstep(5.5,7.,md))*.8+exp(-md*.07)*.22)*uU;}',
    // 远峰：石青
    ' float h1=farH(p.x)+.04*uSpread;float m1=1.-smoothstep(h1-aa,h1+aa,p.y);',
    ' float cun1=noise(vec2((p.x+p.y*.28)*46.,p.y*7.));',
    ' vec3 far=mix(vec3(.08,.23,.31),vec3(.14,.47,.68),smoothstep(h1-.40,h1-.02,p.y));',
    ' far*=.84+.32*cun1;',
    ' col=mix(col,far,m1*.94);',
    ' col=mix(col,gold,(1.-smoothstep(0.,1.3*px,abs(p.y-h1)))*(.30+.38*e));',
    // 山岚
    ' float band=exp(-pow((p.y-.38-.28*(q.y-.5))*3.4,2.));',
    ' float cloud=smoothstep(.34,.74,f)*(.12+.88*band);',
    ' float silk=pow(1.-abs(sin((f+r.x*.6-q.y*.3)*6.)),10.)*smoothstep(.40,.70,q.x);',
    ' vec3 mist=mix(celadon,pale,smoothstep(.45,.75,r.y));',
    ' mist=mix(mist,gold*1.08,smoothstep(.40,.68,q.x*.4+r.x*.6)*warm);',
    ' col=mix(col,mist,clamp(cloud*(.62+.34*e),0.,1.));',
    // 主峰：赭石脚、石绿腰、石青顶，披麻皴与点苔
    ' float h2=midH(p.x);float m2=1.-smoothstep(h2-aa,h2+aa,p.y);',
    ' float t=clamp((p.y-.10)/max(h2-.10,.05),0.,1.);',
    ' vec3 midc=mix(vec3(.38,.27,.12),vec3(.05,.29,.23),smoothstep(.02,.34,t));',
    ' midc=mix(midc,vec3(.17,.66,.47),smoothstep(.38,.74,t));',
    ' midc=mix(midc,vec3(.13,.50,.70),smoothstep(.74,.98,t)*smoothstep(.40,.60,h2));',
    ' float cun=noise(vec2((p.x*(1.)+(p.y-h2)*sin(p.x*7.)*.5)*58.,p.y*9.));',
    ' midc*=.76+.48*cun;',
    ' col=mix(col,midc,m2*(.98-.26*cloud*(1.-t)));',
    ' float shimmer=pow(.5+.5*sin(css.x*.045-uT*1.7),6.);',
    ' col=mix(col,mix(gold,pale,shimmer),(1.-smoothstep(0.,1.5*px,abs(p.y-h2)))*(.44+.30*e+.26*shimmer*e));',
    ' vec2 mc=vec2(css.x/4.2,(p.y-h2)*H/3.4);vec2 mi=floor(mc);',
    ' float moss=step(.62,hash(mi))*(1.-smoothstep(.16,.36,length(fract(mc)-.5)))*step(-1.,mi.y)*step(mi.y,0.)*step(.34,h2);',
    ' col=mix(col,vec3(.015,.10,.085),moss*.8);',
    // 极·金碧：山脊鎏金发光，金气沿山体流动
    ' float g1=exp(-abs(p.y-h1)*H/2.6),g2=exp(-abs(p.y-h2)*H/2.6);',
    ' col+=gold*(g1*(1.-m2)*.16+g2*.22)*uU*(.8+.2*sin(css.x*.07-uT*2.4));',
    ' col+=gold*m2*uU*.13*pow(.5+.5*sin((p.y-h2)*34.+p.x*5.+uT*1.8),10.)*(.3+cun);',
    // 江水：倒影与粼粼金线
    ' float wl=.17+.018*sin(p.x*3.1)+(noise(vec2(p.x*5.,3.))-.5)*.03;',
    ' float water=1.-smoothstep(wl-aa,wl+aa,p.y);',
    ' vec3 wc=mix(vec3(.02,.09,.11),vec3(.09,.33,.38),smoothstep(0.,wl,p.y));',
    ' wc+=vec3(.10,.36,.28)*(1.-smoothstep(h2-.3,h2,wl*2.2-p.y))*(noise(vec2(p.x*14.,p.y*60.-uT))*.5);',
    ' float rip=pow(.5+.5*sin(css.y*2.1+sin(css.x*.11+uT*1.4)*1.3),8.)*smoothstep(.48,.72,noise(vec2(css.x*.085-uT*.7,css.y*.55)));',
    ' wc+=mix(celadon,gold,warm)*rip*(.34+.4*e);',
    ' col=mix(col,wc,water);',
    // 近岸坡石
    ' float h3=max(peak(p.x,.05,.55,.34),max(peak(p.x,2.55,.30,.17),peak(p.x,4.95,.55,.30)))+rough(p.x,13.1)*.6-.012;',
    ' col=mix(col,vec3(.016,.075,.068),(1.-smoothstep(h3-aa,h3+aa,p.y))*.96);',
    ' col=mix(col,gold,(1.-smoothstep(0.,1.2*px,abs(p.y-h3)))*.44*step(.03,h3));',
    // 脚下薄雾与游丝
    ' float low=smoothstep(.36,.80,fbm(vec2(sp.x*1.7-uFlow*1.6,sp.y*3.+uT*.1)+q));',
    ' col=mix(col,mist,low*exp(-pow((p.y-.20)*7.,2.))*.42);',
    ' col+=mix(celadon,gold,warm)*silk*(.07+.20*e);',
    // 极·灯火：远近几点暖光自江面缓缓升起
    ' if(uU>0.){for(int i=0;i<11;i++){float k=float(i);float ph=fract(uT*(.035+.012*hash(vec2(k,2.)))+hash(vec2(k,7.)));',
    '  vec2 lp=vec2((k+.2+.6*hash(vec2(k,1.)))*W/11.+sin(uT*.6+k*2.)*4.,H*(.08+1.0*ph));',
    '  float d2=length(css-lp);float fade=uU*smoothstep(0.,.15,ph)*(1.-smoothstep(.75,1.,ph));',
    '  col+=(vec3(1.,.62,.24)*exp(-d2*.55)*.55+vec3(1.,.93,.72)*exp(-d2*d2*.7)*.8)*fade;}}',
    // 仙鹤
    ' for(int i=0;i<3;i++){float k=float(i);float show=smoothstep(.55+k*.17,.68+k*.17,e);',
    '  float span=W+50.;float lift=uBoom>=0.?exp(-uBoom*1.6)*(1.-exp(-uBoom*9.))*(5.+k*3.):0.;',
    '  vec2 cp=vec2(mod(uT*(13.+k*2.5)+120.-k*37.,span)-25.,H*(.80-.085*k+.04*sin(uT*.9+k*2.))+lift);',
    '  vec3 cr=crane((css-cp)/(1.08-k*.15),sin(uT*(4.5+k*.6)+k*2.1+(uBoom>=0.?uBoom*8.:0.)));',
    '  vec3 feather=mix(mix(vec3(1.,.97,.89),vec3(.05,.08,.09),cr.y),vec3(.85,.2,.14),cr.z);',
    '  col=mix(col,feather,cr.x*show*open);}',
    ' col=mix(vec3(dot(col,vec3(.3,.55,.15))),col,.28+.72*clamp(e*2.2,0.,1.));',
    // 未展开：淡墨白描
    ' float line=(1.-smoothstep(0.,1.3*px,abs(p.y-h1)))*.55+(1.-smoothstep(0.,1.3*px,abs(p.y-h2)))*.85;',
    ' line+=rip*water*.25;',
    ' vec3 ink=vec3(.022,.062,.056)+vec3(.42,.52,.46)*line*.42+vec3(.3,.45,.4)*cloud*.10;',
    ' col=mix(ink,col,open);',
    ' float front=exp(-abs(css.x-uX+wob*.2)/13.);col+=mix(celadon,gold,warm)*front*(.10+.30*e)*(.4+f)*(1.-uSpread);',
    // 洒金流萤
    ' for(int i=0;i<2;i++){float k=float(i);float cell=10.+k*7.;',
    '  vec2 g=vec2(css.x-uFlow*H*(.55+k*.45),css.y-uT*(2.+k*2.)+sin(css.x*.04+uT+k*2.)*3.)/cell;',
    '  vec2 id=floor(g);float h=hash(id+k*17.);',
    '  if(h>.95-.22*e){vec2 o=.2+.6*vec2(hash(id+3.1),hash(id+7.7));vec2 v=(fract(g)-o)*cell;float dd=length(v);',
    '   float tw=pow(.5+.5*sin(uT*(1.6+3.*h)+h*40.),4.);',
    '   float spk=exp(-dd*dd*1.4)+.22*exp(-dd*.8)+step(.985,h)*exp(-abs(v.x*v.y)*2.5-dd*.55);',
    '   col+=mix(pale,gold,hash(id+11.))*spk*tw*(open*.9+.08)*(.35+.65*e);}}',
    ' if(uBurst<1.){float rad=length(vec2(css.x-uX,(css.y-H*.5)*1.6));float z=(rad-uBurst*180.)/10.;',
    '  col+=pale*exp(-z*z)*(1.-uBurst)*(.25+.6*f);}',
    // 破境：金光自画轴处横扫全卷
    ' if(uBoom>=0.){float dist=length(vec2(css.x-W*.5,(css.y-H*.5)*1.5));float z=(dist-uBoom*330.)/18.;',
    '  col+=vec3(1.,.82,.45)*(exp(-z*z)*exp(-uBoom*1.7)*.55+exp(-uBoom*5.)*.22+exp(-uBoom*1.8)*.09*(.4+f));}',
    ' gl_FragColor=vec4(min(col,vec3(1.)),1.);',
    '}'
  ].join('\n');

  // 折扇图标：九折扇面连成一脉青绿远山
  function fanSVG() {
    var edge = [13, 17, 15, 19, 15, 14, 18, 15, 17, 13], top = [19, 22, 17, 25, 20, 17, 24, 19, 21];
    function pt(r, deg) {
      var a = deg * Math.PI / 180;
      return (r * Math.sin(a)).toFixed(2) + ' ' + (-r * Math.cos(a)).toFixed(2);
    }
    var blades = '';
    for (var i = 0; i < 9; i++) {
      var face = 'M' + pt(10, -8.3) + 'L' + pt(29, -8.3) + 'Q' + pt(29.6, 0) + ' ' + pt(29, 8.3) + 'L' + pt(10, 8.3) + 'Z';
      var hill = 'M' + pt(10, -8.3) + 'L' + pt(edge[i], -8.3) + 'L' + pt(top[i], 0) + 'L' + pt(edge[i + 1], 8.3) + 'L' + pt(10, 8.3) + 'Z';
      var peak = 'M' + pt(edge[i], -8.3) + 'L' + pt(top[i], 0) + 'L' + pt(edge[i + 1], 8.3);
      blades += '<g class="gs-blade" style="--a:' + (i - 4) * 16 + 'deg">' +
        '<path d="M0 0L' + pt(11, 0) + '" stroke="#c99f4e" stroke-width="1.3"/>' +
        '<path d="' + face + '" fill="' + (i % 2 ? '#efe0b4' : '#f8ecc6') + '"/>' +
        '<path d="' + hill + '" fill="' + (i % 2 ? '#1f7f66' : '#236f93') + '"/>' +
        '<path d="' + peak + '" fill="none" stroke="#e2b85c" stroke-width=".8"/>' +
        '<path d="M' + pt(29, -8.3) + 'Q' + pt(29.6, 0) + ' ' + pt(29, 8.3) + '" fill="none" stroke="#d6ab55" stroke-width="1.5"/>' +
        '<path d="M' + pt(10, -8.3) + 'L' + pt(29, -8.3) + '" stroke="rgba(120,86,32,.45)" stroke-width=".6"/></g>';
    }
    return '<svg class="gs-fan" viewBox="-30 -31 60 46" aria-hidden="true">' + blades +
      '<path d="M0 1Q3 5 1 8" fill="none" stroke="#c8432f" stroke-width="1"/>' +
      '<circle cx="1" cy="8.5" r="1.8" fill="#bfe3d2" stroke="#d6ab55" stroke-width=".7"/>' +
      '<path d="M1 10L-2 15M1 10L0 15.5M1 10L2 15.5M1 10L4 15" fill="none" stroke="#c8432f" stroke-width=".9"/>' +
      '<circle r="2.4" fill="#f1d58e" stroke="#7d5a22" stroke-width=".8"/></svg>';
  }

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function toLevel(v) { v = Math.round(Number(v)); return isFinite(v) ? clamp(v, 0, MAXL) : 0; }
  function at(i) { return 'calc(' + R + 'px + (100% - ' + R * 2 + 'px) * ' + i / Math.max(1, TRACK_MAX) + ')'; }

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function mount(opts) {
    opts = opts || {};
    var container = typeof opts.container === 'string' ? document.querySelector(opts.container) : opts.container;
    if (!container || !container.appendChild) throw new Error('FXSliders.GuFeng.mount: 缺少有效的 opts.container（元素或选择器）');
    var onChange = typeof opts.onChange === 'function' ? opts.onChange : function () {};
    var optTitle = opts.title != null ? String(opts.title) : '神思';
    var optSubtitle = opts.subtitle != null ? String(opts.subtitle) : '思考强度';
    var ariaLabel = optSubtitle || '滑杆档位';

    if (!document.getElementById(STYLE_ID)) {
      var style = document.createElement('style');
      style.id = STYLE_ID;
      style.textContent = FONT_CSS + CSS;
      document.head.appendChild(style);
    }
    instances++;

    var root = document.createElement('div');
    root.className = 'gs-card';
    var corners = ['left:6px;top:6px', 'right:6px;top:6px;transform:scaleX(-1)',
      'left:6px;bottom:6px;transform:scaleY(-1)', 'right:6px;bottom:6px;transform:scale(-1)'].map(function (pos) {
      return '<svg class="gs-corner" style="' + pos + '" viewBox="0 0 17 17" aria-hidden="true">' +
        '<path d="M1 16V5Q1 1 5 1H16M4 12V4H12V8H8"/></svg>';
    }).join('');
    root.innerHTML = corners + '<button type="button" class="gs-ultra" aria-pressed="false" aria-label="最高思考强度" title="最高思考强度">' + fanSVG() + '</button>' +
      '<div class="gs-head"><span class="gs-brand"><span class="gs-title"></span><em class="gs-sub">' + esc(optSubtitle) + '</em></span>' +
      '<span class="gs-state"><span class="gs-poem"></span></span></div>' +
      '<div class="gs-zone" role="slider" tabindex="0" aria-label="' + esc(ariaLabel) + '" aria-valuemin="0" aria-valuemax="4">' +
      '<div class="gs-track"><canvas class="gs-canvas"></canvas></div><div class="gs-frame"><div class="gs-inner"></div></div>' +
      '<div class="gs-thumb"><i class="gs-halo"></i>' +
      '<i class="gs-roll"><i class="gs-silk"></i><i class="gs-brocade" style="top:3px"></i><i class="gs-cord"></i>' +
      '<i class="gs-brocade" style="bottom:3px"></i><i class="gs-shade"></i></i>' +
      '<i class="gs-cap" style="top:0;border-radius:5px 5px 1px 1px"></i><i class="gs-collar" style="top:4px"></i>' +
      '<i class="gs-collar" style="top:57px"></i><i class="gs-cap" style="top:60px;border-radius:1px 1px 5px 5px"></i></div>' +
      NAMES.slice(0, Math.min(NAMES.length, 4)).map(function (n, i) { return '<span class="gs-label" style="left:' + at(i) + '">' + n + '</span>'; }).join('') +
      '</div><canvas class="gs-fx"></canvas><div class="gs-aura"></div>';
    container.appendChild(root);

    function $(s) { return root.querySelector(s); }
    var zone = $('.gs-zone'), track = $('.gs-track'), canvas = $('.gs-canvas');
    var auraEl = null, frameEl = $('.gs-frame'), ultraBtn = $('.gs-ultra');
    var thumb = $('.gs-thumb'), halo = $('.gs-halo'), silk = $('.gs-silk');
    var titleEl = $('.gs-title'), poemEl = $('.gs-poem');
    var labels = root.querySelectorAll('.gs-label');

    var gl = canvas.getContext('webgl', { premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
    var program = null, buffer = null, uni = {}, fallback = null;

    var level = toLevel(opts.initialLevel);
    var pos = Math.min(level, TRACK_MAX), vel = 0, target = pos;
    var dragging = false, pointerId = null;
    var active = false, destroyed = false, raf = 0, last = 0;
    var time = 7, flow = 3, drift = 0, swirl = 0, burst = 1, lastX = null;
    auraEl = $('.gs-aura');
    var W = 304, H = 92, Z = 286, dpr = 1;
    var spread = 0, bleed = 9; // 0=卷轴在手，1=长卷尽展
    var ultra = 0;             // 第五档「极」的浓度 0~1

    var fx = $('.gs-fx'), g = fx.getContext('2d');
    var motes = [], moteAcc = 0, ox = 16, oy = 68, fxW = 320, fxH = 140, shown = level;

    function makeGlow(rgb) {
      var c = document.createElement('canvas');
      c.width = c.height = 32;
      var k = c.getContext('2d'), gr = k.createRadialGradient(16, 16, 0, 16, 16, 16);
      gr.addColorStop(0, 'rgba(255,252,236,1)');
      gr.addColorStop(0.22, 'rgba(' + rgb + ',.8)');
      gr.addColorStop(1, 'rgba(' + rgb + ',0)');
      k.fillStyle = gr;
      k.fillRect(0, 0, 32, 32);
      return c;
    }
    var glowGold = makeGlow('255,204,108'), glowJade = makeGlow('140,226,204');

    function emit(x, y, vx, vy, life, size, leaf) {
      if (motes.length > (boom >= 0 ? 460 : 150)) return;
      motes.push({ x: x, y: y, vx: vx, vy: vy, age: 0, life: life, size: size, leaf: leaf,
        rot: Math.random() * 6.28, spin: (Math.random() - 0.5) * 11, jade: Math.random() < 0.3 });
    }

    var aura = auraEl, boom = -1, boomX = 0, boomY = 0, running = [];

    function play(el, frames, timing) {
      if (!el.animate) return;
      running.push(el.animate(frames, timing));
      if (running.length > 8) running.shift();
    }

    var puffGold = makePuff('255,205,112'), puffJade = makePuff('132,222,196');
    function makePuff(rgb) { // 不规则烟团贴图
      var c = document.createElement('canvas');
      c.width = c.height = 96;
      var k = c.getContext('2d');
      for (var i = 0; i < 18; i++) {
        var a = Math.random() * 6.28, d = Math.random() * 22, rr = 12 + Math.random() * 14;
        var x = 48 + Math.cos(a) * d, y = 48 + Math.sin(a) * d;
        var gr = k.createRadialGradient(x, y, 0, x, y, rr);
        gr.addColorStop(0, 'rgba(' + rgb + ',.16)');
        gr.addColorStop(1, 'rgba(' + rgb + ',0)');
        k.fillStyle = gr;
        k.fillRect(0, 0, 96, 96);
      }
      return c;
    }

    var glowRose = makeGlow('255,150,120');
    var HUES = [['#ffe29a', glowGold], ['#a8f5dc', glowJade], ['#ffb59a', glowRose], ['#fff8e4', glowGold]];

    function explode() { // 拉满：一下炸开
      boom = 0;
      boomX = fxW / 2;
      boomY = zone.offsetTop + 40;
      for (var i = 0; i < 96; i++) { // 流星金芒
        var a = Math.random() * 6.283, v = 90 + Math.random() * 330;
        motes.push({ x: boomX, y: boomY, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.62, age: 0,
          life: 0.45 + Math.random() * 0.85, size: 0.7 + Math.random() * 1.3, spark: true, jade: Math.random() < 0.28,
          leaf: false, rot: 0, spin: 0 });
      }
      for (var j = 0; j < 70; j++) { // 金箔
        var b = Math.random() * 6.283, u = 50 + Math.random() * 200;
        emit(boomX, boomY, Math.cos(b) * u, Math.sin(b) * u * 0.7 - 55, 0.9 + Math.random() * 1.1, 2.5 + Math.random() * 4, true);
      }
      play(root, [{ transform: 'scale(1)' }, { transform: 'scale(.975)', offset: 0.12 }, { transform: 'scale(1.035)', offset: 0.34 },
        { transform: 'scale(.995)', offset: 0.62 }, { transform: 'scale(1)' }], { duration: 520, easing: 'ease-out' });
      play(aura, [{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 0 }], { duration: 1100, easing: 'ease-out' });
    }

    function drawBoomBack() { // 光芒、水墨金环、烟浪
      var t = boom, k = Math.min(1, t / 1.6), out = 1 - Math.pow(1 - k, 3);
      var fade = Math.max(0, 1 - t / 1.25);
      g.save();
      g.translate(boomX, boomY);
      for (var i = 0; i < 18; i++) {
        var a = i * 0.349 + t * 0.35, len = 70 + out * 260 * (0.55 + (i * 7 % 5) / 10), half = 0.022 + (i % 3) * 0.018;
        var gr = g.createLinearGradient(0, 0, Math.cos(a) * len, Math.sin(a) * len);
        gr.addColorStop(0, 'rgba(255,238,184,' + (0.55 * fade * fade) + ')');
        gr.addColorStop(1, 'rgba(255,200,100,0)');
        g.fillStyle = gr;
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(Math.cos(a - half) * len, Math.sin(a - half) * len);
        g.lineTo(Math.cos(a + half) * len, Math.sin(a + half) * len);
        g.fill();
      }
      for (var n = 0; n < 3; n++) {
        var q = clamp((t - n * 0.11) / 0.85, 0, 1);
        if (q <= 0 || q >= 1) continue;
        var rad = 8 + (1 - Math.pow(1 - q, 3)) * (330 - n * 50);
        g.strokeStyle = (n === 1 ? 'rgba(150,232,206,' : 'rgba(255,224,150,') + (1 - q) * 0.85 + ')';
        g.lineWidth = (1 - q) * (7 - n * 2) + 0.6;
        g.beginPath();
        g.ellipse(0, 0, rad, rad * 0.55, 0, 0, Math.PI * 2);
        g.stroke();
      }
      for (var m = 0; m < 16; m++) {
        var b = m * 0.393 + (m % 2) * 0.2, dist = out * (60 + (m * 37 % 110));
        var size = 26 + out * (54 + m % 4 * 14);
        g.globalAlpha = Math.max(0, 1 - t / 1.5) * 0.85;
        g.drawImage(m % 3 ? puffGold : puffJade, Math.cos(b) * dist * 1.6 - size / 2, Math.sin(b) * dist * 0.6 - size / 2, size, size);
      }
      g.globalAlpha = Math.max(0, 1 - t / 0.3) * 0.5;
      var flash = 80 + t * 420;
      g.drawImage(glowGold, -flash / 2, -flash / 2, flash, flash);
      g.restore();
      g.globalAlpha = 1;
    }

    // 双色流光鞭：一青一红从炸点激射绕满一圈（约1s），立刻加速甩飞出画，不拖泥带水
    function ribbonPoint(u, lane) {
      var theta = lane * Math.PI + u * Math.PI * 2.0 - Math.PI * 0.5 + (lane ? 0.28 : -0.28);
      var openK = clamp(u / 0.34, 0, 1);
      openK = 1 - Math.pow(1 - openK, 3);
      var rBase = 0.06 + 0.94 * openK;
      var extra = u > 1 ? (u - 1) : 0;
      var ex = 1 + extra * 1.85;
      var x = boomX + Math.cos(theta + extra * 1.2) * fxW * 0.45 * rBase * ex;
      var y = boomY + 4 + Math.sin(theta + extra * 1.2) * fxH * 0.35 * rBase * ex - extra * extra * 120 - extra * 30;
      return [x, y];
    }

    var glowRed = makeGlow('255,88,72');
    function drawRibbons() {
      var cfg = [
        { rgb: '118,245,210', hi: '236,255,250', glow: glowJade },
        { rgb: '255,98,84', hi: '255,238,220', glow: glowRed }
      ];
      for (var lane = 0; lane < 2; lane++) {
        var head = (boom - 0.04) * 1.06; // u=1 约 0.99s 绕满一圈
        var span = 0.56;                 // 短促有力的流光鞭影
        if (head <= 0.005) continue;
        var left = [], right = [], mid = [], u, p, q, a, nx, ny, wd, i;
        for (i = 0; i <= 72; i++) {
          u = head - i * (span / 72);
          if (u < 0.001) break;
          p = ribbonPoint(u, lane);
          q = ribbonPoint(u + 0.012, lane);
          a = Math.atan2(q[1] - p[1], q[0] - p[0]);
          nx = -Math.sin(a); ny = Math.cos(a);
          var lifeK = clamp(1 - (head - u) / span, 0, 1);
          var wave = Math.sin(u * 9.5 - boom * 9 + lane * 2);
          wd = (0.5 + 3.1 * Math.pow(0.5 + 0.5 * wave, 1.3)) * Math.pow(lifeK, 0.55) * clamp(u / 0.05, 0, 1);
          left.push([p[0] + nx * wd, p[1] + ny * wd]);
          right.push([p[0] - nx * wd, p[1] - ny * wd]);
          mid.push([p[0], p[1], lifeK]);
        }
        if (mid.length < 4) continue;
        var c = cfg[lane];
        var fadeOut = clamp(1 - (head - 1.18) / 0.55, 0, 1); // head=1.73 (约1.68s) 彻底干净消失

        g.save();
        g.globalCompositeOperation = 'lighter';
        g.lineCap = 'round'; g.lineJoin = 'round';
        g.strokeStyle = 'rgba(' + c.rgb + ',' + (0.16 * fadeOut) + ')';
        g.lineWidth = 11;
        g.beginPath();
        mid.forEach(function (pt, k) { g[k ? 'lineTo' : 'moveTo'](pt[0], pt[1]); });
        g.stroke();

        g.globalCompositeOperation = 'source-over';
        var step = 3;
        for (var s = 0; s < mid.length - 1; s += step) {
          var e = Math.min(mid.length - 1, s + step);
          var lk = mid[Math.min(e, mid.length - 1)][2];
          var al = 0.92 * Math.pow(lk, 0.65) * fadeOut;
          if (al <= 0.012) continue;
          g.fillStyle = 'rgba(' + c.rgb + ',' + al + ')';
          g.beginPath();
          for (var k = s; k <= e; k++) g[k === s ? 'moveTo' : 'lineTo'](left[k][0], left[k][1]);
          for (var k2 = e; k2 >= s; k2--) g.lineTo(right[k2][0], right[k2][1]);
          g.closePath();
          g.fill();
          g.strokeStyle = 'rgba(' + c.hi + ',' + (0.80 * lk * fadeOut) + ')';
          g.lineWidth = 1.1;
          g.beginPath();
          for (var k3 = s; k3 <= e; k3++) g[k3 === s ? 'moveTo' : 'lineTo'](mid[k3][0], mid[k3][1]);
          g.stroke();
        }
        g.restore();
        g.drawImage(c.glow, mid[0][0] - 9, mid[0][1] - 9, 18, 18);
      }
    }

    // 金莲 v15 爆裂版：0.14s 瞬爆怒放（暴力过冲+金光峰值）→ 0.34s 花瓣整体解体向外炸飞成金瓣雨 → ~1.05s 全部散尽
    var LOTUS_RINGS = [
      { n: 9, r0: 10, L: 62, W: 17.0, e0: 2, e1: 18, delay: 0.000, tone: 0 },
      { n: 9, r0: 7, L: 53, W: 15.5, e0: 12, e1: 31, delay: 0.018, tone: 1 },
      { n: 7, r0: 4, L: 41, W: 13.0, e0: 24, e1: 48, delay: 0.034, tone: 2 }
    ];
    var CAM_S = Math.sin(0.62), CAM_C = Math.cos(0.62);

    function lotusEase(x) { x = clamp(x, 0, 1); var c = 2.15; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); }

    function drawLotusPetal(r0, len, wid, elev, yaw, cup, tone, alpha) {
      var ce = Math.cos(elev), se = Math.sin(elev), cyaw = Math.cos(yaw), syaw = Math.sin(yaw);
      var leftPts = [], rightPts = [], vein = [], centerBase = null, centerTip = null, i, t;
      function toScreen(u, vside) {
        var wHere = wid * Math.sin(Math.PI * Math.pow(u, 0.70));
        var curlUp = cup * vside * vside * wid * Math.sin(Math.PI * u);
        var outward = r0 + u * len * ce, up = u * len * se + curlUp, sideOff = vside * wHere;
        var x = outward * cyaw + sideOff * (-syaw);
        var y = up;
        var z = outward * syaw + sideOff * cyaw;
        return [x, -(y * CAM_C - z * CAM_S)];
      }
      for (i = 0; i <= 16; i++) {
        t = i / 16;
        leftPts.push(toScreen(t, -1));
        rightPts.unshift(toScreen(t, 1));
        vein.push(toScreen(t, 0));
        if (i === 0) centerBase = toScreen(0.04, 0);
        if (i === 16) centerTip = toScreen(0.98, 0);
      }
      var gr = g.createLinearGradient(centerBase[0], centerBase[1], centerTip[0], centerTip[1]);
      if (tone === 0) {
        gr.addColorStop(0, 'rgba(176,98,28,' + (0.94 * alpha) + ')');
        gr.addColorStop(0.32, 'rgba(238,170,58,' + (0.94 * alpha) + ')');
        gr.addColorStop(0.78, 'rgba(255,222,124,' + (0.95 * alpha) + ')');
        gr.addColorStop(1, 'rgba(255,248,216,' + (0.97 * alpha) + ')');
      } else if (tone === 1) {
        gr.addColorStop(0, 'rgba(194,118,32,' + (0.95 * alpha) + ')');
        gr.addColorStop(0.34, 'rgba(248,192,74,' + (0.95 * alpha) + ')');
        gr.addColorStop(0.80, 'rgba(255,230,148,' + (0.95 * alpha) + ')');
        gr.addColorStop(1, 'rgba(255,251,228,' + (0.98 * alpha) + ')');
      } else {
        gr.addColorStop(0, 'rgba(210,138,42,' + (0.96 * alpha) + ')');
        gr.addColorStop(0.38, 'rgba(255,212,108,' + (0.96 * alpha) + ')');
        gr.addColorStop(0.82, 'rgba(255,240,188,' + (0.96 * alpha) + ')');
        gr.addColorStop(1, 'rgba(255,253,238,' + (0.98 * alpha) + ')');
      }
      g.beginPath();
      leftPts.forEach(function (pt, k) { g[k ? 'lineTo' : 'moveTo'](pt[0], pt[1]); });
      rightPts.forEach(function (pt) { g.lineTo(pt[0], pt[1]); });
      g.closePath();
      g.fillStyle = gr;
      g.fill();
      g.strokeStyle = 'rgba(255,244,200,' + (0.60 * alpha) + ')';
      g.lineWidth = 0.85;
      g.stroke();
      g.beginPath();
      g.moveTo(vein[2][0], vein[2][1]);
      for (i = 3; i < vein.length - 2; i++) g.lineTo(vein[i][0], vein[i][1]);
      g.strokeStyle = 'rgba(255,250,224,' + (0.30 * alpha) + ')';
      g.lineWidth = 0.65;
      g.stroke();
    }

    function drawStamens(cx, cy, sc, alpha, rot) {
      function P(x, y, z) { return [cx + x * sc, cy - (y * CAM_C - z * CAM_S) * sc]; }
      g.save();
      var pc = P(0, 3.5, 0), prx = 8.5 * sc, pry = 5.2 * sc;
      g.fillStyle = 'rgba(255,236,160,' + (0.96 * alpha) + ')';
      g.beginPath(); g.ellipse(pc[0], pc[1], prx, pry, 0, 0, Math.PI * 2); g.fill();
      for (var i = 0; i < 28; i++) {
        var a = i * Math.PI * 2 / 28 + rot * 0.5;
        var r1 = 10, r2 = 15 + (i % 3) * 2, y0 = 3.2, y1 = 9.5 + (i % 4) * 1.4;
        var s0 = P(Math.cos(a) * r1, y0, Math.sin(a) * r1);
        var s1 = P(Math.cos(a) * r2, y1, Math.sin(a) * r2);
        g.strokeStyle = 'rgba(255,226,132,' + (0.85 * alpha) + ')';
        g.lineWidth = 0.85 * sc + 0.3;
        g.beginPath(); g.moveTo(s0[0], s0[1]); g.lineTo(s1[0], s1[1]); g.stroke();
        g.fillStyle = 'rgba(255,252,226,' + alpha + ')';
        g.beginPath(); g.arc(s1[0], s1[1], (1.15 + (i % 2) * 0.4) * sc + 0.3, 0, Math.PI * 2); g.fill();
      }
      g.restore();
    }

    function drawLotus() {
      if (boom < 0) return;
      var t = boom - 0.03;
      if (t <= 0 || t > 1.12) return; // 整体最多 1.1s 内彻底散尽，绝不拖沓
      var popIn = lotusEase(t / 0.14); // 0.14 秒瞬爆撑开！
      var burstK = clamp((t - 0.33) / 0.76, 0, 1); // 0.33s 起花瓣解体炸飞
      var bodyAlpha = clamp(t / 0.03, 0, 1) * clamp(1 - burstK * 1.45, 0, 1);
      var cx = boomX, cy = boomY + 4;
      var sc = popIn * (1 + burstK * 0.16);
      var rot = 0.35 + t * 1.4;

      g.save();
      // 炸开中心金光冲击晕（只在前 0.35s 暴亮后急收）
      var flashK = clamp(1 - t / 0.42, 0, 1);
      g.globalCompositeOperation = 'lighter';
      var haloSz = (250 * popIn + burstK * 80);
      g.globalAlpha = (0.28 + 0.48 * flashK) * (bodyAlpha || 0.2 * flashK) * clamp(t / 0.04, 0, 1);
      g.drawImage(glowGold, cx - haloSz / 2, cy - haloSz / 2, haloSz, haloSz);
      g.globalAlpha = 1;
      if (flashK > 0.01) { // 炸裂冲击金环 + 青红双细环
        var rk = clamp(t / 0.38, 0, 1), rad = (20 + (1 - Math.pow(1 - rk, 3)) * 210);
        g.strokeStyle = 'rgba(255,228,146,' + ((1 - rk) * 0.85) + ')';
        g.lineWidth = (1 - rk) * 5 + 0.8;
        g.beginPath(); g.ellipse(cx, cy, rad, rad * 0.56, 0, 0, Math.PI * 2); g.stroke();
      }

      var petals = [];
      for (var ri = 0; ri < LOTUS_RINGS.length; ri++) {
        var ring = LOTUS_RINGS[ri];
        var ro = lotusEase((t - ring.delay) / 0.13);
        var openK = clamp(ro, 0, 1.30);
        var elevDeg = ring.e0 + (ring.e1 - ring.e0) * openK;
        for (var pi = 0; pi < ring.n; pi++) {
          var yaw = pi * Math.PI * 2 / ring.n + (ri % 2) * (Math.PI / ring.n) + rot * (ri === 1 ? -1 : 1);
          var elev = elevDeg * Math.PI / 180;
          var yy = ring.r0 * Math.sin(elev) + ring.L * 0.45 * Math.sin(elev);
          var zz = (ring.r0 + ring.L * 0.45) * Math.cos(elev) * Math.sin(yaw);
          var depth = yy * CAM_S + zz * CAM_C;
          petals.push({ depth: depth, ring: ring, elev: elev, yaw: yaw, ro: ro, idx: pi, ri: ri });
        }
      }
      petals.sort(function (a, b) { return a.depth - b.depth; });
      g.globalCompositeOperation = 'source-over';
      var stamenDrawn = false, stamenDepth = 3.5;
      for (var k = 0; k < petals.length; k++) {
        var p = petals[k];
        if (!stamenDrawn && p.depth > stamenDepth) {
          if (bodyAlpha > 0.02) drawStamens(cx, cy - 3 * sc, sc, bodyAlpha, rot);
          stamenDrawn = true;
        }
        var len = p.ring.L * (0.55 + 0.45 * clamp(p.ro, 0, 1.15)) * sc * (1 - burstK * 0.38);
        var wid = p.ring.W * (0.62 + 0.38 * clamp(p.ro, 0, 1.15)) * sc * (1 - burstK * 0.30);
        // 花瓣向外飞散位移：沿屏幕径向加速甩开 + 轻微上飘
        var dirX = Math.cos(p.yaw), dirY = -Math.sin(p.yaw) * CAM_S - 0.28;
        var flyD = Math.pow(burstK, 1.45) * (135 + p.ri * 18 + (p.idx % 3) * 22);
        var ox = dirX * flyD * 1.25, oy = dirY * flyD;
        var pAlpha = bodyAlpha;
        if (burstK > 0) pAlpha = clamp(1 - Math.pow(burstK, 1.25), 0, 1) * clamp(t / 0.03, 0, 1);
        if (pAlpha <= 0.015) continue;
        g.save();
        g.translate(cx + ox, cy + oy);
        if (burstK > 0) g.rotate((p.idx % 2 ? 1 : -1) * burstK * 1.35);
        drawLotusPetal(p.ring.r0 * sc * (1 - burstK * 0.7), len, wid, p.elev - burstK * 0.35, p.yaw, 0.38, p.ring.tone, pAlpha);
        g.restore();
      }
      if (!stamenDrawn && bodyAlpha > 0.02) drawStamens(cx, cy - 3 * sc, sc, bodyAlpha, rot);
      g.restore();
    }

    // 极境常驻：数道流光在画卷内外穿梭，带星屑
    var COMETS = [ // [横向频率, 纵向频率, 相位, 速度, 横幅, 纵幅, 色]
      [1, 2, 0, 0.95, 1.00, 0.78, 0], [1, 3, 2.1, 0.72, 0.94, 0.55, 1], [2, 1, 4.2, 0.55, 0.86, 0.92, 3],
      [1, 1, 3.14, 1.15, 0.98, 0.95, 0], [3, 2, 1.0, 0.42, 0.90, 0.70, 1], [1, 2, 5.3, 0.8, 0.78, 0.86, 2]];

    function drawAura() {
      var k = spread;
      if (k <= 0) return;
      var cx = fxW / 2, cy = fxH / 2, rx = fxW / 2 - 7, ry = fxH / 2 - 8;
      COMETS.forEach(function (c, n) {
        function at(t) {
          return [cx + Math.sin(t * c[0] + c[2]) * rx * c[4], cy + Math.sin(t * c[1] + c[2] * 1.7) * ry * c[5]];
        }
        var head = time * c[3], hue = HUES[c[6]], prev = at(head);
        g.strokeStyle = hue[0];
        g.lineCap = 'butt';
        for (var i = 1; i <= 34; i++) {
          var q = at(head - i * 0.019), f = 1 - i / 35;
          g.beginPath();
          g.moveTo(prev[0], prev[1]);
          g.lineTo(q[0], q[1]);
          g.globalAlpha = k * f * f * 0.2; // 外晕
          g.lineWidth = 2 + f * 7;
          g.stroke();
          g.globalAlpha = k * f * 0.8; // 亮芯
          g.lineWidth = 0.3 + f * 1.8;
          g.stroke();
          if (i % 7 === 3) { // 尾迹洒落的星屑
            var s = 2 + 3 * Math.abs(Math.sin(time * 5 + i + n));
            g.drawImage(hue[1], q[0] - s / 2 + Math.sin(i * 7 + n) * 5, q[1] - s / 2 + Math.cos(i * 5 + n) * 5, s, s);
          }
          prev = q;
        }
        var p = at(head);
        g.globalAlpha = k;
        g.drawImage(hue[1], p[0] - 8, p[1] - 8, 16, 16);
      });
      g.globalAlpha = 1;
    }

    function stepFx(dt, x, speed, e) {
      var cx = ox + x, fast = Math.abs(speed);
      if (boom >= 0) {
        boom += dt;
        if (boom > 2.1) boom = -1;
      }
      moteAcc += dt * (0.6 + e * e * 13);
      while (moteAcc >= 1) { // 自画卷上方升起的流萤
        moteAcc -= 1;
        emit(ox + Math.random() * Math.max(20, x), oy + 2 + Math.random() * 8,
          (Math.random() - 0.5) * 8, -7 - Math.random() * 16, 1.1 + Math.random() * 1.3, 3 + Math.random() * 4, false);
      }
      if (fast > 25) { // 拖动时画轴两端甩出流光
        for (var i = 0; i < Math.min(4, Math.ceil(fast / 130)); i++) {
          emit(cx - Math.random() * speed * dt, oy + (Math.random() < 0.5 ? -1 : 59) + (Math.random() - 0.5) * 6,
            -speed * 0.12 + (Math.random() - 0.5) * 20, (Math.random() - 0.5) * 22, 0.35 + Math.random() * 0.45, 4 + Math.random() * 5, false);
        }
      }
      for (var n = motes.length - 1; n >= 0; n--) {
        var m = motes[n];
        m.age += dt;
        if (m.age >= m.life) { motes.splice(n, 1); continue; }
        if (m.spark) { var drag = Math.pow(0.08, dt); m.vx *= drag; m.vy = m.vy * drag + 40 * dt; }
        else if (m.leaf) { m.vy += 85 * dt; m.vx *= Math.pow(0.25, dt); m.rot += m.spin * dt; }
        else m.vx += Math.sin(time * 2.2 + m.rot) * 14 * dt;
        m.x += m.vx * dt;
        m.y += m.vy * dt;
      }
    }

    function celebrate() { // 落档：金箔纷飞
      var cx = ox + thumbX(Math.min(level, TRACK_MAX));
      for (var i = 0; i < level * 13 + 6; i++) {
        var a = Math.random() * Math.PI * 2, v = 30 + Math.random() * 85;
        emit(cx, oy + 29, Math.cos(a) * v, Math.sin(a) * v * 0.75 - 38, 0.7 + Math.random() * 0.7,
          2 + Math.random() * 3.2, i % 3 !== 0);
      }
    }

    function drawFx(e) {
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, fxW, fxH);
      g.globalCompositeOperation = 'lighter';

      var power = clamp((e - 0.4) / 0.6, 0, 1); // 鎏金沿轨道边走动
      if (power > 0) {
        var w = Z + 2 + 18 * spread, h = 60 + 8 * spread, r = 15, sw = w - r * 2, sh = h - r * 2, arc = Math.PI * r / 2;
        var total = 2 * (sw + sh) + 4 * arc;
        var segs = [sw, arc, sh, arc, sw, arc, sh, arc];
        var point = function (d) {
          d = ((d % total) + total) % total;
          var i = 0;
          while (d > segs[i]) { d -= segs[i]; i++; }
          var x0 = ox - 9 * spread - 1, y0 = zone.offsetTop + 3 - 8 * spread - 1, t = d / r;
          if (i === 0) return [x0 + r + d, y0];
          if (i === 1) return [x0 + w - r + Math.sin(t) * r, y0 + r - Math.cos(t) * r];
          if (i === 2) return [x0 + w, y0 + r + d];
          if (i === 3) return [x0 + w - r + Math.cos(t) * r, y0 + h - r + Math.sin(t) * r];
          if (i === 4) return [x0 + w - r - d, y0 + h];
          if (i === 5) return [x0 + r - Math.sin(t) * r, y0 + h - r + Math.cos(t) * r];
          if (i === 6) return [x0, y0 + h - r - d];
          return [x0 + r - Math.cos(t) * r, y0 + r - Math.sin(t) * r];
        };
        for (var c = 0; c < 2; c++) {
          var head = time * 62 + c * total / 2;
          for (var j = 0; j < 40; j++) {
            var p = point(head - j * 2.2), size = 11 * (1 - j / 46);
            g.globalAlpha = power * Math.pow(1 - j / 40, 1.6) * 0.55;
            g.drawImage(c ? glowJade : glowGold, p[0] - size / 2, p[1] - size / 2, size, size);
          }
        }
      }

      if (boom >= 0) drawBoomBack();

      drawAura();

      motes.forEach(function (m) {
        var k = m.age / m.life;
        if (m.spark) {
          g.globalAlpha = 1 - k;
          g.strokeStyle = m.jade ? '#a6f0d8' : '#ffdf96';
          g.lineWidth = m.size;
          g.beginPath();
          g.moveTo(m.x, m.y);
          g.lineTo(m.x - m.vx * 0.06, m.y - m.vy * 0.06);
          g.stroke();
          g.fillStyle = '#fffbe8';
          g.fillRect(m.x - m.size / 2, m.y - m.size / 2, m.size, m.size);
        } else if (m.leaf) {
          var flip = Math.abs(Math.cos(m.rot * 1.7)); // 金箔翻面时明暗闪动
          g.save();
          g.translate(m.x, m.y);
          g.rotate(m.rot);
          g.globalAlpha = 1 - k * k;
          g.fillStyle = flip > 0.75 ? '#fff3c4' : '#d9a947';
          g.fillRect(-m.size / 2, -m.size * flip / 2, m.size, Math.max(0.6, m.size * flip));
          g.restore();
        } else {
          g.globalAlpha = Math.sin(Math.PI * k) * 0.9;
          g.drawImage(m.jade ? glowJade : glowGold, m.x - m.size / 2, m.y - m.size / 2, m.size, m.size);
        }
      });
      g.globalAlpha = 1;
      if (boom >= 0) drawLotus();
      if (boom >= 0) drawRibbons();
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
    }

    function initGL() {
      if (!gl || gl.isContextLost()) return false;
      function shader(type, src) {
        var sh = gl.createShader(type);
        gl.shaderSource(sh, src);
        gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.warn('[gs] shader:', gl.getShaderInfoLog(sh));
        return sh;
      }
      var vs = shader(gl.VERTEX_SHADER, VERT), fs = shader(gl.FRAGMENT_SHADER, FRAG);
      program = gl.createProgram();
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { program = null; return false; }
      gl.useProgram(program);
      buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      var loc = gl.getAttribLocation(program, 'p');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      ['uRes', 'uDpr', 'uX', 'uT', 'uFlow', 'uE', 'uVel', 'uBurst', 'uBoom', 'uOpen', 'uSpread', 'uU', 'uBase', 'uVH'].forEach(function (n) {
        uni[n] = gl.getUniformLocation(program, n);
      });
      return true;
    }

    function useFallback() {
      if (fallback) return;
      fallback = document.createElement('div');
      fallback.className = 'gs-fallback';
      track.insertBefore(fallback, canvas.nextSibling);
    }

    function thumbX(v) { return R + (Z - R * 2) * v / Math.max(1, TRACK_MAX); }

    function ease(t) { return t * t * (3 - 2 * t); }

    // 画布尺寸恒定（不重建缓冲，所以不卡顿），只改裁剪窗口和金边
    function layoutTrack() {
      var k = spread;
      var t = 8 * (1 - k), side = 9 * (1 - k), b = 26 * (1 - k), r = 14;
      track.style.clipPath = 'inset(' + t.toFixed(2) + 'px ' + side.toFixed(2) + 'px ' + b.toFixed(2) + 'px round ' + r + 'px)';
      frameEl.style.left = frameEl.style.right = (side - 9).toFixed(2) + 'px';
      frameEl.style.top = (-5 + t).toFixed(2) + 'px';
      frameEl.style.height = (92 - t - b).toFixed(2) + 'px';
      for (var i = 0; i < labels.length; i++) labels[i].style.opacity = Math.max(0, 1 - k * 2.2).toFixed(3);
    }

    function resize() {
      if (destroyed) return;
      Z = zone.clientWidth || Z;
      W = track.clientWidth || W;
      H = track.clientHeight || H;
      bleed = (W - Z) / 2;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      var cw = Math.round(W * dpr), ch = Math.round(H * dpr);
      if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
      fxW = root.clientWidth || fxW;
      fxH = root.clientHeight || fxH;
      ox = zone.offsetLeft || ox;
      oy = zone.offsetTop + 3 || oy;
      var fw = Math.round(fxW * dpr), fh = Math.round(fxH * dpr);
      if (fx.width !== fw || fx.height !== fh) { fx.width = fw; fx.height = fh; }
    }

    function draw() {
      if (destroyed) return;
      var x = thumbX(pos), e = clamp(pos / Math.max(1, TRACK_MAX), 0, 1);
      var breath = 0.5 + 0.5 * Math.sin(time * (1.4 + e * 1.4));

      var shake = 0;
      var k = spread; // 画轴滑出画外、隐去
      thumb.style.transform = 'translate3d(' + (x - 11 + shake + k * 20) + 'px,0,0) scale(' + (dragging ? 1.06 : 1) + ')';
      thumb.style.opacity = (1 - k).toFixed(3);
      thumb.style.visibility = k > 0.985 ? 'hidden' : 'visible';
      silk.style.backgroundPosition = ((x * 0.9) % 112).toFixed(2) + 'px 0'; // 移动时轴面纹路跟着转
      halo.style.opacity = (0.12 + e * 0.55 + breath * (0.08 + e * 0.25)).toFixed(3);
      halo.style.transform = 'scale(' + (0.86 + e * 0.14 + breath * e * 0.12).toFixed(3) + ')';
      drawFx(e);
      if (boom < 0) auraEl.style.opacity = (ultra * (0.3 + 0.18 * breath)).toFixed(3);
      if (fallback) fallback.style.width = (x + bleed + k * (W - x - bleed)) + 'px';

      if (!program || gl.isContextLost()) return;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uni.uRes, canvas.width, canvas.height);
      gl.uniform1f(uni.uDpr, canvas.width / W);
      gl.uniform1f(uni.uX, x + bleed);
      gl.uniform1f(uni.uOpen, x + bleed + k * (W + 40 - x - bleed));
      gl.uniform1f(uni.uSpread, k);
      gl.uniform1f(uni.uU, ultra);
      gl.uniform1f(uni.uBase, 24 * (1 - k)); // 画面随开卷一起放大铺满
      gl.uniform1f(uni.uVH, 68 + 24 * k);
      gl.uniform1f(uni.uT, time);
      gl.uniform1f(uni.uFlow, flow);
      gl.uniform1f(uni.uE, e);
      gl.uniform1f(uni.uVel, swirl);
      gl.uniform1f(uni.uBurst, burst);
      gl.uniform1f(uni.uBoom, boom);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    function step(dt) {
      if (dragging) {
        pos += (target - pos) * (1 - Math.exp(-dt * 26));
        vel = 0;
      } else {
        vel += ((Math.min(level, TRACK_MAX) - pos) * 210 - vel * 23) * dt;
        pos = clamp(pos + vel * dt, -0.04, TRACK_MAX + 0.04);
        if (Math.abs(Math.min(level, TRACK_MAX) - pos) < 0.001 && Math.abs(vel) < 0.01) { pos = Math.min(level, TRACK_MAX); vel = 0; }
      }
      var x = thumbX(pos), speed = lastX === null ? 0 : (x - lastX) / dt;
      lastX = x;
      // 手速带动烟：drift 让整股烟被拖着走，swirl 让滑块处打旋，松手后慢慢回稳
      drift += (clamp(speed / 260, -2.2, 2.2) - drift) * Math.min(1, dt * 5);
      swirl += (clamp(speed / 420, -1.1, 1.1) - swirl) * Math.min(1, dt * 4);
      var e = clamp(pos / Math.max(1, TRACK_MAX), 0, 1);
      var uf = ultra; // 极境浓度：越高流速越快（高=慢流，极=快流）
      time += dt * (0.45 + e * 0.95 + uf * 2.4);
      flow += dt * (0.07 + e * 0.42 + uf * 1.45 + drift);
      if (burst < 1) burst = Math.min(1, burst + dt / 0.75);
      // 过了 2.6 画就随手摊开、画轴随手隐去，没有任何等待
      var goal = !dragging && level >= TRACK_MAX ? 1 : 0; // 拖到最右可拖档就开长卷（5 档模型=高；极仍走折扇）
      if (spread !== goal) {
        spread += (goal - spread) * Math.min(1, dt * (goal ? 7.5 : 14));
        if (Math.abs(goal - spread) < 0.004) spread = goal;
        layoutTrack();
      }
      var uGoal = (level === MAXL && MAXL === 4) ? 1 : 0; // 极境只在五档模型出现
      if (ultra !== uGoal) {
        ultra += (uGoal - ultra) * Math.min(1, dt * (uGoal ? 14 : 6));
        if (Math.abs(uGoal - ultra) < 0.004) ultra = uGoal;
      }
      stepFx(dt, x, speed, e);
    }

    function frame(now) {
      raf = 0;
      if (!active || destroyed) return;
      if (!root.isConnected) { active = false; return; }
      raf = requestAnimationFrame(frame);
      var busy = dragging || (level === MAXL && MAXL === 4) || pos !== Math.min(level, TRACK_MAX) || (spread > 0 && spread < 1) || (ultra > 0 && ultra < 1) || burst < 1 || boom >= 0 || Math.abs(drift) > 0.05 || (motes.length > 0 && motes[motes.length - 1].leaf);
      if (!busy && now - last < 31) return; // 静置约 30fps，给本地模型留显卡
      var dt = clamp((now - last) / 1000, 0.001, 0.05);
      last = now;
      step(dt);
      draw();
    }

    function stopLoop() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    }

    function syncText() {
      var prev = shown;
      shown = dragging ? toLevel(target) : level;
      if (shown !== prev && active && titleEl.animate) { // 换档时大金字落笔、题跋浮现（一次性动画）
        titleEl.animate([{ transform: 'scale(1.32) translateY(-3px)', opacity: 0.35 }, { transform: 'none', opacity: 1 }],
          { duration: 320, easing: 'cubic-bezier(.2,1.4,.4,1)' });
        poemEl.animate([{ transform: 'translateY(6px)', opacity: 0 }, { transform: 'none', opacity: 1 }],
          { duration: 420, easing: 'ease-out' });
      }
      titleEl.textContent = NAMES[shown] || '';
      poemEl.textContent = POEMS[shown];
      for (var i = 0; i < labels.length; i++) labels[i].classList.toggle('gs-on', i === shown);
      var isUltra = shown === MAXL && MAXL === 4;
      ultraBtn.classList.toggle('gs-on', isUltra);
      ultraBtn.setAttribute('aria-pressed', isUltra);
      zone.setAttribute('aria-valuenow', shown);
      zone.setAttribute('aria-valuetext', NAMES[shown]);
    }

    function still() { // 静止落位，画一帧
      pos = Math.min(level, TRACK_MAX); vel = 0; drift = 0; swirl = 0; burst = 1; lastX = null; motes.length = 0; boom = -1;
      spread = level >= TRACK_MAX ? 1 : 0; ultra = (level === MAXL && MAXL === 4) ? 1 : 0; resize(); layoutTrack();
      running.forEach(function (a) { a.cancel(); }); running.length = 0;
      draw();
    }

    function commit(next, quiet) {
      level = next;
      syncText();
      if (level === MAXL && MAXL === 4) { // 进「极」：画卷瞬间完全展开，不留拉杆
        spread = 1; pos = Math.min(level, TRACK_MAX); layoutTrack();
      }
      if (active) { burst = 0; if (level === MAXL && !quiet) explode(); else { boom = -1; if (!quiet) celebrate(); } } else still();
      onChange(level);
    }

    function pointerValue(ev) {
      var rect = zone.getBoundingClientRect();
      var frac = rect.width ? (ev.clientX - rect.left) / rect.width : 0; // 不受弹窗缩放动画影响
      return clamp((frac * Z - R) / (Z - R * 2) * TRACK_MAX, 0, TRACK_MAX);
    }

    function endDrag() {
      var id = pointerId;
      dragging = false;
      pointerId = null;
      zone.classList.remove('gs-drag');
      if (id !== null && zone.hasPointerCapture(id)) zone.releasePointerCapture(id);
    }

    function follow(ev) {
      target = pointerValue(ev);
      syncText();
      if (!active) { pos = target; spread = 0; ultra = 0; layoutTrack(); draw(); }
    }

    function onDown(ev) {
      if (ev.button !== 0 || dragging) return;
      ev.preventDefault();
      resize();
      dragging = true;
      pointerId = ev.pointerId;
      zone.setPointerCapture(pointerId);
      zone.classList.add('gs-drag');
      follow(ev);
    }

    function onMove(ev) {
      if (dragging && ev.pointerId === pointerId) follow(ev);
    }

    function onUp(ev) {
      if (!dragging || ev.pointerId !== pointerId) return;
      var next = toLevel(pointerValue(ev));
      endDrag();
      commit(next);
    }

    function onCancel(ev) { // 被打断：回到原档，不触发 onChange
      if (!dragging || ev.pointerId !== pointerId) return;
      endDrag();
      syncText();
      if (!active) still();
    }

    function onKey(ev) {
      var next = null;
      if (ev.key === 'ArrowRight' || ev.key === 'ArrowUp') next = level + 1;
      else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowDown') next = level - 1;
      else if (ev.key === 'Home') next = 0;
      else if (ev.key === 'End') next = MAXL;
      if (next === null) return;
      ev.preventDefault();
      next = clamp(next, 0, MAXL);
      if (next !== level && !dragging) commit(next);
    }

    // 点「极」进第五档，再点一次回到「高」
    function onUltra() {
      if (destroyed || dragging || MAXL < 4) return;
      if (level === 4) commit(MAXL - 1, true); else commit(MAXL);
    }

    var listeners = [
      [ultraBtn, 'click', onUltra],
      [zone, 'pointerdown', onDown], [zone, 'pointermove', onMove], [zone, 'pointerup', onUp],
      [zone, 'pointercancel', onCancel], [zone, 'lostpointercapture', onCancel], [zone, 'keydown', onKey],
      // 本地模型把显存挤爆时上下文可能丢失，恢复后自动重建
      [canvas, 'webglcontextlost', function (ev) { ev.preventDefault(); program = null; }],
      [canvas, 'webglcontextrestored', function () { if (initGL()) draw(); }]
    ];
    listeners.forEach(function (l) { l[0].addEventListener(l[1], l[2]); });

    var observer = new ResizeObserver(function () {
      if (!track.clientWidth) return;
      resize();
      draw();
    });
    observer.observe(track);

    if (!initGL()) useFallback();
    syncText();
    resize();
    draw();
    if (opts.labels && opts.labels.length >= 2 && opts.labels.length <= 5) applyLabels(opts.labels, opts.poems, opts.seals);

    function applyLabels(lab, poems, seals) {
      if (!lab || lab.length < 2) return;
      MAXL = lab.length - 1;
      TRACK_MAX = (MAXL === 4) ? 3 : MAXL;
      NAMES = lab.slice();
      SEALS = seals && seals.length === lab.length ? seals.slice() : lab.map(function (s) { return String(s).slice(0, 1); });
      POEMS = poems && poems.length === lab.length ? poems.slice() : lab.map(function () { return '气象万千'; });
      var old = zone.querySelectorAll('.gs-label');
      for (var i = 0; i < old.length; i++) old[i].remove();
      var count = (MAXL === 4) ? 4 : lab.length;
      for (var j = 0; j < count; j++) {
        var sp = document.createElement('span');
        sp.className = 'gs-label';
        sp.style.left = at(j);
        sp.textContent = NAMES[j];
        zone.appendChild(sp);
      }
      labels = root.querySelectorAll('.gs-label');
      var showFan = MAXL === 4;
      ultraBtn.style.display = showFan ? '' : 'none';
      if (showFan) {
        ultraBtn.setAttribute('title', (SEALS[4] || NAMES[4]) + optSubtitle);
        ultraBtn.setAttribute('aria-label', (SEALS[4] || NAMES[4]) + optSubtitle);
      }
      zone.setAttribute('aria-valuemax', MAXL);
      level = toLevel(level);
      pos = clamp(pos, 0, TRACK_MAX);
      target = clamp(target, 0, TRACK_MAX);
      if (level > TRACK_MAX) pos = TRACK_MAX;
      if (!active || !dragging) {
        pos = Math.min(level, TRACK_MAX);
        vel = 0;
        spread = level >= TRACK_MAX ? 1 : 0;
        ultra = (level === MAXL && MAXL === 4) ? 1 : 0;
        if (level !== MAXL || MAXL !== 4) boom = -1;
        layoutTrack();
      }
      syncText();
      resize();
      draw();
    }

    return {
      el: root,
      setLabels: function (lab, poems, seals) { applyLabels(lab, poems, seals); },
      getLevel: function () { return level; },
      setLevel: function (v) {
        if (destroyed) return;
        var nv = toLevel(v);
        if (nv === level) return;
        level = nv;
        syncText();
        if (!active) still();
      },
      setActive: function (on) {
        if (destroyed || !!on === active) return;
        active = !!on;
        if (active) {
          resize();
          still();
          last = performance.now();
          raf = requestAnimationFrame(frame);
        } else {
          stopLoop();
          if (dragging) { endDrag(); syncText(); }
          still();
        }
      },
      destroy: function () {
        if (destroyed) return;
        destroyed = true;
        active = false;
        stopLoop();
        if (dragging) endDrag();
        observer.disconnect();
        listeners.forEach(function (l) { l[0].removeEventListener(l[1], l[2]); });
        if (gl) {
          if (program) gl.deleteProgram(program);
          if (buffer) gl.deleteBuffer(buffer);
          var lose = gl.getExtension('WEBGL_lose_context');
          if (lose) lose.loseContext();
        }
        root.remove();
        if (--instances === 0) {
          var st = document.getElementById(STYLE_ID);
          if (st) st.remove();
        }
      }
    };
  }

  var api = { mount: mount };
  if (typeof window !== 'undefined') {
    window.FXSliders = window.FXSliders || {};
    window.FXSliders.GuFeng = api;
    // 兼容旧版直接引用 window.GuFengEffortSlider 的代码（不会覆盖已存在的其他组件）
    if (!window.GuFengEffortSlider) window.GuFengEffortSlider = api;
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
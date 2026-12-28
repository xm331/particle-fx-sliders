# 粒子光效滑杆合集（particle-fx-sliders）

一套**零依赖、零框架、零 CDN** 的通用思考强度滑杆合集。既能直接内嵌到**任何普通网页 / H5 / 网站 / AI 中转站 / React / Vue / Electron**，也附带 **Cherry Studio 桌面版一键注入包**。

> **在线预览（点开即玩）**：`https://xm331.github.io/particle-fx-sliders/`
> 本地预览：直接双击仓库根目录的 **`index.html`**。

---

## 亮点：古风展卷山岚 v15（通用五名版）

- **位置对号固定五名**：不认模型自己起的档位名（超高 / 极高 / 极致 / ultra / ultra_max 都无所谓），只按模型档位的**先后顺序 1~N** 对上咱们的名字：

  | 模型真实档位个数（剔除 `default` 后） | 我们面板上的名字 | 折扇 |
  | --- | --- | --- |
  | **2 档** | `低 / 高` | 无 |
  | **3 档** | `低 / 中 / 高` | 无 |
  | **4 档** | `关 / 低 / 中 / 高` | 无 |
  | **5 档** | `关 / 低 / 中 / 高` + `极` | **有**（顶部折扇） |
  | **6、7 档及以上** | 自动抽中间水档后显示 `关 / 低 / 中 / 高 / 极` | **有**（最高档必留） |

- **抽水档规则（6 档及以上）**：最低档和最高档**一定保留**，中间按 `round(k*(n-1)/4)` 均匀挑 3 个代表档凑满 5 个位置，被抽掉的中间档绝不调用。
- **诗意画面**：左上大金字就是当前档名（无「神思」大字、无红色印章）、下方「思考强度」、右侧古诗（关=止水无波 / 低=微岚初起 / 中=流云出岫 / 高=气象万千 / 极=千里江山）。
- **原版视觉与新版特效**：
  - 拉到最右可拖档（如第 4 格「高」）：画卷顺滑铺展开铺满、拉杆隐去、山水慢速流动。
  - 点折扇进「极」：**0.14 秒立体金莲瞬间怒放撑开，花瓣立刻向外炸裂成金瓣雨散去**，同时**一青一红两条丝带**从莲心激射而出、绕莲一圈后甩出画外，留下极境山水全展与靛青夜空星河快流。

---

## 一、30 秒接入任何网页 / 网站 / AI 中转站（通用桥 `GuFengAdapter`）

只需两个文件（放进你的静态目录即可，无需 npm / 打包器）：
- `sliders/gufeng-jinlian.js` —— 滑杆本体（WebGL 展卷山水 + 金莲）
- `sliders/gufeng-adapter.js` —— 通用桥接适配器（帮你做抽档、映射、弹窗浮层、原生按钮联动）

### 方式 A：纯网页内嵌（滑杆直接常驻显示在 div 里）

```html
<div id="box" style="max-width:340px"></div>
<script src="./sliders/gufeng-jinlian.js"></script>
<script src="./sliders/gufeng-adapter.js"></script>
<script>
  GuFengAdapter.attach({
    mount: '#box',                                      // 内嵌容器选择器或 DOM 元素
    gears: ['关闭', '轻度', '均衡', '超高', '极致'],       // 名字随便写！顺序 1~5 自动对 关低中高极
    values: ['none', 'low', 'medium', 'high', 'max'],    // 传给 onChange 的真实参数值（可省，默认取 gears）
    initialValue: 'low',
    onChange: function (val, info) {
      // val 就是上面 values 里对应的真实值；info = { index, label, nativeIndex }
      console.log('面板显示：', info.label, '实际给模型的参数：', val);
    }
  });
</script>
```
> 内嵌模式下动画默认常驻开启，无需手动调 `setActive(true)`。宿主页面隐藏时适配器会自动暂停帧循环省电。

### 方式 B：接入你自己网站 / 中转站的参数函数（胶囊 + 浮层）

```js
var ad = GuFengAdapter.attach({
  trigger: '#my-native-btn',       // 原生按钮（会在旁边插古风小胶囊并隐藏原生按钮）
  position: 'above',               // 浮层在按钮上方（默认 above；放不下会自动翻转）
  triggerTitle: '思考',            // 小胶囊上的标题，默认「神思」
  gears: ['off', 'low', 'med', 'hi', 'ultra'], // 支持 2~7+ 档自动映射
  values: ['none', 'low', 'medium', 'high', 'xhigh'],
  onChange: function (val, info) {
    // 接到你自己的参数更新函数 / API 请求体：
    myChatConfig.reasoning_effort = val;
  }
});

// 用户切换模型时：一行同步新模型的档位与当前值（滑杆格数和折扇自动跟着变）
ad.setGears(['low', 'high'], ['low', 'auto'], 'auto');
```

### 方式 C：自动接管网站已有的原生单选弹窗（不传 gears）

适合**第三方中转站网页、油猴脚本、Electron 注入**——你不需要知道它每个档位叫什么名字，适配器自己点开弹窗读单选项：

```js
GuFengAdapter.attach({
  trigger: 'button.thinking-btn',              // 网站原生思考按钮（选择器 / DOM / 函数）
  popoverItemSelector: 'button[role="radio"]', // 弹窗内档位单选项选择器（默认即此值）
  valueAttr: 'value',                          // 真实值属性名（默认依次尝试 value / data-value / 文字）
  skipValues: ['default'],                     // 忽略的占位项（默认 ['default']）
  onChange: function (val, info) {             // 可选：改档成功后回调你
    console.log('已把原生菜单切到', val);
  }
  // 默认无需写 onChange：适配器会自动打开原生弹窗、替你 .click() 对应的真实单选项并关掉弹窗
});
```

**适配器内部稳定性设计**：
- **安全改档无死循环**：改档与探测只用 `childList` 节点增删监听（MutationObserver），绝不在观察器回调里开关弹窗；按真实时钟（`Date.now()`）算超时，窗口最小化到托盘被浏览器节流也不会卡死。
- **切档串行队列**：快速连点滑杆时会合并执行最新一次目标档位，不排队打架；改档失败自动回读原生状态恢复显示。
- **资源干净释放**：调 `ad.destroy()` 会解绑全部定时器、观察器、事件监听，销毁 WebGL context 并还原原生按钮显示。

返回实例方法：`open()` / `close()` / `setGears(gears, values, currentValue)` / `setValue(v)` / `getState()` / `destroy()`。

---

## 二、Cherry Studio 桌面版一键注入包（`cherry-studio/`）

仓库 **`cherry-studio/`** 目录已更新为与上面一致的 v15 古风滑杆（桌面实测验证）。

- **安装**：下载整个 `cherry-studio/` 文件夹，双击 **`start-slider.cmd`**（自动装 `websocket-client`、带调试口启动 Cherry、后台启动守护注入）。
- **还原**：双击 **`stop-restore.cmd`**（停守护并刷新 Cherry 主界面，恢复官方原生思考控件，聊天记录不受影响）。
- **守护热启动**：守护 `daemon.py` 每 4 秒巡检一次，发现桥接掉了（如刷新页面、软件重启）自动重新注入 v15。
- **安全说明**：纯 CDP 内存注入，不改 `app.asar` 安装包、不改数据库。

详细规则、路径环境变量配置、Mac/Linux 启动方式见 **[`cherry-studio/README.md`](./cherry-studio/README.md)**。

### 其他主流软件 / 平台接入建议

只要软件界面是**网页技术（DOM + WebGL）**渲染的（浏览器网页、Electron 桌面壳、WebView2），就能用上面的 `GuFengAdapter` 接入：

| 平台举例 | 推荐接法 |
| --- | --- |
| **Cherry Studio** | 直接用 `cherry-studio/` 一键包 |
| **Open WebUI / LobeChat / NextChat 网页版或自部署站** | 源码内嵌方式 A/B（在 `onChange` 里更新它的模型参数 state），或油猴脚本用方式 C 接管原生单选 |
| **Chatbox / 其他 Electron 中转站** | 源码直接 `mount` 最稳；闭源运行时注入用方式 C 并改对 `trigger` 与 `popoverItemSelector` 即可 |
| **DeepSeek / Kimi / 豆包等官方网页** | 若只有「深度思考：开/关」两档，可建 `gears: ['off', 'on']` 映射成咱们的 `低 / 高`（或自定义 `values`），或直接只把 2 档映射到 `none / high` 走第 1、2 格 |

---

## 三、原生底层 API（不用桥接、纯手控 `mount()`）

如果只想自己完全控制 DOM 与档位文字，直接引 `sliders/gufeng-jinlian.js` 或 `sliders/mini-universe.js`：

| 名称 | 文件路径 | 全局对象 | 默认档位 | 特色 |
| --- | --- | --- | --- | --- |
| **展卷山岚 · 金莲极境 v15** | `sliders/gufeng-jinlian.js` | `window.FXSliders.GuFeng`（兼容 `window.GuFengEffortSlider`、CommonJS） | `['关','低','中','高','极']` | `labels` 支持传 **2~5 个**自定义名字；折扇在 `labels.length === 5` 时显示；`onChange(posIdx)` 回调位置下标 |
| **微型宇宙 · 白玉珠与黑洞** | `sliders/mini-universe.js` | `window.FXSliders.Universe` | `['Light','Mid','High','Pro']` | 固定 292×174，四档白玉珠拉伸流光，左上小火箭切卡冈图雅黑洞模式 |

纯手控注意两点：
1. 组件 `mount()` 后默认静止省电，常驻页面请调 **`ctrl.setActive(true)`**；放进弹窗时打开调 `setActive(true)`、关闭调 `setActive(false)`，卸载调 `ctrl.destroy()`。
2. 2 档组件（`labels` 长度 2）时位置下标为 `0=低, 1=高`；3 档为 `0,1,2`；4 档为 `0~3`（无折扇）；5 档时 `0~3` 是轨道上的「关/低/中/高」，`4` 是点折扇得到的「极」。6 档及以上的抽水档请用上面的 `GuFengAdapter`，不要自己硬塞超过 5 个 label（原生 `mount` 的 `labels` 最多 5 个）。

微型宇宙专属方法与参数：`setBlackHoleMode(bool)` / `isBlackHoleMode()` / `caption` / `bhLabel` / `bhCaption` / `blackHoleMode` / `onModeChange(isBh)`（详见 `sliders/mini-universe.js` 文件头注释）。

### React 使用示例（微型宇宙通用写法）

```jsx
import { useEffect, useRef } from 'react';
import './sliders/mini-universe.js';

export default function UniverseSlider({ level, onChange }) {
  const boxRef = useRef(null), ctrlRef = useRef(null);
  useEffect(() => {
    const ctrl = window.FXSliders.Universe.mount({ container: boxRef.current, initialLevel: level, onChange });
    ctrl.setActive(true);
    ctrlRef.current = ctrl;
    return () => ctrl.destroy();
  }, []);
  useEffect(() => { ctrlRef.current?.setLevel(level); }, [level]);
  return <div ref={boxRef} style={{ width: 300, height: 180 }} />;
}
```

---

## 四、把文件直接甩给 AI 帮你接入（复制提示词）

```text
请把随附的两个 .js 文件（gufeng-jinlian.js、gufeng-adapter.js）接入我当前的项目。请先读文件顶部的中文说明：
1. 不要修改这两个文件内部的 WebGL 着色器、CSS 数值、动画曲线与花瓣丝带参数，保持原视觉效果。
2. 如果我只需要滑杆常驻在页面里，用 GuFengAdapter.attach({ mount: '我的容器选择器', gears, values, onChange })；
   如果要接管网站已有的思考弹窗，用 GuFengAdapter.attach({ trigger: '原生按钮选择器', popoverItemSelector: '原生单选选择器' })。
3. 档位映射严格按适配器内置规则：按模型档位顺序对固定名「关/低/中/高/极」，6档及以上自动抽中间档保留首尾，不要自己改成按原生名字硬编码匹配。
4. 组件在 React/Vue 组件卸载或弹窗关闭销毁时请调用实例 destroy()，避免定时器与 WebGL 上下文泄漏。
我的项目位置和需求是：【在这里写你的项目结构、原生按钮在哪、参数存到哪个 state】
```

---

## 文件结构

```text
particle-fx-sliders/
├── README.md                       # 本说明（通用接入指南 + 档位规则 + Cherry 包说明）
├── LICENSE                         # MIT 开源协议
├── index.html                      # 在线预览页（GitHub Pages 首页，也可本地双击打开）
├── cherry-studio/                  # ★ Cherry Studio 一键注入包（v15 同步桌面实装版）
│   ├── README.md                   # Cherry 专用说明与 FAQ
│   ├── gufeng_bridge.js            # Cherry 桥接（原生 radio 探测/位置映射/安全改档/切模型跟随）
│   ├── gufeng_slider_v15_lib.js    # v15 古风滑杆库（与 sliders/gufeng-jinlian.js 同源）
│   ├── daemon.py                   # 守护进程（每 4 秒巡检自动补注，单实例锁）
│   ├── start.py / start-slider.cmd # 一键启动脚本
│   └── stop.py / stop-restore.cmd  # 一键还原官方界面脚本
└── sliders/
    ├── gufeng-jinlian.js           # ★ 古风展卷山岚 v15 通用滑杆本体（零依赖单文件）
    ├── gufeng-adapter.js           # ★ 通用桥接 GuFengAdapter（内嵌/胶囊浮层/原生弹窗接管 三合一）
    └── mini-universe.js            # 微型宇宙 · 白玉珠与黑洞四档滑杆
```

## 许可与致谢

- MIT License，可自由使用、修改、分发（含商用）。
- 视觉灵感致谢：古风展卷山岚参考 Claude 思考强度动效概念并由本项目独立实现 3D 花瓣与丝带程序；微型宇宙参考 Gemini 思考强度视觉概念。

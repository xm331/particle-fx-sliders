# 粒子光效滑杆合集（particle-fx-sliders）

包含两部分内容，按需自取：
1. **`sliders/` 通用组件库**：两个**零依赖、零框架、零 CDN** 的交互滑杆（古风金莲 **五档：关/低/中/高/极** + 白玉珠黑洞四档），独立 `.js` 文件，可嵌入任何网页、H5、Electron、WebView2、浏览器插件、React / Vue 项目或任何支持 HTML+JS 的软件。
2. **`cherry-studio/` 现成注入包**：**Cherry Studio 桌面版一键适配包**，不用写代码，双击就能把输入框的原生思考弹窗换成古风金莲摇杆，**自动识别模型真实思考档位、自动改字、真实调档**（详情见 [`cherry-studio/README.md`](./cherry-studio/README.md)）。

- **视觉与特效完整保留**：展卷山岚的五档「金莲极境」、微型宇宙的白玉珠拉伸与卡冈图雅黑洞均为原版渲染代码，仅做了通用化外壳封装。
- **统一接入契约**：两个滑杆的 `mount()` 参数与返回方法完全一致，学会一个就会另一个。
- **同页多实例安全**：无硬编码 DOM id、不污染宿主页面 `:root` CSS 变量、不改 `document.body` 类名；组件 destroy 后彻底释放 WebGL 与事件监听。

> 在线预览（已开启 GitHub Pages）：`https://xm331.github.io/particle-fx-sliders/`
> 本地预览：直接双击仓库根目录的 **`index.html`** 即可打开。

---

## 一、Cherry Studio 桌面版：直接一键注入（已实测适配）

如果你想让 **Cherry Studio** 里的思考档位变成古风摇杆，不用看下面的通用 API，直接进 [`cherry-studio/`](./cherry-studio/) 文件夹：

- 装环境：电脑有 Python 3 即可（首次运行会自动装 `websocket-client`）。
- 启动：双击 **`cherry-studio/start-slider.cmd`**。它会自动找到 Cherry、带调试接口启动、后台自动注入并常驻维护（刷新页面或界面重载后会自动补注入）。
- 还原：双击 **`cherry-studio/stop-restore.cmd`**，立即停止守护并刷新 Cherry 界面，恢复官方原版控件，不丢任何聊天记录。
- **安全说明**：纯 CDP（Chrome DevTools Protocol）内存注入，**不改 `app.asar`、不改数据库、不写注册表**，官方软件文件一个不动。

Cherry 适配包详细参数、原理、Mac/Linux 手动启动方式与排障见 **[`cherry-studio/README.md`](./cherry-studio/README.md)**。

---

## 二、这两个摇杆分别能适配市面上哪些软件？

先说清一个关键事实，免得误解：

这两个摇杆本质都是**网页组件（DOM + WebGL + CSS）**。所以适配任何软件都分两层：
1. **能不能挂进去显示并跑动画** → 取决于该软件的聊天界面**是不是用网页技术渲染的**（浏览器网页、Electron 桌面壳、WebView2 内嵌网页都是）。是网页就能挂！
2. **拨动滑杆能不能真的改变模型思考强度** → 取决于**参数对接层**。你可以通过组件自带的 `onChange(level)` 回调去改接口参数，或者桥接点击软件自己的原生开关。

> 目前仓库**已经把“自动识别原生思考档位并联动改参数”的桥接写好的软件只有 Cherry Studio**（`cherry-studio/gufeng_bridge.js` 配古风摇杆）。其他软件虽然界面能挂进去，但需要你写几行 `onChange` 对接代码，或者按下面说的方法改桥接。

### 市面主流软件 / 平台适配对照表

| 软件 / 平台（举例） | 界面内核 | 两个通用摇杆（`sliders/` 里古风版、宇宙版）能挂进去显示吗？ | 联动思考参数的情况与推荐做法 |
| --- | --- | --- | --- |
| **Cherry Studio 桌面版** | Electron（网页） | ✅ 能 | **古风版已一键全适配**（用 `cherry-studio/` 注入包，自动读原生档位改字、真实调参）。宇宙版可用 `mount()` 挂载后自行写 `onChange` 对接（见下文第四节）。 |
| **Chatbox 桌面版** | Electron（网页） | ✅ 能（原理同 Cherry，带 `--remote-debugging-port` 启动后可用 CDP 注入） | ⚠️ **需自己对接**：Chatbox 的思考开关不是 Cherry 那套 `button[role="radio"]` 结构。闭源版注入需改桥接选择器；若你有它的开源代码，直接把 `sliders/` 放进 React 组件里用 `mount()` 最稳。 |
| **NextChat（ChatGPT-Next-Web）桌面版 / 网页版** | Electron / Web | ✅ 能 | ⚠️ **需自己对接**：开源项目推荐直接源码引入组件，在 `onChange` 里改它的 `reasoning_effort` / 推理配置状态；桌面版运行时注入同样要写对应选择器桥。 |
| **LobeChat 桌面版 / 网页版** | Next.js 网页 / Electron | ✅ 能 | ⚠️ **需自己对接**：推荐直接源码内嵌 `sliders/`，在 `onChange` 里调用它的模型参数更新函数。 |
| **Open WebUI / LibreChat 等自部署网页平台** | Web 网页 | ✅ 能（改前端模板挂载，或用浏览器油猴脚本注入） | ⚠️ **需自己对接**：在 `onChange` 里把档位映射成该平台发给后端的 `reasoning_effort` 或 `think` 参数。 |
| **网页版 AI 助手**（DeepSeek、Kimi、豆包、通义、元宝、ChatGPT、Claude、Gemini 等网页版） | 浏览器网页 | ✅ 能（按 `F12` 在 Console 粘贴挂载代码即可显示，或封装成油猴脚本 Tampermonkey） | ⚠️ **受限于官方网页开关**：多数官方网页只有“深度思考：开/关”一个开关，没有 3～5 档强度。可映射成第 0 档关思考、最高档（古风版为第 5 档「极」）开思考，中间档隐藏或不映射；不控制思考的页面就只能纯展示。 |
| **嵌入了 WebView2 网页窗口的桌面软件**（如部分 Windows 工具、IDE 插件面板） | WebView2 | ✅ 能（在该 WebView2 页面里注入或挂载） | ⚠️ **需自己对接**：用宿主暴露的 `window.chrome.webview.postMessage` 或页面自己的参数函数传档。 |
| **纯原生绘制的客户端**（非 Electron、非 WebView2 的 Qt / C++ / WinUI / Swift 原生控件界面） | 原生非网页 | ❌ 挂不进去 | ❌ 没有 DOM/WebGL 运行环境，网页滑杆无法直接挂载，只能另写原生控件。 |
| **手机原生 App**（iOS / Android 官方客户端） | 原生 App | ❌ 不能直接注入 | ❌ 手机沙箱不支持这种注入方式。但你自己开发的混合 App（H5 页面 / React Native WebView / uni-app 内嵌网页）可以直接使用 `sliders/`。 |

---

## 三、Cherry Studio 的具体适配方法（原理 + 手动做法 + 换皮方法）

仓库里的 Cherry 桥接是怎么做到的？理解了这个，你不仅能改 Cherry，还能举一反三改其他 Electron 软件。

### 3.1 注入原理（4 步）
1. **开调试口**：给 Cherry 启动命令加上 `--remote-debugging-port=9222`。这样本机 `127.0.0.1:9222` 会暴露 Chrome 调试接口（CDP）。
2. **找主窗口**：请求 `GET http://127.0.0.1:9222/json/list`，从列表里挑出主聊天窗口——URL 路径含 `/windows/main/index.html` 的那个（**不要选划词助手 `/windows/selection/...` 或工具条窗口**，它们也是独立网页）。
3. **合并并注入代码**：把 `gufeng_slider_v7_lib.js` 的内容序列化成字符串，替换 `gufeng_bridge.js` 里的占位符 `__GUFENG_LIB_CODE__`，然后通过 CDP 的 `Runtime.evaluate` 把合并后的大段 JS 发给那个 WebSocket 执行。
4. **桥接内部逻辑**（`gufeng_bridge.js` 做的事）：
   - 清理旧实例，在页面挂载一个小型 CSS 与浮层容器 `#cs-effort-pop`，在输入框工具栏插入古风胶囊按钮 `#cs-effort-trigger`，隐藏 Cherry 原生弹窗但保留它的逻辑。
   - `probeNativeEfforts()` 自动短暂唤出原生思考弹窗，读取里面所有 `button[role="radio"]` 的 `value` 和首行文字（如 `none/low/high/max`），剔除 `default`，按映射表生成中文标签、印章字和 4 字题诗。
   - `applyGearLayout()` 根据原生档位数量（2/3/4/≥5 档）决定哪些物理槽位显示刻度（隐藏不用的 `.gs-label`），并调用滑杆库的 `ctrl.setLabels()` 实时改字。
   - 用户拨动摇杆触发 `onChange(slot)` → 经 `applyEffortNative(value)` 找到原生 `button[role="radio"][value="..."]` 触发点击，真正走 Cherry 自己的设置流程。

### 3.2 手动注入一次（不用守护进程，调试用）
如果你不想跑 Python 守护，只想手动试一次：
1. 关掉 Cherry，在终端执行（Windows 路径按你实际安装位置改）：
   ```bat
   "%LOCALAPPDATA%\Programs\Cherry Studio\Cherry Studio.exe" --remote-debugging-port=9222
   ```
2. 打开 `cherry-studio/daemon.py` 的逻辑用 Python 跑一次 `build_js()` 并通过 WebSocket 发到主窗口；或者直接用浏览器打开 `http://127.0.0.1:9222` 找到对应页面调试台执行合并后的 JS。

### 3.3 想把「白玉珠黑洞版」也放进 Cherry，或者想适配别的软件？
- **放进 Cherry**：`cherry-studio/` 里现成的一键桥接绑的是古风 v7 摇杆的库接口。如果你更喜欢白玉珠+黑洞，可以把 `sliders/mini-universe.js` 挂进 Cherry 界面（用 CDP 注入一个挂载脚本，`mount({ container, initialLevel, onChange })`），在 `onChange` 里把档位 `0~3` 对应到你想触发的原生档位按钮即可。注意白玉珠黑洞版默认是 4 档（`Light/Mid/High/Pro`），原生 2 档或 3 档模型的映射关系需要你自己定规则（比如 2 档模型映射 `0→none, 3→high`）。
- **适配其他 Electron 软件（如 Chatbox）**：复制 `cherry-studio/` 里的 `daemon.py`（改一下找主窗口的 URL 匹配规则）和 `gufeng_bridge.js`，重点改桥接里的 3 个函数即可：
  - `findNativeBtn()`：找到目标软件里“思考强度/深度思考”的原生入口按钮；
  - `probeNativeEfforts()`：改成读取目标软件弹窗里的档位选项；
  - `applyEffortNative()`：改成点击目标软件对应的档位控件。

下面这段提示词可以直接连文件一起甩给 AI，让它帮你改：

```text
附件是 Cherry Studio 的古风思考滑杆桥接（gufeng_bridge.js）、滑杆库和通用组件。
我要把思考档位滑杆适配到【这里填软件名，如 Chatbox 桌面版 / 某 Electron 客户端 / 某个网页】，请帮我改造桥接层：
1. 滑杆视觉渲染代码一个字不要改，只改外层桥接逻辑（找按钮、读档位、写档位）。
2. 目标软件的原生思考控件情况如下：【描述一下它的按钮长什么样，或者贴一段你按 F12 复制出来的 HTML】
3. 用 CDP（Chrome DevTools Protocol）方式注入的，请保留幂等检查（已经挂载就不要重复挂载）和清理旧 DOM 的逻辑。
4. 目标模型的原生思考档位如果是 2 档或 3 档，请合理映射到滑杆物理槽位，并调用 setLabels（古风库）或 labels 参数（通用库）同步显示中文档位名。拨动滑杆时必须真实触发目标软件的参数修改，不能只改 UI 文字。
```

---

## 四、两个通用滑杆组件一览（用于你自己写的网页 / 源码项目）

| 名称 | 文件路径 | 全局对象 | 默认尺寸 | 默认档位文字 | 默认 initialLevel | 特色 |
| --- | --- | --- | --- | --- | --- | --- |
| **展卷山岚 · 金莲极境**（五档，Claude 原版视觉） | `sliders/gufeng-jinlian.js` | `window.FXSliders.GuFeng` | 自适应宽度（最大 320px，建议容器宽 280~340px） | `['关','低','中','高','极']` | `0` | 青绿山水 WebGL 卷轴随滑块展开，行楷金标 + 红印章；**拉到第 3 档触发金莲爆炸、流光绫、流星金箔**；**点顶部小折扇进第 5 档「极」**——长卷尽展、靛青夜空 + 金碧山河 + 星河灯火，再点一次回到「高」。内嵌子集化毛笔楷书字体，断网也有行楷金标。无 WebGL 自动退化为渐变条。 |
| **微型宇宙 · 白玉珠与黑洞**（四档，Gemini 原版视觉） | `sliders/mini-universe.js` | `window.FXSliders.Universe` | **固定 292px × 174px** | `['Light','Mid','High','Pro']` | `1` | 白玉珠速度拉伸（Squash & Stretch）、十字星芒、彗尾星尘轨道；点左上角**小火箭**切换 3D 引力透镜**黑洞 Pro Max**（纯视觉形态切换，不改变档位值）。 |

> **五档说明（展卷山岚）**：滑轨本身是 4 个物理槽位（关/低/中/高），`onChange` 回调值是 `0~4`；第 5 档「极」不走滑轨，由卡片顶部的小折扇按钮切换（键盘 ← → 只在 0~3 之间走）。微型宇宙仍是 0~3 四档。
>
> 兼容说明：`gufeng-jinlian.js` 同时挂载 `window.GuFengEffortSlider`（仅当该全局名未被占用时），方便原有代码直接替换文件；也支持 CommonJS `require()`。

---

## 30 秒接入（普通网页）

把 `sliders/` 里需要的 `.js` 文件复制进你的项目，然后：

```html
<!-- 容器建议宽度：展卷山岚 >= 280px；微型宇宙 >= 300px -->
<div id="my-slider" style="width:320px;margin:0 auto"></div>

<script src="./sliders/gufeng-jinlian.js"></script>
<script>
  var ctrl = window.FXSliders.GuFeng.mount({
    container: '#my-slider',        // 传 DOM 元素或选择器字符串都行
    initialLevel: 0,                // 0, 1, 2, 3, 4（4 = 极）
    onChange: function (level) {    // 用户拖动 / 按方向键 / 点顶部折扇时触发，level 为 0~4
      var effortMap = ['none', 'low', 'medium', 'high', 'xhigh'];
      console.log('档位:', level, '对应思考强度:', effortMap[level]);
      // 在这里调你自己的接口 / 发消息给后端
    }
  });

  // ★ 重要：挂载后默认是「静止画面」（不跑动画循环，最省电）。
  //   常驻在页面里 → 调 setActive(true) 启动动画；
  //   放在弹窗里 → 弹窗打开时 setActive(true)，弹窗关闭时 setActive(false)。
  ctrl.setActive(true);
</script>
```

微型宇宙（`mini-universe.js`）写法一模一样，只把对象换成 `window.FXSliders.Universe` 即可。

---

## 统一 API 契约

### `mount(options)` → `ctrl`

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `container` | `HTMLElement` 或 CSS 选择器 `string` | ✅ | 组件挂载到的容器元素（必须已存在于 DOM）。不会自动往 `body` 塞东西。 |
| `initialLevel` | `number` (0~4) | 否 | 初始档位（展卷山岚 `0~4`，默认 `0`；微型宇宙 `0~3`，默认 `1`）。 |
| `onChange` | `function(level, name?)` | 否 | 用户交互改档时回调。展卷山岚回调 `(level)`；微型宇宙额外带第二个参数 `(level, name)`（如 `'Pro'`）。 |
| `labels` | `string[]` | 否 | 自定义档位文字：展卷山岚传 **5 个**（默认 `['关','低','中','高','极']`），微型宇宙传 **4 个**；不传或长度不对则 100% 用原版文案。 |

**各自专属可选参数**（不影响默认外观）：

- 展卷山岚：`title`（左上标题，默认 `'神思'`）、`subtitle`（副标题，默认 `'思考强度'`）、`poems`（5 档题诗数组，默认 `['止水无波','微岚初起','流云出岫','气象万千','千里江山']`）。
- 微型宇宙：`caption`（默认 `'思考强度'`）、`bhLabel`（黑洞模式胶囊文字，默认 `'Pro Max'`）、`bhCaption`（默认 `'宇宙核心'`）、`blackHoleMode`（初始直接进黑洞模式，默认 `false`）、`onModeChange(function(isBlackHole))`（火箭切换黑洞时回调）。

### 返回的 `ctrl` 方法

| 方法 | 作用 |
| --- | --- |
| `ctrl.setLevel(level)` | **程序外部同步档位**：只改视觉和文字，**绝不触发 `onChange`**（防止状态回环死循环）。 |
| `ctrl.getLevel()` | 返回当前档位（展卷山岚 `0~4`，`4` 即「极」；微型宇宙 `0~3`，另有别名 `getIndex()`）。 |
| `ctrl.setActive(bool)` | `true` 启动动画循环；`false` 彻底停止 rAF（微型宇宙还会暂停 CSS 边框动画）并保留当前静态画面。 |
| `ctrl.destroy()` | 销毁实例：解绑全部事件、停循环、断开 ResizeObserver、释放 WebGL context、移除 DOM（最后一个实例销毁时连共享 `<style>` 一起移除）。重复调用安全。 |
| `ctrl.el` | 组件根 DOM 节点，方便外层调间距/缩放。 |
| `ctrl.setBlackHoleMode(bool)` | **仅微型宇宙**：程序化切换「白玉珠滑杆 ↔ 黑洞」视觉模式（等同点左上角小火箭）。 |

### 弹窗 / 抽屉 / 浮层场景（省电关键）

```js
// 弹窗打开时（先让 DOM 显示出来）：
modal.style.display = 'block';
ctrl.setActive(true);

// 弹窗关闭时（DOM 隐藏即可，组件不用销毁，下次打开继续用）：
ctrl.setActive(false);
modal.style.display = 'none';

// 如果弹窗以后都不用了：
ctrl.destroy();
```

### React 示例

```jsx
import { useEffect, useRef } from 'react';
// 确保组件脚本已通过 script 标签或 import 方式加载，挂载到 window.FXSliders 上
import './sliders/mini-universe.js'; // 若打包器不支持直接 import，把 <script> 放到 index.html 即可

export default function UniverseSlider({ level, onChange }) {
  const boxRef = useRef(null);
  const ctrlRef = useRef(null);

  useEffect(() => {
    const ctrl = window.FXSliders.Universe.mount({
      container: boxRef.current,
      initialLevel: level,
      onChange,
    });
    ctrl.setActive(true);
    ctrlRef.current = ctrl;
    return () => ctrl.destroy();
  }, []);

  // 外部状态变化时同步给滑杆（不会反过来触发 onChange 死循环）
  useEffect(() => { ctrlRef.current?.setLevel(level); }, [level]);

  return <div ref={boxRef} style={{ width: 300, height: 180 }} />;
}
```

---

## 直接甩给 AI 接入：复制这段提示词

当你要把滑杆嵌进某个项目（比如某个 Electron 软件、某个聊天客户端、你自己的网站）时，**把对应的 `.js` 文件 + 下面这段话一起发给 AI** 即可：

```text
我要把附件这个零依赖滑杆组件嵌进我当前的项目里。请你先阅读它文件顶部的中文接入契约注释，严格遵守以下规则：
1. 把 .js 文件放进项目合适的位置（或读取它的代码按项目规范引入），不要修改文件内部任何 CSS 数值、WebGL 着色器、动画曲线、颜色与粒子参数——视觉必须保持原样。
2. 先检查项目技术栈（纯 HTML / React / Vue / Electron 渲染进程 / WebView2 等），用组件自带的 mount({ container, initialLevel, onChange }) 挂载，挂载后调用 setActive(true)。
3. 如果嵌入的是弹窗/抽屉/气泡浮层：弹窗打开显示时调 ctrl.setActive(true)，关闭隐藏时调 ctrl.setActive(false)；组件卸载时务必调 ctrl.destroy()。
4. 把我业务里的状态变量（初始档位、外部档位切换）通过 initialLevel 和 ctrl.setLevel(v) 同步；把用户改档通过 onChange(level) 接到我现有的参数更新函数上。档位对应关系：0=关/none，1=低/low，2=中/medium，3=高/high，4=极/xhigh（第 5 档仅展卷山岚有；微型宇宙为 0~3。如果项目有自己的映射表就按项目的来）。不要靠监听 DOM 模拟点击第三方原生按钮——直接在我的代码层读写参数。
5. 组件默认文案、专属方法（如微型宇宙的 setBlackHoleMode）都在文件头注释里写清楚了，按需使用即可。
我的目标嵌入位置/需求是：【在这里写你想嵌到哪里、档位对应什么功能】
```

---

## 文件结构

```text
particle-fx-sliders/
├── README.md                       # 总说明（通用组件用法 + 市面软件适配对照表 + Cherry 适配原理）
├── LICENSE                         # MIT 开源协议，可自由商用/修改/分发
├── index.html                      # 本地双击即可运行的双组件预览 + 弹窗测试页（含五档演示）
├── cherry-studio/                  # ★ Cherry Studio 桌面版一键注入适配包（古风摇杆自动读档位）
│   ├── README.md                   # Cherry 注入包专用说明（一键启动/还原/FAQ）
│   ├── start-slider.cmd            # 双击一键启动 Cherry 并注入古风摇杆
│   ├── stop-restore.cmd            # 双击停止注入并立即还原 Cherry 官方原生控件
│   ├── start.py                    # 启动逻辑（自动找 Cherry、装依赖、开调试口、拉起守护）
│   ├── stop.py                     # 停止守护 + 刷新界面还原
│   ├── daemon.py                   # 后台守护（自动检测并注入，支持环境变量改端口）
│   ├── gufeng_bridge.js            # Cherry 原生思考档位桥接层（N 档自动适配）
│   └── gufeng_slider_v7_lib.js     # 带动态改字接口的古风滑杆 WebGL 核心库
└── sliders/                        # 两个独立通用网页滑杆组件（可嵌任何网页/前端项目）
    ├── gufeng-jinlian.js           # 展卷山岚 · 金莲极境 五档（window.FXSliders.GuFeng）
    └── mini-universe.js            # 微型宇宙 · 白玉珠与黑洞（window.FXSliders.Universe）
```

## 许可与致谢

- 开源协议：[MIT](./LICENSE)，拿去随便用。
- 原版视觉与交互分别由 Claude（展卷山岚，现为 v13 五档「金莲极境」）与 Gemini（微型宇宙 V4）创作，本仓库负责剥离特定软件桥接层、统一通用接口与多实例隔离封装。

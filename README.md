# 粒子光效滑杆合集（particle-fx-sliders）

两个**零依赖、零框架、零 CDN** 的四档交互滑杆组件，每个都是一个独立的 `.js` 文件，可直接嵌入任何网页、H5、Electron、WebView2、浏览器插件、React / Vue 项目或任何支持 HTML+JS 的软件。

- **视觉与特效完整保留**：展卷山岚的金莲破境、微型宇宙的白玉珠拉伸与卡冈图雅黑洞均为原版渲染代码，仅做了通用化外壳封装。
- **统一接入契约**：两个滑杆的 `mount()` 参数与返回方法完全一致，学会一个就会另一个。
- **同页多实例安全**：无硬编码 DOM id、不污染宿主页面 `:root` CSS 变量、不改 `document.body` 类名；组件 destroy 后彻底释放 WebGL 与事件监听。

> 在线预览（如已开启 GitHub Pages）：`https://xm331.github.io/particle-fx-sliders/`
> 本地预览：直接双击仓库根目录的 **`index.html`** 即可打开。

---

## 两个滑杆一览

| 名称 | 文件路径 | 全局对象 | 默认尺寸 | 默认档位文字 | 默认 initialLevel | 特色 |
| --- | --- | --- | --- | --- | --- | --- |
| **展卷山岚 · 金莲破境**（Claude 原版视觉） | `sliders/gufeng-jinlian.js` | `window.FXSliders.GuFeng` | 自适应宽度（最大 320px，建议容器宽 280~340px） | `['关','低','中','高']` | `0` | 青绿山水 WebGL 卷轴随滑块展开，行楷金标 + 红印章；**拉到第 3 档触发金莲爆炸、流光绫、流星金箔**。无 WebGL 自动退化为渐变条。 |
| **微型宇宙 · 白玉珠与黑洞**（Gemini 原版视觉） | `sliders/mini-universe.js` | `window.FXSliders.Universe` | **固定 292px × 174px** | `['Light','Mid','High','Pro']` | `1` | 白玉珠速度拉伸（Squash & Stretch）、十字星芒、彗尾星尘轨道；点左上角**小火箭**切换 3D 引力透镜**黑洞 Pro Max**（纯视觉形态切换，不改变档位值）。 |

> 兼容说明：`gufeng-jinlian.js` 同时挂载 `window.GuFengEffortSlider`（仅当该全局名未被占用时），方便原有代码直接替换文件。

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
    initialLevel: 0,                // 0, 1, 2, 3
    onChange: function (level) {    // 用户拖动或按方向键时触发，level 为 0/1/2/3
      var effortMap = ['none', 'low', 'medium', 'high'];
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
| `initialLevel` | `number` (0~3) | 否 | 初始档位（展卷山岚默认 `0`，微型宇宙默认 `1`）。 |
| `onChange` | `function(level, name?)` | 否 | 用户交互改档时回调。展卷山岚回调 `(level)`；微型宇宙额外带第二个参数 `(level, name)`（如 `'Pro'`）。 |
| `labels` | `[string, string, string, string]` | 否 | 自定义 4 个档位文字（默认值见上表，不传则 100% 原版文案）。 |

**各自专属可选参数**（不影响默认外观）：

- 展卷山岚：`title`（左上标题，默认 `'神思'`）、`subtitle`（副标题，默认 `'思考强度'`）、`poems`（4 档题诗数组，默认 `['止水无波','微岚初起','流云出岫','气象万千']`）。
- 微型宇宙：`caption`（默认 `'思考强度'`）、`bhLabel`（黑洞模式胶囊文字，默认 `'Pro Max'`）、`bhCaption`（默认 `'宇宙核心'`）、`blackHoleMode`（初始直接进黑洞模式，默认 `false`）、`onModeChange(function(isBlackHole))`（火箭切换黑洞时回调）。

### 返回的 `ctrl` 方法

| 方法 | 作用 |
| --- | --- |
| `ctrl.setLevel(level)` | **程序外部同步档位**：只改视觉和文字，**绝不触发 `onChange`**（防止状态回环死循环）。 |
| `ctrl.getLevel()` | 返回当前档位 `0 / 1 / 2 / 3`（微型宇宙另有别名 `getIndex()`）。 |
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
4. 把我业务里的状态变量（初始档位、外部档位切换）通过 initialLevel 和 ctrl.setLevel(v) 同步；把用户改档通过 onChange(level) 接到我现有的参数更新函数上。档位对应关系：0=关/none，1=低/low，2=中/medium，3=高/high（如果项目有自己的映射表就按项目的来）。不要靠监听 DOM 模拟点击第三方原生按钮——直接在我的代码层读写参数。
5. 组件默认文案、专属方法（如微型宇宙的 setBlackHoleMode）都在文件头注释里写清楚了，按需使用即可。
我的目标嵌入位置/需求是：【在这里写你想嵌到哪里、档位对应什么功能】
```

---

## 文件结构

```text
particle-fx-sliders/
├── README.md                  # 说明文档（本文件）
├── LICENSE                    # MIT 开源协议，可自由商用/修改/分发
├── index.html                 # 本地双击即可运行的双组件预览 + 弹窗测试页
└── sliders/
    ├── gufeng-jinlian.js      # 展卷山岚 · 金莲破境（window.FXSliders.GuFeng）
    └── mini-universe.js       # 微型宇宙 · 白玉珠与黑洞（window.FXSliders.Universe）
```

## 许可与致谢

- 开源协议：[MIT](./LICENSE)，拿去随便用。
- 原版视觉与交互分别由 Claude（展卷山岚 v7）与 Gemini（微型宇宙 V4）创作，本仓库负责剥离特定软件桥接层、统一通用接口与多实例隔离封装。

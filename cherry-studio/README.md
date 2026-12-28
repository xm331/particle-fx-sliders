# Cherry Studio 古风思考摇杆 · 一键注入包

把 Cherry Studio 自带的思考强度弹窗换成**古风金莲 WebGL 摇杆**，并且**跟随所选模型真实支持的思考档位自动改字、真实调档**。

- **安全原理**：通过 Electron 官方调试接口（CDP，`127.0.0.1` 本机回环端口）往**运行中的界面内存**注入 JS。**不修改 Cherry 的 `app.asar` 安装文件、不改聊天数据库、不写注册表**。关掉注入脚本并刷新界面，立刻恢复官方原版。

---

## 30 秒安装（Windows）

前置条件：装好 **Python 3**（安装时勾选 Add to PATH）和 **Cherry Studio 桌面版**。

1. 双击本目录的 **`start-slider.cmd`**（或在命令行运行 `python start.py`）。
2. 首次运行会自动安装一个 Python 小依赖 `websocket-client`。
3. 如果 Cherry 没开调试接口，脚本会**重启一次 Cherry Studio**（聊天数据完全不受影响）并自动注入。
4. 回到 Cherry 窗口，看输入框附近多出来的**古风胶囊按钮**，点开就是古风金莲摇杆。

**还原原版界面**：双击 **`stop-restore.cmd`**。它会停掉后台守护进程，并自动刷新 Cherry 主界面，**2 秒内恢复官方原生控件**，不用关软件、不丢聊天记录。

> 如果不想每次都用脚本开软件：只要先正常双击桌面图标打开 Cherry（滑杆不会出来），等下次想用的时候双击 `start-slider.cmd` 即可。后台守护进程（`daemon.py`）会每 4 秒检查一次界面，发现摇杆没了（比如切换页面、刷新界面）会自动补注入。

---

## 它怎么适配不同模型的思考档位？

滑杆本体是 **4 个物理槽位**，桥接脚本（`gufeng_bridge.js`）会自动读取 Cherry 当前模型原生弹窗里的真实选项：

- **自动剔除 `default`（默认）**，只保留真正的思考档位。
- **自动翻译成中文刻度**：
  - `none` → 关（止水无波）
  - `minimal` → 最小（风起青萍）
  - `low` → 低（微岚初起）
  - `medium` → 中（流云出岫）
  - `high` → 高（气象万千）
  - `xhigh` → 极高（星河入画）
  - `max` → 最大（登峰造极）
  - `auto` → 自动（顺其自然）
- **物理槽位映射规则**：
  - 模型只有 **2 档**（如只有 `low`/`high`，或 `none`/`high`）：点亮**最左、最右**两个刻度 `[0, 3]`，中间刻度自动隐藏，往左滑到底=关/低，往右滑到底=高。
  - 模型有 **3 档**（如 `low/medium/high`）：点亮**左、中、右**三个槽位 `[0, 1, 3]`。
  - 模型有 **4 档**（如 `none/low/high/max` 或 `low/medium/high/xhigh`）：四个槽位全部点亮 `[0, 1, 2, 3]`。
  - 模型原生 **≥5 档**：目前桥接会均匀映射到这 4 个物理槽位上（不会漏掉最高档，但不会变成 5 段物理滑块，特此如实说明）。
- **切换模型自动跟随**：每 1.2 秒检测一次模型按钮变化，换模型后 1～2 秒内自动重新探测并更新刻度与当前档位；拨动滑杆时直接触发 Cherry 原生档位单选按钮，确保**真正修改了模型请求参数**，不是只改个好看的字。

---

## 文件说明

| 文件 | 作用 |
| --- | --- |
| `gufeng_slider_v7_lib.js` | 古风金莲 WebGL 摇杆本体（带 `setLabels(names, poems, seals)` 方法支持动态改字，刻度文字防换行） |
| `gufeng_bridge.js` | Cherry 桥接适配层：插入胶囊按钮与浮层、探测原生档位、槽位映射、联动点击原生 `button[role="radio"]`、监听模型切换 |
| `daemon.py` | 守护进程：连 `http://127.0.0.1:9222` 找到 Cherry 主窗口（`/windows/main/index.html`），检查摇杆是否已挂载，不在则用 `Runtime.evaluate` 注入合并后的 JS；带单实例锁防止重复运行 |
| `start.py` / `start-slider.cmd` | 一键启动：自动定位 `Cherry Studio.exe` → 检查/安装依赖 → 以 `--remote-debugging-port=9222` 启动 Cherry → 后台拉起 `daemon.py` |
| `stop.py` / `stop-restore.cmd` | 停止守护 + 用 CDP `Page.reload` 刷新主窗口，立即还原官方原生控件 |

---

## 常见问题（FAQ）

**Q1：提示找不到 `Cherry Studio.exe` 怎么办？**
你装在了自定义目录。在命令行执行：
```bat
set CHERRY_EXE=D:\你的安装路径\Cherry Studio\Cherry Studio.exe
python start.py
```
或者直接编辑 `start.py` 里 `candidates` 列表，把你的路径加进去。

**Q2：9222 端口被别的程序占了怎么办？**
先 `set CHERRY_DEBUG_PORT=9333` 再运行 `python start.py`（`daemon.py` 也会自动读同一个环境变量）。

**Q3：Cherry 更新了软件版本后摇杆不见了？**
先双击一次 `start-slider.cmd`（或把 Cherry 完全退出再正常打开，守护进程会在它开启调试口时自动注入）。
如果 Cherry 大改版把原生思考档位的 `button[role="radio"]` 结构改掉了，桥接的 `probeNativeEfforts()` 需要跟着更新选择器——欢迎提 Issue。

**Q4：Mac 能用吗？**
`gufeng_bridge.js` 和 `daemon.py` 跨平台通用；`start.py` 里的自动找路径写的是 Windows 路径，Mac 用户手动用命令行以调试口启动即可：
```bash
/Applications/Cherry\ Studio.app/Contents/MacOS/Cherry\ Studio --remote-debugging-port=9222 &
python3 daemon.py
```
（Mac 的 Linux 同理，将可执行文件路径替换为 Cherry 的启动二进制即可。注入部分已在 Windows 实测，Mac/Linux 逻辑相同但未逐一实测，遇到问题欢迎反馈。）

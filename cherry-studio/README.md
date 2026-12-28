# Cherry Studio 古风思考滑杆 · 一键注入包（v15 通用五名版）

把 Cherry Studio 自带的思考强度弹窗换成**古风展卷金莲滑杆（v15）**，**自动跟随模型档位、按位置对号固定名字、直接触发原生档位选项改真实参数**。

- **视觉与特效**：左上大金字实时显示档位名（无「神思」大字、无红色印章），下方「思考强度」，右侧配古诗；拉到第 4 格「高」长卷顺滑展开铺满、拉杆隐去、山水慢流；点顶部折扇进第 5 档「极」——立体金莲瞬间怒放并花瓣炸飞，一青一红两条丝带绕莲一圈飞走，随后极境山水展开、夜空星河快速流动。
- **安全原理**：通过 Electron 官方调试接口（CDP，`127.0.0.1` 本机回环端口）往**运行中的界面内存**注入 JS。**不修改 `app.asar`、不改聊天数据库、不写注册表**。双击 `stop-restore.cmd` 立刻还原官方原版控件。

---

## 30 秒安装（Windows）

前置条件：装好 **Python 3**（安装时勾选 Add to PATH）和 **Cherry Studio 桌面版**。

1. 下载本目录全部文件放在同一个文件夹，双击 **`start-slider.cmd`**（或命令行运行 `python start.py`）。
2. 首次运行会自动安装一个 Python 小依赖 `websocket-client`。
3. 若 Cherry 没开调试接口，脚本会自动重启一次 Cherry（聊天数据与数据库完全不受影响）并自动注入。
4. 看输入框工具栏上的古风小胶囊（`思 神思 [当前档名]`），点开就是古风滑杆面板。

**还原官方原版界面**：双击 **`stop-restore.cmd`**。停止后台守护并刷新 Cherry 主界面，官方原生思考控件立即回来。

> 后台守护（`daemon.py`）每 4 秒巡检一次：发现古风桥不见了（比如页面刷新、重启），会自动把 v15 桥接与滑杆库重新注入。彻底退出后如走正常桌面图标（不带调试口）启动，守护不会再注入；再用 `start-slider.cmd` 打开即恢复。

---

## 档位适配规则（只认位置，不认名字）

自动剔除 `default`（默认）并按 `value` 去重后，模型有几个真实档位 `GEARS`，就按**第 1~N 个位置**套固定名：

| 模型真实档位数量（剔除 default 后） | 显示给我们的档位 | 折扇 |
| --- | --- | --- |
| **2 档** | `低 / 高` | 无 |
| **3 档** | `低 / 中 / 高` | 无 |
| **4 档** | `关 / 低 / 中 / 高` | 无 |
| **5 档** | `关 / 低 / 中 / 高` + 折扇 `极` | 有，点折扇触发原生最高档 |
| **6 档及以上** | 自动抽 5 个代表档显示 `关 / 低 / 中 / 高 / 极` | 有，最高档一定保留 |

- **6 档及以上抽水档规则**：第 1 档（最低）与最后 1 档（最高）必留，中间用 `round(k*(n-1)/4)` 均匀挑 3 个代表档凑齐 5 个位置，被抽掉的中间档不会被调用（若原生恰好停在被抽掉的中间档，面板会就近落到相邻格，不会报错）。
- **古诗固定配名**：关→止水无波，低→微岚初起，中→流云出岫，高→气象万千，极→千里江山。
- **真实调参保证**：点我们的某一格时，桥接会后台短暂打开 Cherry 原生弹窗、定位到该位置对应的 `button[role="radio"]` 并触发真实点击，完成后自动关闭弹窗。拨动滑杆切档同时支持键盘方向键。
- **切换模型跟随**：内置模型标识监听，切换模型后自动重新探测新模型的档位列表与当前档位，1～2 秒内重排；不支持思考档位的模型会自动隐藏古风小胶囊。

---

## 文件说明

| 文件 | 作用 |
| --- | --- |
| `gufeng_slider_v15_lib.js` | v15 古风滑杆本体（WebGL 展卷山水 + 立体金莲炸裂 + 青红双丝带，通用 mount API） |
| `gufeng_bridge.js` | Cherry 专用桥接（胶囊插入、原生档位探测、抽水档位置映射、MutationObserver 安全改档、切模型跟随） |
| `daemon.py` | 守护进程：连 `127.0.0.1:9222` 检查桥是否存活，掉了自动合并 `bridge + lib` 注入；带单实例锁防重复运行 |
| `start.py` / `start-slider.cmd` | 一键启动：找 Cherry → 装依赖 → 以 `--remote-debugging-port=9222` 拉起 Cherry → 后台启动守护 |
| `stop.py` / `stop-restore.cmd` | 停守护 + `Page.reload` 刷新 Cherry 主界面，立刻恢复官方原生控件 |

---

## 常见问题（FAQ）

**Q1：提示找不到 `Cherry Studio.exe`？**
自定义安装路径的话执行：
```bat
set CHERRY_EXE=D:\你的安装路径\Cherry Studio\Cherry Studio.exe
python start.py
```
或把 `Cherry Studio.exe` 拖到 `start.py` 上运行。

**Q2：9222 端口被占用？**
先 `set CHERRY_DEBUG_PORT=9333` 再运行 `python start.py`（`daemon.py` 会读同一环境变量）。

**Q3：Mac 能用吗？**
`gufeng_bridge.js` 与 `daemon.py` 本身跨平台；Mac 用命令行带调试参数启动后运行 `python3 daemon.py` 即可：
```bash
/Applications/Cherry\ Studio.app/Contents/MacOS/Cherry\ Studio --remote-debugging-port=9222 &
python3 -m pip install websocket-client
python3 daemon.py
```

**Q4：切模型后没立刻变？**
每次切模型桥接会自动探测原生档位。若个别第三方模型切换时界面重绘慢，稍等 1～2 秒或手动点开一次古风面板就会立即重新同步。如果你的 Cherry 版本把原生单选结构改了（不再是 `button[role="radio"]`），欢迎提 Issue 或改用根目录 `sliders/gufeng-adapter.js` 自定义选择器接入。

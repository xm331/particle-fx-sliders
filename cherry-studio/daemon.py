# -*- coding: utf-8 -*-
"""古风摇杆注入守护进程（纯内存 CDP 注入，不修改 Cherry 安装包与数据库）"""
import os, sys, time, json, socket, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
PORT = int(os.environ.get("CHERRY_DEBUG_PORT", "9222"))
LOCK_PORT = int(os.environ.get("CHERRY_SLIDER_LOCK_PORT", "9123"))
BRIDGE_JS_FILE = os.path.join(HERE, "gufeng_bridge.js")
LIB_JS_FILE = os.path.join(HERE, "gufeng_slider_v15_lib.js")
LOG = os.path.join(HERE, "daemon.log")
PID_FILE = os.path.join(HERE, "daemon.pid")


def log(m):
    try:
        with open(LOG, "a", encoding="utf-8") as f:
            f.write(time.strftime("%Y-%m-%d %H:%M:%S ") + str(m) + "\n")
    except Exception:
        pass


try:
    import websocket
except ImportError:
    log("缺少依赖 websocket-client，请先运行: python -m pip install websocket-client")
    sys.exit(2)


# 单实例锁（防止重复启动多个守护进程互相打架）
_lock_sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
try:
    _lock_sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 0)
    _lock_sock.bind(("127.0.0.1", LOCK_PORT))
    _lock_sock.listen(1)
except OSError:
    log("已有守护进程在运行，本次启动退出")
    raise SystemExit(0)

try:
    with open(PID_FILE, "w") as f:
        f.write(str(os.getpid()))
except Exception:
    pass


def build_js():
    with open(BRIDGE_JS_FILE, "r", encoding="utf-8") as f:
        bridge = f.read()
    with open(LIB_JS_FILE, "r", encoding="utf-8") as f:
        lib = f.read()
    return bridge.replace("__GUFENG_LIB_CODE__", json.dumps(lib))


def is_main_page(t):
    url = t.get("url", "")
    if t.get("type") != "page":
        return False
    if "/windows/main/index.html" in url:
        return True
    # 兼容路径结构不同的版本：排除划词助手/工具条/子窗口
    if t.get("title") == "Cherry Studio" and url.startswith("file:") and "/windows/" not in url:
        return True
    return False


def check_alive(ws, mid):
    ws.settimeout(8)
    ws.send(json.dumps({
        "id": mid, "method": "Runtime.evaluate",
        "params": {
            "expression": "!!(window.__csGuFengBridge && document.getElementById('cs-effort-trigger') && document.contains(document.getElementById('cs-effort-trigger')) && document.getElementById('cs-effort-pop'))",
            "returnByValue": True,
        },
    }))
    while True:
        msg = json.loads(ws.recv())
        if msg.get("id") == mid:
            return (((msg.get("result") or {}).get("result")) or {}).get("value")


log("古风摇杆守护启动 port=%d pid=%d" % (PORT, os.getpid()))
while True:
    try:
        with urllib.request.urlopen(f"http://127.0.0.1:{PORT}/json/list", timeout=3) as r:
            targets = json.loads(r.read().decode("utf-8"))
        pages = [t for t in targets if is_main_page(t)]
        for t in pages[:1]:
            try:
                ws = websocket.create_connection(t["webSocketDebuggerUrl"], timeout=8, suppress_origin=True)
                try:
                    if not check_alive(ws, 1):
                        ws.send(json.dumps({
                            "id": 2, "method": "Runtime.evaluate",
                            "params": {"expression": build_js(), "returnByValue": True},
                        }))
                        while True:
                            msg = json.loads(ws.recv())
                            if msg.get("id") == 2:
                                ok = not (msg.get("result") or {}).get("exceptionDetails")
                                log("已注入古风摇杆 (ok=%s)" % ok)
                                break
                finally:
                    ws.close()
            except Exception as e:
                log("ws err: " + str(e))
    except Exception:
        # Cherry 未启动或未开启调试端口时静默等待
        pass
    time.sleep(4)

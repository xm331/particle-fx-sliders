# -*- coding: utf-8 -*-
"""停止守护并刷新 Cherry 界面，立即恢复官方原版思考档位控件"""
import os, sys, json, time, subprocess, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
PORT = int(os.environ.get("CHERRY_DEBUG_PORT", "9222"))
try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

# 1. 杀掉本目录的 daemon.py
pid_file = os.path.join(HERE, "daemon.pid")
killed = False
if os.path.isfile(pid_file):
    try:
        pid = int(open(pid_file).read().strip())
        r = subprocess.run(["tasklist", "/FI", f"PID eq {pid}", "/NH"], capture_output=True)
        if b"python" in r.stdout.lower():
            subprocess.run(["taskkill", "/F", "/PID", str(pid), "/T"], capture_output=True)
            killed = True
            print(f"已停止后台注入守护 (PID {pid})")
    except Exception:
        pass
try:
    os.remove(pid_file)
except Exception:
    pass

# 2. 通过 CDP 刷新 Cherry 主窗口，立即移除内存里的古风 DOM
try:
    import websocket
    with urllib.request.urlopen(f"http://127.0.0.1:{PORT}/json/list", timeout=3) as r:
        targets = json.loads(r.read().decode("utf-8"))
    for t in targets:
        if t.get("type") == "page" and "/windows/main/index.html" in t.get("url", ""):
            ws = websocket.create_connection(t["webSocketDebuggerUrl"], timeout=5, suppress_origin=True)
            ws.send(json.dumps({"id": 1, "method": "Page.reload", "params": {"ignoreCache": False}}))
            time.sleep(0.5)
            ws.close()
            print("已刷新 Cherry 主界面，官方原生思考档位已恢复（聊天记录不受影响）。")
            break
    else:
        print("未找到运行中的 Cherry 主窗口。下次正常打开 Cherry 即是原版界面。")
except Exception as e:
    print("守护已停止（若 Cherry 正在运行，手动重启一次 Cherry 即完全恢复原版）：", e)

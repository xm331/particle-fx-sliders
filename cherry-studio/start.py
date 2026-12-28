# -*- coding: utf-8 -*-
"""一键启动 Cherry Studio + 古风思考档位摇杆（Windows）"""
import os, sys, time, json, subprocess, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
PORT = int(os.environ.get("CHERRY_DEBUG_PORT", "9222"))

try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass


def port_up():
    try:
        with urllib.request.urlopen(f"http://127.0.0.1:{PORT}/json/version", timeout=2) as r:
            return r.status == 200
    except Exception:
        return False


def find_cherry():
    candidates = [
        os.environ.get("CHERRY_EXE") or "",
        sys.argv[1] if len(sys.argv) > 1 else "",
        os.path.expandvars(r"%LOCALAPPDATA%\Programs\Cherry Studio\Cherry Studio.exe"),
        os.path.expandvars(r"%ProgramFiles%\Cherry Studio\Cherry Studio.exe"),
        os.path.expandvars(r"%ProgramFiles(x86)%\Cherry Studio\Cherry Studio.exe"),
    ]
    for p in candidates:
        if p and os.path.isfile(p):
            return p
    return None


def ensure_deps():
    try:
        import websocket  # noqa: F401
        return True
    except ImportError:
        print("首次运行需要安装一个 Python 小依赖 websocket-client（用于给软件界面注入脚本）……")
        try:
            subprocess.check_call([sys.executable, "-m", "pip", "install", "websocket-client"])
            import websocket  # noqa: F401
            return True
        except Exception as e:
            print("自动安装失败：", e)
            print("请手动打开命令行运行: python -m pip install websocket-client")
            return False


def main():
    exe = find_cherry()
    if not exe:
        print("没找到 Cherry Studio.exe！请把 Cherry 的安装路径拖到这个脚本上运行，")
        print("或先运行: set CHERRY_EXE=你的Cherry Studio.exe完整路径 再运行本脚本")
        return
    if not ensure_deps():
        return

    if not port_up():
        r = subprocess.run(["tasklist", "/FI", "IMAGENAME eq Cherry Studio.exe", "/NH"], capture_output=True)
        if b"Cherry Studio.exe" in (r.stdout or b""):
            print("Cherry 正在运行但未开启调试接口，将重启一次 Cherry（聊天数据与数据库不受影响）……")
            subprocess.run(["taskkill", "/IM", "Cherry Studio.exe"], capture_output=True)
            time.sleep(4)
            subprocess.run(["taskkill", "/F", "/IM", "Cherry Studio.exe"], capture_output=True)
            time.sleep(2)
        else:
            print("正在启动 Cherry Studio（带调试接口）……")
        flags = 0x00000008 | 0x00000200  # DETACHED_PROCESS | CREATE_NEW_GROUP
        env = os.environ.copy()
        env.pop("ELECTRON_RUN_AS_NODE", None)
        subprocess.Popen([exe, f"--remote-debugging-port={PORT}"], creationflags=flags, close_fds=True, env=env)
        for _ in range(25):
            time.sleep(1)
            if port_up():
                break
    else:
        print("检测到 Cherry 调试接口已开启，直接注入。")

    pythonw = os.path.join(os.path.dirname(sys.executable), "pythonw.exe")
    py = pythonw if os.path.isfile(pythonw) else sys.executable
    env = os.environ.copy()
    env["CHERRY_DEBUG_PORT"] = str(PORT)
    subprocess.Popen([py, os.path.join(HERE, "daemon.py")], cwd=HERE, creationflags=0x00000008, close_fds=True, env=env)

    print("等待注入（最多 12 秒）……")
    import importlib
    time.sleep(6)
    print("完成！回到 Cherry Studio 看输入框附近的古风胶囊按钮，点开就是古风金莲摇杆。")
    print("切换模型后滑杆会自动识别该模型支持的思考档位并改字（约 1~2 秒）。")
    print("想恢复官方原版界面：双击本目录的 stop-restore.cmd 即可。")


if __name__ == "__main__":
    main()

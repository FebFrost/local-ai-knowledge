# Windows 上双击启动本地 Python 应用

双击桌面图标，浏览器打开应用，后台没有命令行窗口。只要快捷方式写明解释器的完整路径，就不必把 Python 加入 PATH，也不用先激活虚拟环境。

## 为什么不用配置 PATH

只写 `python` 时，系统需要查找可执行文件。虚拟环境的激活脚本会把 Scripts 目录放到当前终端 PATH 的前面。桌面快捷方式直接指定 `pythonw.exe` 的绝对路径，省去了查找这一步。

画室依赖的 Python 解释器和项目依赖仍需可用。其他项目也可以直接指定系统解释器，不强制使用虚拟环境。若程序按名称调用 FFmpeg 等外部工具，也要为这些工具设置路径，或传入完整文件名。

本机验证时，仅清空测试进程的 PATH，使用画室快捷方式中的 Python 3.13.12 解释器启动测试脚本。父进程和子进程都成功导入 Pillow 12.3.0。测试覆盖解释器和依赖加载，未在空 PATH 下运行整套 GPU 推理。

## 给已有项目加一个桌面入口

![示例路径包含空格。照着三行分别设置目标、起始位置和图标。](../assets/guides/shortcut.png)

示例路径包含空格。照着三行分别设置目标、起始位置和图标。

假设应用位于 `D:\My App`，入口是 server.py，虚拟环境在 .venv 下。先用同一环境的 python.exe 在 PowerShell 验证启动，确认服务能正常响应后停止测试实例。

~~~powershell
Set-Location 'D:\My App'
& '.\.venv\Scripts\python.exe' '.\server.py' --open
~~~

在桌面新建快捷方式，按下面两行分别填写“目标”和“起始位置”。在“更改图标”里选择项目的 .ico 文件。路径有空格时，目标中的解释器与脚本需要分别加引号。

~~~text
"D:\My App\.venv\Scripts\pythonw.exe" "D:\My App\server.py" --open
~~~

~~~text
D:\My App
~~~

`--open` 是示例应用自己解析的参数。没有实现该选项的项目应去掉它。打开浏览器、检查服务是否就绪和避免重复启动，都需要应用自行处理。

## 让子进程也保持无窗口

`pythonw.exe` 负责启动主程序。主程序再调用控制台程序时，Windows 仍可能创建窗口。下面的 Windows 示例假设 worker.py 与入口脚本同目录，使用同一虚拟环境，并将输出和错误追加到日志。

~~~python
from pathlib import Path
import subprocess
import sys

app = Path(__file__).resolve().parent
python = Path(sys.prefix) / "Scripts" / "python.exe"
with (app / "worker.log").open("ab") as log:
    worker = subprocess.Popen(
        [str(python), str(app / "worker.py")],
        cwd=app,
        stdin=subprocess.DEVNULL,
        stdout=log,
        stderr=subprocess.STDOUT,
        creationflags=subprocess.CREATE_NO_WINDOW,
    )
~~~

无控制台时，主程序的标准输出和错误流可能为 None。主程序也应单独配置文件日志。安装目录不可写时，把日志放到用户可写的数据目录。

## Anima 画室如何复用运行中的服务

![启动流程示意。页面在 8200 端口打开，画室按需启动 8199 端口的推理引擎。](../assets/guides/launch.png)

启动流程示意。页面在 8200 端口打开，画室按需启动 8199 端口的推理引擎。

桌面图标指向 ComfyUI 虚拟环境里的 pythonw.exe，入口脚本位于独立画室目录。解释器、脚本与图标可以分别存放。

画室尝试监听 `127.0.0.1:8200`。若端口已占用，先请求 /state 确认画室状态，再复用已有实例。移植到其他项目时，建议校验应用标识，避免把其他服务误认成自己。

画室通过 8199 端口的 /system_stats 检查 ComfyUI。需要启动时，调用虚拟环境内的 python.exe，并用 CREATE_NO_WINDOW 和 engine.log 处理窗口与日志。浏览器可以先进入画室，等待推理引擎就绪。

关闭浏览器标签页后，后台进程仍可继续运行。这套入口不注册 Windows 服务，也不会自动开机启动。建议为长期运行的工具提供明确的退出入口。

## 双击后没有反应怎么办

先在终端用同一虚拟环境的 python.exe 运行入口，保留原来的参数和起始目录。检查报错、日志、依赖和端口占用。不要仅凭端口号就结束进程。

移动项目或更换电脑后，检查快捷方式的目标、起始位置和图标路径。虚拟环境通常需要在新位置重建，再重新安装依赖。

Python 官方文档 · [虚拟环境与激活](https://docs.python.org/3/library/venv.html#how-venvs-work) · [子进程窗口](https://docs.python.org/3/library/subprocess.html#subprocess.CREATE_NO_WINDOW) · [标准流限制](https://docs.python.org/3/library/sys.html#sys.__stdout__)

# Anima × ComfyUI 本地生成工作流

2026-12-23 · Apple Silicon 实践记录 · Windows / NVIDIA 实测通过

在 ComfyUI 上运行 Anima Turbo，并实现适合日常出图的独立中文界面。本次完成了模型安装与验收、约十万条双语标签索引、可视化与 API 工作流、生成状态和速度对照。

本文的 Anima 模板仅执行文生图。支持图像条件与 LoRA 组合的画室请参阅[图片工作流交互规范](image-workflows.md)，Krea 2 糖水画 LoRA 调参实战请参阅[如何用 Krea 2 出糖水画](krea2-candy-lora.md)。

## 1. 设计思路：将交互层和推理引擎分开

节点编辑器适合表达和研究复杂的数据流，日常生成集中在提示词、种子、画幅和少量采样参数。中文标签补全需要处理输入法、光标、词表查询及键盘交互，直接依赖 ComfyUI 的 widget 和 DOM 会增加版本兼容成本。

通过轻量扩展注册同源页面 `/anima`，使用独立 HTML 表单和本地标签 API。ComfyUI 保留原生节点编辑器，负责校验、排队、模型加载、采样和保存。扩展没有新增任何推理节点，无需单独启动 Web 服务。

```mermaid
flowchart TD
  P["独立生成页 /anima"] <--> T["双语标签 API"]
  P --> W["参数映射与工作流 JSON"]
  G["原生节点编辑器"] --> W
  W --> E["ComfyUI 执行引擎"]
  E --> O["图像与元数据"]
  O --> P
```

每个工作流保留两种 JSON，API 格式用于执行，可视化格式用于原生编辑和 PNG 内嵌。页面读取模板，复制并注入本次参数，通过 `POST /prompt` 入队，以 `prompt_id` 过滤 WebSocket 进度，并由 `/history/{prompt_id}` 确认完成，最后通过 `/view` 显示图像。同一套模式可推广到 LoRA、图生图和其他工作流。

## 2. 工作流与模型

以官方 [Anima](https://huggingface.co/circlestone-labs/Anima) v1.2 分离权重为例，总计约 5.63 GB。按 ComfyUI 的模型分类存放，下载后核对大小及 SHA-256。

| 目录（相对于 ComfyUI base directory） | 文件 |
| --- | --- |
| `models/diffusion_models/` | `anima-turbo-v1.2.safetensors` |
| `models/text_encoders/` | `qwen_3_06b_base.safetensors` |
| `models/vae/` | `qwen_image_vae.safetensors` |

[模型清单（下载地址、大小与校验值）](../examples/anima/model-manifest.json)

基础图由 9 个内置节点组成，UNETLoader、CLIPLoader、VAELoader、正负 CLIPTextEncode、EmptyLatentImage、KSampler、VAEDecode、SaveImage。

- [基础可视化工作流](../examples/anima/Anima-Turbo.json) · [基础 API 工作流](../examples/anima/Anima-Turbo-API.json)
- [实测 Mac 优化工作流](../examples/anima/Anima-M1-FP16.json)（FP16 + PyTorch Attention）

示例使用灯塔风景提示词、1024×1024、Euler / Simple、8 步、batch 1。基础 CFG 为 1.5，快速模式切到 1（忽略负向条件）；官方 Turbo 推荐 CFG 1、8～12 步。原生图默认随机种子。API 调用时由页面写入实际种子，并同步可视化 JSON。

## 3. Danbooru 双语检索

使用 [danbooru-tags-data-zh](https://github.com/amenorira/danbooru-tags-data-zh) 的通用、角色、作品、画师、元标签 CSV。本次实际索引 100,708 条记录，部分无中文译文。后台按英文、中文与别名文本检索，优先精确匹配、前缀匹配，再按子串与使用量排序；返回至多 16 条候选。

正负提示词复用候选组件，支持中英文查询、输入法 composition、逗号分词、100ms 防抖、键盘和鼠标确认。中文用于理解与查询，确认后写入实际英文标签；`@` 搜索画师。原生编辑器也可尝试使用该组件，独立页面自身不依赖内部 widget。

## 4. 安装、恢复与换机 SOP

1. 安装与目标系统匹配的 ComfyUI、Python 和 PyTorch。原环境为 M1 Pro、32GB、ComfyUI 0.49.0、Python 3.12.16、PyTorch 2.16.0（MPS）；新设备先通过 `/system_stats` 核对 GPU 后端。
2. 下载上表三个模型。代理以实际 HTTP/mixed 端口为准（案例从 7890 改为 7897）。保留 `.part` 续传，设置超时和低速重试，显示每个模型的字节进度；网络不稳时用浏览器下载再自动识别、校验并导入。
3. SHA-256 全部通过后，导入基础可视化图，先生成 512×512，再生成 1024×1024。确认 PNG 可读、尺寸正确、生成参数可追溯。仅看下载百分比或采样进度不足以判断完成。
4. 将双语扩展与模板迁到同一 base directory（原项目 `custom_nodes/anima_local/`、`assets/`），访问本机 `127.0.0.1:8188/anima`，检查标签、正负条件、随机 / 固定种子、画幅和预览。原项目图片保存于 `output/Anima/`。
5. Windows 优先复用现有 Portable，缺失或不兼容时再隔离安装；Mac 的 .command、MPS 测试、wheel 缓存和虚拟环境不可直接复用。在新设备重新测精度、注意力和速度预设，保留已校验的模型与可移植 JSON。

迁移时保留扩展源码、工作流、模型清单、词库来源和验收流程。模型、词库从官方来源获取，核对上游版本与许可；个人图片、私人提示词、缓存和日志独立管理。本文是经验笔记与示例，独立页面源码和跨平台安装器尚未发布。

## 5. M1 Pro 性能实测

同一提示词和种子，8 步、batch 1、Euler / Simple。热态单次测试，基础图保存 PNG、其他测试为预览，计时存在少量口径差异。

| 分辨率 | 计算精度 / Attention | CFG | 耗时 |
| --- | --- | ---: | ---: |
| 1024² | BF16 / 默认 | 1.5 | 142.0 s |
| 1024² | FP16 / 默认 | 1.5 | 101.3 s |
| 1024² | FP16 / PyTorch | 1.5 | 89.6 s |
| 1024² | BF16 / 默认 | 1 | 68.6 s |
| 1024² | FP16 / 默认 | 1 | 57.8 s |
| 1024² | FP16 / PyTorch | 1 | **49.3 s** |
| 768² | FP16 / PyTorch | 1 | **26.1 s** |

CFG 1 跳过负向条件推理。通过 ModelComputeDtype 改运行时精度至 FP16，再切 PyTorch Attention 获得额外收益；模型文件仍为 BF16。1024² 最快实测 2.88 倍提速，尚无多样本画质评估或新设备基准。优化图单独保存，不改变原页面默认行为。

## 6. 后续改进

提取工作流字段映射与输出节点描述，形成独立 schema；加入设备能力探测、快/质预设、多模型与 LoRA、收藏标签、历史图库和任务管理。以固定条件建立跨设备基准，明确 CFG 1 的负面条件限制。当前服务只监听本机；如需开放网络访问，应补充认证和访问控制。

参考：[ComfyUI v0.49.0](https://github.com/Comfy-Org/ComfyUI/releases/tag/v0.49.0) · [Anima 模型卡](https://huggingface.co/circlestone-labs/Anima) · [中文标签数据](https://github.com/amenorira/danbooru-tags-data-zh)

## Windows 本地试跑 · 2026-12-24

[检查步骤](https://febfrost.github.io/local-ai-knowledge/#anima-win) · [原生图](../examples/anima/windows/graph.json) · [API 图](../examples/anima/windows/api.json) · [参数映射](../examples/anima/windows/bindings.json)

Windows · RTX 4070 Ti SUPER 16 GB · ComfyUI 0.39.2 · PyTorch 2.12.1+cu130。Anima Turbo v1.2 使用固定种子 57923339229455、8 步、Euler / Simple、CFG 1。512×512 用时 1.65 秒，随后 1024×1024 用时 2.31 秒。两张 PNG 均已解码，尺寸、种子、提示词和内嵌工作流参数一致。时间取自 ComfyUI 执行日志，每个尺寸仅跑一次，模型加载与缓存状态不同。

这台电脑同时装有 Portable 0.9.2 和 Desktop 0.39.2。后者已有 Anima 支持和共享模型路径，因此复用 Desktop 的 .venv 与 main.py，用单独的工作目录存放工作流和输出。原有 v1.1 可用，但与 v1.2 大小相同、哈希不同。核对 SHA-256 后，只需补齐 v1.2 主模型，Qwen3 与 VAE 可共享。

[工作流仓库](https://github.com/FebFrost/generation-workflows) · [运行脚本](https://github.com/FebFrost/generation-workflows/blob/main/adapters/comfyui.py)

在包含 main.py 的目录启动服务，按实际路径替换工作目录。共享权重需提前配置到 extra_model_paths.yaml。打开 http://127.0.0.1:8199，导入节点图即可运行。也可在另一终端进入工作流仓库，用 Python 运行第二条命令。

~~~powershell
# ComfyUI 根目录
.\.venv\Scripts\python.exe main.py --listen 127.0.0.1 --port 8199 --base-directory E:\AnimaLocal --disable-auto-launch --disable-all-custom-nodes --offline

# 工作流仓库根目录
python adapters/comfyui.py --port 8199 --width 1024 --height 1024 --seed 57923339229455
~~~

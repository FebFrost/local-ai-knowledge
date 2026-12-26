# 如何用 Krea 2 出糖水画：从发灰直出到 2.3K 原生空心菱形眼实录

> 交互式滑动对比、提示词高亮对照与可复制配方请直接打开 [krea2-candy.html](../krea2-candy.html)。

![最终成品：Krea 2 原生 2304×1296 单步直出的霜叶室内圣诞糖水海报，带空心白色菱形眼与 Merry Christmas 烫金排版](../assets/guides/krea2-candy/hero-f12-2304.jpg)

## 1. 测试配置、模型与性能基线

- **硬件与环境**：Windows x64 · RTX 4070 Ti SUPER 16 GB · ComfyUI · `krea2_turbo_int8_convrot.safetensors` · `qwen3vl_4b_bf16.safetensors` · `qwen_image_vae.safetensors`
- **默认糖水/海报 4-LoRA 串**：
  1. `krea2-masterpieces-v51.safetensors` — Model `0.70~0.75` / CLIP `1.00`
  2. `houtei9_style_8000.safetensors` — Model `0.70` / CLIP `0.00`
  3. `Krea2Rella_c1-st8000.safetensors` — Model `0.30~0.35` / CLIP `0.00`
  4. `Capitan01R_Krea2_TextFusion_Refusal_Reduction_v2_updated.safetensors` — Model `1.00` / CLIP `1.00`

| 阶段 / 方案 | 分辨率 | 采样器与步数 | LoRA 数量 | 实测单张耗时 | 说明 |
| :--- | :---: | :---: | :---: | :---: | :--- |
| 基线直出（素净词） | `1536×864` | `euler` · 8 步 | 0 | `15.4 ~ 25.9 s` | 首张含模型加载，画面偏灰素 |
| 糖水 4-LoRA 1080p | `1920×1088` | `er_sde` · 12 步 | 4 ~ 5 | `38.0 ~ 50.0 s` | 主力方案，清晰度与光影跃迁 |
| 2× 像素锁位局部重绘 | `1024×1024` 裁切 | `er_sde` · 12 步 | 3（关 TextFusion） | `31.9 ~ 34.1 s` | 零像素偏移修杯身乱码与双眼 |
| 2K 二次精绘（分块解码） | `2560×1440` | `euler` · 8 步 (denoise `0.28`) | 4 | `77.7 ~ 78.7 s` | 启用 `VAEDecodeTiled`，锐度翻倍 |
| 2.3K 单步原生直出 | `2304×1296` | `er_sde` · 12 步 | 4 | `89.5 s` | 单步直出空心白菱形眼 `◇` |

## 2. 参考依据（B 站实测作业来源）

- `BV1RZyYzmEGN`（Astra的星星 · Krea2 提示词分享）：置顶 5-LoRA 串与「画风 LoRA `CLIP=0`、底模与文字融合 `CLIP=1`」的权重分工；三层液态丝绸发丝与现代主义海报遮挡构图。
- `BV1RgUdzXETe` / `BV1pWSgz3Egs`（贝果Official · Krea 2 Lumen「流明」）：三段式光路法则——写清「① 光从哪来 → ② 穿过什么透光介质 → ③ 落在哪并产生什么反光」。
- `BV1k4sY6cEdv` / `BV1unC1zBEtd`（辞雪沐春 · 《白垩光》）：`er_sde 12 步` + `2304×1304` 原生大分辨率与二阶段轻重绘升频。
- `BV1ujUkzGEaG`（汐光与星汐 · 12 步直出 1080p）：素净词 vs 透光折射介质词对比，以及 **Turbo `CFG 1.0` 正面提示词严禁写 `no xxx` 否定词**的关键避坑。
- `BV1jTs56wEEt`（灵冻不冻 · ComfyUI-K2-Editorial）：母题整块骨架 + 局部槽位替换的提示词组织思路。

## 3. 五步实验复盘

1. **素净直出 → 糖水爆发**：挂上 4-LoRA 串、切 `er_sde 12 步 1920×1088`、删除 `no text / no watermark` 否定词，并用「彩绘玻璃 / 欧根纱 / 水晶棱镜 / 丁达尔光柱」替代灰暗素净词。
2. **解决换角色变“蓝色双马尾”**：删除 `aqua/cyan hair tips` 先验触发词，把 `Krea2Rella` 从 `0.48` 下调到 `0.30~0.35`，并将 LoRA 串做成画室里的可勾选面板（详见 [LoRA 加载器规范](image-workflows.md#lora-加载器初版-v1--图片工作流专有组件)）。
3. **五项人物精修与圣诞道具满载**：将尖竖狼耳改为低位微向外展开的柔和圆尖狐耳；将单侧耳机改为颈间对称双耳罩且不写 `arched headband` 防头顶出第二根头梁；大幅弱化右肩源石突出光滑肌肤；在毛衣胸口绣 `KEE` 标；铺满包装平安果、笑脸姜饼人、拐杖糖、雪花水晶球与胡桃夹子。同时发现英文提示词夹带 `(平安果)` 汉字会被 `TextFusion` 印成杯身乱码。
4. **局部无损修补（只改杯子和眼睛）**：用 Krea 2 原生 `SetLatentNoiseMask` 在 `1024×1024` 2× 局部放大裁切上临时关闭 `TextFusion` 重绘杯身和双眼，羽化贴回原图，实现 0 像素偏移无损修复。
5. **原生 2.3K 直出空心白色菱形眼 `◇`**：将瞳孔描述修正为 `distinctive crisp glowing hollow white diamond outline rings (bright white hollow rhombus shape ◇ with red inside) centered inside smooth translucent cherry-crimson irises`，开启 `VAEDecodeTiled`，在 `2304×1296` 单步直出成功还原霜叶官方空心白色菱形眼。

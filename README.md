# COUI 凝光 · EchoMusic 主题插件源

一个为 [EchoMusic](https://github.com/hoowhoami/EchoMusicPlugins) 打造的外观主题插件源，把 ColorOS / COUI 风格的「凝光视效」带进桌面音乐播放器：通透的玻璃质感、缓慢流动的彩色光斑、播放栏的轮廓光与扫光。

在 EchoMusic「插件管理 → 添加插件源」中填入本仓库地址，即可在线安装与更新。

```text
https://github.com/ZHAOSHANHE33/echo-ningguang-plugins
```

---

## 插件列表

| 插件 | 类型 | 说明 |
| --- | --- | --- |
| **COUI 凝光** (`coui-ningguang`) | 主题 | 凝光视效外观主题，深浅双配色，背景流动光斑，播放栏轮廓光与扫光，可跟随封面取色 |

---

## COUI 凝光 做了什么

### 1. 深浅两套完整配色
- **深色**：深墨蓝底 + 蓝紫凝光，光斑以 `screen` 混合叠加，浓郁通透，最接近 COUI 原生观感；
- **浅色**：清透白底 + 柔和凝光，光斑改用 `multiply` 正片叠底染色，白底上也能「看得见」；
- 默认跟随系统深浅色，也可在主题下拉里手动指定。

### 2. 背景流动光斑
- 多枚 `radial-gradient` 光斑在界面背景缓慢漂移、呼吸缩放；
- 光斑数量、大小、飘动速度均可调（数量 1–5 个、大小 60–150%、飘速 30–300%）；
- 光斑用 Web Animations API 驱动，配合系统「减少动态」自动降速。

### 3. 播放栏凝光光效
- 在宿主播放栏底图上叠加**外投影 + 彩色光晕 + 发光描边 + 内晕 + 流动扫光**，把播放栏「托」起来，强化悬浮凝光感；
- 扫光可独立开关并调速；
- 几何形状（贴边/圆角/留白）由宿主统一管理，本主题只负责在其上叠加光效——这是 EchoMusic 主题协议的边界，也是对宿主设计的尊重。

### 4. 封面自动取色
- 订阅播放快照，把当前歌曲封面缩到 16×16 采样提取**主色**；
- 背景光斑与播放栏光晕的颜色平滑跟随封面主色，切歌时用 HSL 插值 **600ms 过渡**，不生硬跳变；
- 跨域读取失败自动回退到主题强调色，不报错、不闪烁；
- 可随时在设置里关回「跟随主题色」。

### 5. 凝光强度精细调节
- 深色、浅色**独立记忆**各自的凝光强度；
- 专属设置面板内实时调整，改动即时生效，无需重装。

### 6. 低动态模式
- 一键停用漂移与扫光动画，省电省性能，适合低配设备或静态使用场景。

---

## 安装

1. 打开 EchoMusic → 插件管理 → 添加插件源，填入：
   ```text
   https://github.com/ZHAOSHANHE33/echo-ningguang-plugins
   ```
2. 在列表中安装 **COUI 凝光**；
3. 到「个性主题 → 主题」中**选中**「COUI 凝光」即可生效（启用插件不会自动切换主题，需手动点选）；
4. 想微调就展开「插件专属设置」，调凝光强度、光斑、扫光、封面取色等。

> **环境要求**：EchoMusic ≥ 2.3.2-beta.7（主题、装饰层、Now Playing 快照能力）。

---

## 设计来源与致谢

本主题的设计语言，来自对以下优秀开源项目的学习与借鉴：

- **[COUI-Kit](https://github.com/ItosEO/COUI-Kit)** — ColorOS 风格 Android Compose UI 组件库。凝光视效的**模糊材质、轮廓光、跟手光、融球光斑、回弹**等核心概念均参考自该项目。由于它是原生 Compose 库，无法直接用于 Web 插件，本项目用 CSS 的 `backdrop-filter`、多层 `box-shadow`、`radial-gradient` 与 Web Animations API **复刻**了这些视效。
- **[EchoMusicPlugins](https://github.com/hoowhoami/EchoMusicPlugins)** — EchoMusic 官方插件源与开发文档。本项目的插件结构、Manifest 规范、主题注册 API、装饰层机制均严格遵循其文档实现。感谢作者 **hoowhoami** 及所有贡献者，提供了如此完善且有表达力的插件体系。
- 感谢 **EchoMusic** 的作者与社区，让桌面音乐播放器也能拥有高度可定制的外观。

没有这些开源项目，就不会有「COUI 凝光」。在此向所有原作者与贡献者致以诚挚的感谢 🙏

---

## 项目结构

```text
.
├── echo-plugins.json          # 插件源索引
├── README.md
└── coui-ningguang/            # COUI 凝光 插件
    ├── manifest.json          # 插件清单
    ├── index.js               # 主体：主题注册、装饰层、设置面板
    └── README.md              # 插件详细说明
```

---

## 许可

本仓库内的插件代码以 MIT License 发布。主题设计概念参考自 COUI-Kit，插件框架遵循 EchoMusicPlugins 的规范；相关权利归各自原作者所有。

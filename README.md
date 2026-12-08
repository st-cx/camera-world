# 相机世界 Camera World

相机世界是一个独立的摄影学习游戏。从卡包里收集相机、镜头、鸟类、飞机、摄影作品和摄影师档案，也可以直接在图鉴里浏览底片。

[在浏览器里玩](https://st-cx.github.io/camera-world/) · [下载离线单文件](https://github.com/st-cx/camera-world/releases/latest) · [素材与数据许可](THIRD_PARTY.md)

- 18,281 张卡片和 85 个卡池。打开卡片即可读中文介绍、查看原名和来源。
- 拆包台支持撕开封条、逐张显影与整包翻阅。市场提供定时补给、主题封包和指定卡片兑换。
- 摄影题材包括棚拍、街头、夜景、风光、国内漫展与国风汉服。摄影师档案附公开作品链接。
- 图鉴支持按中文名、学名、型号或作品搜索，也支持筛选与跳页。

## 本地运行

在仓库目录用 Python 启动静态服务，再打开浏览器访问本地地址。

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory docs
```

[打开本地相机世界](http://localhost:8000/)

网页使用原生 HTML、CSS 和 JavaScript。开发时可直接编辑 `docs/src/`，在浏览器刷新即可预览。

## 离线版与存档

从发布页下载 ZIP，解压并打开 `相机世界.html` 即可离线游玩。也可以从源码打包同一版单文件。

```sh
python tools/pack_offline.py
```

输出位于 `build/相机世界.html`。游戏进度由当前浏览器本地保存。要在离线版、网页版或另一台电脑之间迁移，可在游戏右上角打开「存档」，导出 JSON，再在目标版本导入。

## 目录

| 路径 | 内容 |
| --- | --- |
| `docs/index.html` | 游戏页面 |
| `docs/src/` | 卡池、存档、拆包动画与页面逻辑 |
| `docs/data/gallery.js` | 卡片资料及卡面引用 |
| `docs/data/artwork-credits.csv` | 逐张卡面的作者、出处、许可 |
| `docs/assets/cards/` | 用于网页按需加载的 WebP 卡面 |
| `tools/pack_offline.py` | 离线单文件打包工具 |

修改卡图时，保持底片编号稳定，并同步更新 `gallery.js` 中的图源资料与署名表。GitHub Pages 从 `main` 分支的 `/docs` 发布。

## 许可

游戏代码采用 [MIT 许可](LICENSE)。卡面照片与第三方资料以 [各自的许可](THIRD_PARTY.md) 为准，其中包含限非商业使用的照片与分布资料。这个公开版本用于非商业摄影学习和交流。

玩法参考 [100bcards](https://github.com/eric-thy/100bcards) 与 [Ani Cards](https://ani.linxy.dev/)，由相机世界作为独立摄影学习项目实现。

# 相机世界 · Camera World

**简体中文** | [English](./README.en.md)

**[打开网页版](https://st-cx.github.io/camera-world/)** · [下载离线版 ZIP](https://github.com/st-cx/camera-world/releases/download/v1.0.0/camera-world-offline-v1.0.0.zip) · [存档迁移](#离线游玩与存档) · [素材许可](THIRD_PARTY.md)

想抓住翠鸟入水的一瞬间，快门该有多快？在「拍摄」里选光圈、快门和 ISO，按下快门看反馈。也可以直接翻开摄影图鉴，在 **18,281 张卡片、85 个卡池**里找器材、鸟类、飞机、摄影作品和摄影师。

| 翠鸟入水 | 云海与山脊 | 客机离地 |
| :---: | :---: | :---: |
| ![翠鸟](docs/assets/cards/B06.webp) | ![日出时的山峰与云海](docs/assets/cards/P05.webp) | ![离地后的波音 787](docs/assets/cards/A06.webp) |
| [Tony Wood](https://commons.wikimedia.org/wiki/File:Alcedo_atthis_-England-8_%28cropped%29.jpg) · [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) | [Basile Morin](https://commons.wikimedia.org/wiki/File:Karst_peaks_with_sea_of_clouds_at_sunrise,_South_view_from_the_top_of_Mount_Nam_Xay,_Vang_Vieng,_Laos.jpg) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [4300streetcar](https://commons.wikimedia.org/wiki/File:Japan_Airlines_Boeing_787-9_JA867J_after_departing_Runway_33L_Boston_Feb_2025_3.jpg) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |

*三张拍摄委托的封面均由原图缩放并转为 WebP。作者名链接到原图，更多照片见[逐卡署名表](docs/data/artwork-credits.csv)。*

## 从哪儿开始

- **想练拍摄**　打开「拍摄 → 翠鸟入水」，先试一组曝光参数，再按提示调整快门和感光度。首次通过委托会获得对应题材的封包。
- **想收集卡片**　新存档有 10 个基础封包。到「拆包台」撕开封条，看底片逐张显影或整包翻阅。升到 3 级后可在「市场」领取定时补给、挑主题包或兑换指定卡片。
- **想查照片**　在「图鉴」按中文名、学名、型号或作品名搜索，筛选卡池或跳页。打开卡片可看中文介绍、原名和出处。题材涵盖棚拍、街头、夜景、风光、国内漫展和国风汉服，摄影师档案还附有公开作品链接。

## 离线游玩与存档

从[发布页](https://github.com/st-cx/camera-world/releases/latest)下载离线 ZIP，解压后双击 `相机世界.html`。游戏和卡面都在单个文件里。

**进度保存在当前浏览器。** 换电脑、切换网页和离线版，或准备清理浏览器数据时，先点右上角「存档 → 导出 JSON」。在目标版本打开「存档 → 选择存档文件」，导入刚才的 JSON。

## 本地运行

在仓库目录用 Python 启动静态服务，再打开浏览器访问本地地址。

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory docs
```

[打开本地相机世界](http://localhost:8000/)

网页使用原生 HTML、CSS 和 JavaScript。开发时可直接编辑 `docs/src/`，在浏览器刷新即可预览。

在仓库根目录执行 `python tools/pack_offline.py` 可生成 `build/相机世界.html`。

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

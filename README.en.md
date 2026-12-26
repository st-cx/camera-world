# Camera World · 相机世界

[简体中文](./README.md) | **English**

**[Play in your browser](https://st-cx.github.io/camera-world/)** · [Download the offline ZIP](https://github.com/st-cx/camera-world/releases/download/v1.0.0/camera-world-offline-v1.0.0.zip) · [Transfer a save](#offline-play-and-saves) · [Photo credits and licenses](THIRD_PARTY.md)

How fast should the shutter be to freeze a diving kingfisher? Try an aperture, shutter speed and ISO in a photography challenge and see what to change. Or browse **18,281 cards across 85 pools** covering cameras, lenses, birds, aircraft, photographs and photographers. The game and card descriptions are in Simplified Chinese.

| Diving kingfisher | Peaks above the clouds | Airliner taking off |
| :---: | :---: | :---: |
| ![Common kingfisher](docs/assets/cards/B06.webp) | ![Peaks rising above clouds at sunrise](docs/assets/cards/P05.webp) | ![Boeing 787 after takeoff](docs/assets/cards/A06.webp) |
| [Tony Wood](https://commons.wikimedia.org/wiki/File:Alcedo_atthis_-England-8_%28cropped%29.jpg) · [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) | [Basile Morin](https://commons.wikimedia.org/wiki/File:Karst_peaks_with_sea_of_clouds_at_sunrise,_South_view_from_the_top_of_Mount_Nam_Xay,_Vang_Vieng,_Laos.jpg) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [4300streetcar](https://commons.wikimedia.org/wiki/File:Japan_Airlines_Boeing_787-9_JA867J_after_departing_Runway_33L_Boston_Feb_2025_3.jpg) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |

*These three challenge covers were resized and converted to WebP. Each photographer’s name links to the original. See the [full card credits](docs/data/artwork-credits.csv) for the rest of the collection.*

## Three ways to start

- **Practise exposure.** Open 拍摄 (Challenges) and choose 翠鸟入水 (Diving kingfisher). Take a shot, then use the feedback to adjust shutter speed and ISO. The first time you pass a challenge, you earn a pack on that theme.
- **Collect cards.** A new save starts with ten basic packs. In 拆包台 (Open packs), tear the seal to reveal the cards one at a time or browse the whole pack. At level 3, 市场 (Market) opens with timed refills, themed packs and individual cards to redeem.
- **Explore the collection.** Go to 图鉴 (Gallery) and search by Chinese name, scientific name, model or work title. Filter by pool or jump to a page. Each card includes a Chinese description, original name and source. Browse studio, street, night, landscape, convention and Hanfu photography or follow links to photographers’ published work.

## Offline play and saves

Get the offline ZIP from [Releases](https://github.com/st-cx/camera-world/releases/latest), extract it and open `相机世界.html`. The single file includes the game and the card images.

**Progress lives in the current browser.** Before switching computers, moving between the web and offline editions or clearing site data, open 存档 (Save) in the top right and select 导出 JSON (Export JSON). In the other copy, use 存档 → 选择存档文件 (Choose save file) to import that JSON.

## Run from source

From the repository root, start a local Python web server.

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory docs
```

[Open the local game](http://localhost:8000/). The site uses plain HTML, CSS and JavaScript. Edit `docs/src/` and refresh the browser to preview changes.

Run `python tools/pack_offline.py` from the repository root to build `build/相机世界.html`.

## Repository layout

| Path | Contents |
| --- | --- |
| `docs/index.html` | Game page |
| `docs/src/` | Card pools, saves, pack animations and UI |
| `docs/data/gallery.js` | Card data and artwork references |
| `docs/data/artwork-credits.csv` | Author, source and license for each image |
| `docs/assets/cards/` | WebP card images loaded on demand |
| `tools/pack_offline.py` | Single-file offline packager |

Keep card IDs stable when replacing artwork. Update both the source information in `gallery.js` and the credits CSV. GitHub Pages serves `/docs` from `main`.

## License and credits

The [MIT license](LICENSE) covers the game code. Photographs and third-party data carry [their own terms](THIRD_PARTY.md), including noncommercial restrictions on some images and species distribution data. This public edition is for noncommercial photography education and discussion.

Camera World is an independent photography project inspired by [100bcards](https://github.com/eric-thy/100bcards) and [Ani Cards](https://ani.linxy.dev/).

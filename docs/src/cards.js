"use strict";

const RARITIES = [
  { code: "N", label: "普通", weight: 5800 },
  { code: "R", label: "进阶", weight: 2800 },
  { code: "SR", label: "稀有", weight: 1000 },
  { code: "SSR", label: "珍藏", weight: 350 },
  { code: "UR", label: "典藏", weight: 50 }
];

const CATEGORIES = [
  {
    id: "camera", prefix: "C", title: "相机包", name: "相机", icon: "camera",
    description: "从随身数码到大画幅胶片", cover: 3,
    statLabels: ["便携", "画质", "操控", "速度", "经典"],
    cards: [
      ["口袋数码相机", "Pocket Digital", 0, "镜头启动时从机身伸出，收回后可以直接塞进口袋。构图、测光和对焦都由这台小机器协助完成。", [96, 48, 52, 59, 61]],
      ["自动胶片机", "35mm Point & Shoot", 0, "装入胶卷，取景，按下快门。自动过片与小巧的塑料机身，让它成了适合随手记录的一类相机。", [89, 55, 53, 47, 73]],
      ["方形即时相机", "Square Instant", 0, "快门落下后，相纸从机身吐出。等影像缓慢浮现，刚才那个片段便可以递到朋友手里。", [67, 47, 59, 35, 76]],
      ["35mm 旁轴相机", "35mm Rangefinder", 1, "通过取景窗观察两幅影像，将它们重合来确认焦点。小巧机身与独立取景窗是旁轴结构最显眼的特征。", [82, 73, 78, 53, 91]],
      ["数码单反", "Digital SLR", 1, "拍摄前可以通过反光镜和光学取景器观察镜头里的画面。按下快门时，反光镜抬起，发出熟悉的机械声。", [48, 76, 85, 79, 78]],
      ["双镜头反光相机", "Twin-Lens Reflex", 2, "上方镜头负责取景，下方镜头负责曝光。低头看磨砂玻璃取景屏，是它最有辨识度的拍摄姿势。", [40, 82, 70, 36, 95]],
      ["全画幅微单", "Full-Frame Mirrorless", 2, "取消反光镜后，取景交给电子显示。曝光与色彩的预览让拍摄者在按下快门前就能调整画面。", [67, 92, 89, 94, 75]],
      ["模块化中画幅", "Modular Medium Format", 3, "镜头、机身、取景器和后背组成可拆卸的系统。摄影师可以根据拍摄任务更换其中一部分。", [35, 96, 83, 43, 96]],
      ["木制大画幅座机", "Wooden Field Camera", 4, "折叠的皮腔展开后，镜头板与后框可以相对移动。调焦和装入片盒都需要从容操作，画面则由大尺寸页片记录。", [20, 99, 92, 16, 99]],
      ["尼康 Z 50", "Nikon Z 50", 0, "小巧的 Z 卡口微单。搭配可伸缩的标准变焦镜头，适合轻装走拍。", [90, 68, 68, 67, 63], "尼康 · APS-C · 微单"],
      ["尼康 Z50II", "Nikon Z50II", 1, "在便携的 DX 机身里加入更新的自动对焦系统。拍飞鸟时可以从熟悉的手持构图开始。", [89, 72, 72, 83, 72], "尼康 · APS-C · 微单"],
      ["尼康 Z fc", "Nikon Z fc", 1, "复古机身把快门速度、感光度和曝光补偿交给独立拨盘，操作方式呼应胶片相机。", [89, 71, 79, 66, 80], "尼康 · APS-C · 微单"],
      ["尼康 D500", "Nikon D500", 2, "强调对焦和连拍的 DX 单反。光学取景器和宽大的手柄有助于追随快速移动的对象。", [55, 74, 87, 90, 88], "尼康 · APS-C · 单反"],
      ["尼康 Z 6II", "Nikon Z 6II", 0, "全画幅 Z 卡口机身，兼顾照片和视频。取景器和握柄适合长时间手持创作。", [67, 82, 78, 79, 67], "尼康 · 全画幅 · 微单"],
      ["尼康 Z f", "Nikon Z f", 2, "全画幅机身保留独立拨盘和经典的五棱镜式轮廓。低头看见拨盘，就能快速确认设置。", [60, 86, 85, 81, 94], "尼康 · 全画幅 · 微单"],
      ["尼康 Z 8", "Nikon Z 8", 3, "面向高分辨率和高速拍摄的全画幅机身。在鸟类和航空这类题材上有较多裁切空间。", [49, 95, 92, 97, 94], "尼康 · 全画幅 · 微单"],
      ["尼康 Z 9", "Nikon Z 9", 4, "带一体式竖拍手柄的旗舰微单。横竖翻转拍摄时都能握住一组独立的控制键。", [36, 96, 96, 99, 97], "尼康 · 全画幅 · 微单"],
      ["佳能 EOS R50", "Canon EOS R50", 0, "轻巧的 APS-C 微单，适合从日常随拍和短视频开始。翻转屏便于取景。", [94, 66, 64, 66, 60], "佳能 · APS-C · 微单"],
      ["佳能 EOS R10", "Canon EOS R10", 1, "在紧凑机身上留出拨盘和对焦控制，便于从自动模式过渡到手动设定曝光。", [88, 70, 75, 80, 65], "佳能 · APS-C · 微单"],
      ["佳能 EOS R7", "Canon EOS R7", 2, "强调速度的 APS-C 微单。机身防抖、连拍与相对紧凑的尺寸，适合带去户外。", [72, 79, 86, 91, 83], "佳能 · APS-C · 微单"],
      ["佳能 EOS 90D", "Canon EOS 90D", 2, "保留光学取景器和传统 EF 卡口系统操作的 APS-C 单反，机身顶部有独立状态屏。", [56, 82, 87, 80, 84], "佳能 · APS-C · 单反"],
      ["佳能 EOS RP", "Canon EOS RP", 0, "机身比许多全画幅相机更紧凑。配一支轻便的定焦镜头，可以组成一套随行器材。", [83, 76, 71, 50, 69], "佳能 · 全画幅 · 微单"],
      ["佳能 EOS R6 Mark II", "Canon EOS R6 Mark II", 2, "融合追焦、照片和视频拍摄的全画幅机身。适合在多种拍摄任务间切换。", [68, 87, 89, 95, 86], "佳能 · 全画幅 · 微单"],
      ["佳能 EOS R5", "Canon EOS R5", 3, "高分辨率全画幅机身。容易辨认的控制布局和顶部屏幕便于核对曝光参数。", [61, 96, 93, 92, 93], "佳能 · 全画幅 · 微单"],
      ["佳能 EOS R3", "Canon EOS R3", 4, "带一体式竖拍手柄的高速全画幅微单，握持与控制布局面向长时间追拍。", [39, 91, 98, 99, 97], "佳能 · 全画幅 · 微单"]
    ]
  },
  {
    id: "birds", prefix: "B", title: "鸟类包", name: "鸟类", icon: "bird",
    description: "从城市树梢到潮间湿地", cover: 5,
    statLabels: ["辨识", "敏捷", "羽色", "隐蔽", "难遇"],
    cards: [
      ["麻雀", "Eurasian Tree Sparrow", 0, "棕色头顶和白颊上的黑斑是两个实用的辨认点。觅食的小群常常边跳边四处张望。", [78, 85, 42, 66, 17]],
      ["白头鹎", "Light-vented Bulbul", 0, "白色后颈和深色头顶形成反差。停在树冠时，它的叫声往往比身影更早被注意到。", [79, 73, 56, 60, 27]],
      ["白鹭", "Little Egret", 0, "浅水里的这一抹白色，可以靠黑嘴、黑腿和黄色脚趾来辨认。它会在涉水时留意贴近水面的猎物。", [90, 72, 62, 35, 32]],
      ["苍鹭", "Grey Heron", 1, "灰色身体配上修长的颈和腿。静立觅食时耐心十足，起飞后常把颈弯成一个明显的弧。", [87, 68, 52, 65, 43]],
      ["戴胜", "Eurasian Hoopoe", 1, "头顶的冠羽竖起时像一把小扇子。收起冠羽后，长嘴和翅膀上的黑白条纹依然很醒目。", [96, 76, 87, 52, 55]],
      ["普通翠鸟", "Common Kingfisher", 2, "蓝绿色背羽和橙色胸腹在光下很亮。它常在近水的枝条停驻，捕食时迅速扑入水中。", [98, 96, 95, 60, 64]],
      ["鸳鸯", "Mandarin Duck", 2, "雄鸟繁殖羽有橙色帆状羽片和鲜明的面部纹路。水面倒影是拍下它时经常遇到的构图伙伴。", [96, 61, 98, 54, 70]],
      ["黑脸琵鹭", "Black-faced Spoonbill", 3, "黑色匙形长嘴在浅水中左右扫动。长嘴的轮廓与黑色裸露面部，是远距离观察的线索。", [98, 52, 72, 44, 93]],
      ["红腹锦鸡", "Golden Pheasant", 4, "雄鸟的金色冠羽、红色腹部和长尾格外醒目。林下枝叶密集，光线较暗时也容易一闪而过。", [99, 78, 99, 88, 96]],
      ["喜鹊", "Eurasian Magpie", 0, "黑白相间的羽色配上一条长尾。斜光下，翼和尾部常会出现蓝绿色反光。", [92, 76, 65, 35, 22]],
      ["红嘴蓝鹊", "Red-billed Blue Magpie", 2, "鲜明的红嘴和极长的尾羽是辨识线索。在林缘移动时，尾羽常从枝叶间先露出来。", [98, 80, 94, 67, 72]],
      ["红耳鹎", "Red-whiskered Bulbul", 1, "尖冠和脸侧的小块红斑便于辨认。它会在开花、结果的枝条间活动。", [91, 74, 80, 47, 50]],
      ["黑翅长脚鹬", "Black-winged Stilt", 2, "黑白的身体下面是一双醒目的细长红腿。它在开阔的浅水中用细嘴寻找食物。", [98, 60, 78, 38, 70]],
      ["绿头鸭", "Mallard", 0, "繁殖期雄鸟的绿色头部很醒目。雌鸟以棕色斑纹为主，和岸边枯草更容易融在一起。", [85, 55, 77, 51, 20]],
      ["斑嘴鸭", "Eastern Spot-billed Duck", 1, "嘴端的黄色斑点是远观时的实用线索。它们常在近岸浅水处活动。", [76, 58, 61, 63, 45]],
      ["红隼", "Common Kestrel", 1, "在空中迎风悬停，反复观察地面，是识别红隼的一个行为线索。", [82, 91, 76, 67, 60]],
      ["黑鸢", "Black Kite", 2, "盘旋时可留意翼端展开的飞羽和浅叉形尾。它经常借助上升气流滑翔。", [86, 84, 63, 59, 66]],
      ["游隼", "Peregrine Falcon", 4, "尖长机翼般的翼形和深色颊纹很醒目。俯冲前多有一个清楚的收翼动作。", [96, 99, 85, 80, 96]]
    ]
  },
  {
    id: "aircraft", prefix: "A", title: "飞机包", name: "飞机", icon: "plane",
    description: "从轻型教练机到远程客机", cover: 6,
    statLabels: ["速度", "航程", "运力", "易识", "稀见"],
    cards: [
      ["双翼教练机", "Biplane Trainer", 0, "上下两层机翼是远远就能看出的特征。支柱把机翼相连，细小的机身在低空掠过时显得轻巧。", [26, 28, 18, 95, 57]],
      ["高翼轻型飞机", "High-Wing Monoplane", 0, "单台螺旋桨发动机加上位于座舱上方的机翼，是这类轻型飞机常见的布局。", [32, 39, 22, 83, 22]],
      ["涡桨支线客机", "Regional Turboprop", 0, "翼下或翼前的螺旋桨在滑行时便很显眼。这类客机常出现在较短距离的支线航程。", [59, 52, 49, 86, 35]],
      ["窄体喷气客机", "Narrow-Body Jet", 1, "机身较窄，客舱通常为单通道。侧面观察时，翼尖翼梢和起落架布局都是辨认线索。", [75, 67, 59, 70, 26]],
      ["浮筒水上飞机", "Floatplane", 1, "一对浮筒支撑机身，让它可以在水面滑行与起降。浮筒与水纹是拍摄时最容易认出的轮廓。", [33, 37, 25, 96, 58]],
      ["双发宽体客机", "Twin-Engine Widebody", 2, "较宽的客舱空间配上两台翼下发动机，在洲际航线上很常见。起飞时展开的襟翼适合用长焦观察。", [81, 94, 86, 78, 56]],
      ["双层巨型客机", "Double-Deck Airliner", 2, "两层舷窗沿着长机身延伸，轮廓比普通宽体客机更高。滑行经过时，机身与地勤设备的尺度对比很明显。", [82, 94, 98, 98, 71]],
      ["三发货机", "Tri-Jet Freighter", 3, "两台发动机挂在机翼下，第三台位于尾部。尾部进气口配合货机的侧面轮廓，给观机者留下清晰的识别点。", [80, 85, 91, 96, 92]],
      ["超音速客机", "Supersonic Transport", 4, "长机鼻与三角翼构成细长的轮廓。它们属于民航历史中少见的一类高速客运飞机。", [99, 79, 65, 99, 99]],
      ["轻型运动飞机", "Light Sport Aircraft", 0, "小体量和简洁布局适合休闲飞行。拍摄时可以从整个机翼和座舱的比例认起。", [29, 33, 13, 85, 44]],
      ["高翼通勤机", "High-Wing Commuter", 1, "高置机翼留下较低的客舱地板。常见的双发涡桨布局能服务较小的机场。", [45, 46, 41, 78, 58]],
      ["支线喷气客机", "Regional Jet", 0, "细长机身和较少的座位适合支线客运。在机场常见于连接枢纽与周边城市的航班。", [67, 58, 44, 69, 47]],
      ["远程窄体客机", "Long-Range Narrowbody", 2, "保留单通道客舱，通过燃油系统和机体设计覆盖更长航线。外观接近同家族的窄体机。", [79, 83, 63, 72, 72]],
      ["四发宽体客机", "Four-Engine Widebody", 3, "机翼两边各挂两台发动机，正侧面拍摄时的四台吊舱是最明显的线索。", [83, 96, 96, 98, 92]],
      ["重型运输机", "Heavy Transport", 4, "高位机翼和巨大的机体为大件货物腾出空间。飞行和地面装卸有两种很不同的拍摄视角。", [74, 86, 99, 96, 98]],
      ["双发宽体货机", "Twin-Engine Widebody Freighter", 1, "机身上很少看到客舱舷窗，货舱门则大而醒目。停靠货站时很适合看清它的外形。", [81, 88, 93, 86, 61]],
      ["搜救直升机", "Rescue Helicopter", 2, "旋翼提供悬停能力，让机组能在狭窄地点附近执行民用搜救。机身常采用高可见度配色。", [38, 43, 33, 97, 86]],
      ["远程公务机", "Long-Range Business Jet", 1, "紧凑的舱身配上后置双发动机。长机翼和突出翼梢是侧后方常见的辨认点。", [87, 88, 31, 83, 64]]
    ]
  },
  {
    id: "photo", prefix: "P", title: "摄影题材包", name: "摄影题材", icon: "image",
    description: "人像、风光与不同的光线", cover: 5,
    statLabels: ["光线", "构图", "时机", "难度", "氛围"],
    cards: [
      ["窗边自然光", "Window-Light Portrait", 0, "让模特靠近窗边，以窗帘调柔光线。改变脸与窗户的角度，就能控制阴影的深浅。", [88, 68, 50, 42, 78], "模特人像"],
      ["彩色补光", "Color-Gel Portrait", 2, "用冷暖两盏灯分别照亮面部两侧。先定主光，再调整补光的位置，让阴影留有色彩层次。", [91, 79, 75, 77, 94], "模特人像"],
      ["逆光人像", "Backlit Portrait", 3, "在模特身后保留光源，先观察轮廓与背景的分离。想留下表情时，给面部适量补光。", [94, 89, 81, 79, 96], "模特人像"],
      ["海岸落日", "Coastal Sunset", 0, "选一段能看到波浪走向的岸线，留意潮位变化。前景可以用礁石或水纹引导视线。", [91, 82, 78, 50, 89], "自然风光"],
      ["山间云海", "Sea of Clouds", 2, "从较高的视点向下看，山脊把云层分成几段。风向和光线变化时，构图也会跟着改变。", [93, 88, 85, 72, 95], "自然风光"],
      ["雪峰日照", "Alpenglow", 4, "等待最先照到雪峰的斜光。峰顶开始变暖时，山谷仍可能留在冷色阴影里。", [98, 93, 98, 92, 99], "自然风光"],
      ["雨后街巷", "Rainy Street", 0, "低一些观察积水倒影，等行人的步伐落在光亮处。余光也要留意周围的车辆。", [81, 83, 76, 55, 89], "城市街拍"],
      ["街头剪影", "Street Silhouette", 1, "先为亮处曝光，再等人进入轮廓清楚的位置。人物与线条分开时，画面读起来更清晰。", [91, 91, 84, 69, 86], "城市街拍"],
      ["车站等候", "Platform Moments", 3, "利用月台线条安排远近层次。乘客停下或车辆进站的瞬间，会改变画面的节奏。", [86, 94, 91, 76, 95], "城市街拍"],
      ["草尖露珠", "Dewdrop", 0, "找到一滴边缘有高光的露水，压低机位让背景离得更远。焦点落在露珠的边缘附近。", [79, 81, 72, 68, 84], "微距观察"],
      ["叶脉纹理", "Leaf Veins", 1, "在叶片背后布光，让叶肉透亮起来。将相机尽量保持与叶面平行，减少焦外区域。", [85, 83, 57, 63, 85], "微距观察"],
      ["蜻蜓复眼", "Dragonfly Macro", 3, "从眼部建立焦点，观察背景的亮斑。深一点的景深有助于保留复眼周围的细微纹理。", [89, 90, 91, 94, 94], "微距观察"],
      ["城市光轨", "City Light Trails", 0, "架稳相机，让车辆在较长曝光里移动。入画和出画的轨迹可以为城市道路增加几何线条。", [84, 89, 68, 57, 91], "夜景星空"],
      ["蓝调时刻", "Blue Hour", 1, "日落后等街灯亮起，让冷色天空与暖色灯光在画面里并存。两种亮度接近时容易保留细节。", [94, 85, 89, 63, 96], "夜景星空"],
      ["银河拱桥", "Milky Way Arch", 4, "在暗夜环境里为大范围天空构图。拍摄前先确认银河的位置，给地景留出能辨认的轮廓。", [99, 98, 93, 97, 99], "夜景星空"],
      ["滑板定格", "Skateboard Freeze", 1, "观察动作落点，用快门在腾空时停住滑板和肢体。低机位能为板底留出更多空间。", [82, 89, 91, 77, 91], "运动抓拍"],
      ["自行车摇拍", "Cycling Pan", 2, "将机身随骑手平稳转动，较慢的快门会把背景拖成线条。连贯跟随有助于保持车手清晰。", [84, 90, 95, 94, 96], "运动抓拍"],
      ["泳池起跳", "Swimming Start", 3, "沿着出发台排列构图。发令后泳者的动作会逐个展开，用高速快门留住同一瞬间的不同姿势。", [88, 93, 98, 85, 98], "运动抓拍"]
    ]
  }
];

const importedCards = typeof EXPANDED_CARDS === "undefined" ? [] : EXPANDED_CARDS;
if (importedCards.some(card => card.categoryId === "artist")) {
  CATEGORIES.push({
    id: "artist", prefix: "F", title: "摄影师包", name: "摄影师", icon: "artist",
    description: "认识中国摄影创作者与国际摄影师", cover: "F01",
    statLabels: ["构图", "光线", "叙事", "探索", "辨识"], cards: []
  });
}

const CARD_BY_ID = new Map();
const CATEGORY_BY_ID = new Map(CATEGORIES.map(category => [category.id, category]));

for (const category of CATEGORIES) {
  category.cards = category.cards.map(([title, english, rarity, description, stats, traits], index) => {
    const id = category.prefix + String(index + 1).padStart(2, "0");
    const card = { id, title, english, rarity, description, stats, traits, categoryId: category.id };
    CARD_BY_ID.set(id, card);
    return card;
  });
  if (typeof category.cover === "number") category.cover = category.cards[category.cover].id;
}

const specialtyBases = {
  camera: [[88, 70, 67, 65, 58], [74, 78, 79, 78, 71], [70, 86, 88, 87, 82], [61, 93, 92, 91, 94], [48, 97, 96, 98, 99]],
  birds: [[80, 65, 57, 52, 30], [84, 73, 69, 58, 48], [90, 77, 83, 68, 66], [94, 87, 87, 74, 87], [97, 86, 93, 89, 99]],
  aircraft: [[35, 38, 31, 78, 31], [65, 62, 57, 80, 47], [78, 80, 81, 85, 72], [84, 90, 90, 93, 87], [83, 96, 96, 98, 98]],
  photo: [[76, 74, 55, 48, 75], [82, 80, 65, 61, 81], [89, 86, 76, 73, 90], [93, 93, 83, 86, 95], [97, 97, 93, 96, 99]],
  artist: [[69, 66, 65, 58, 71], [76, 75, 78, 64, 79], [84, 83, 84, 78, 86], [92, 90, 91, 87, 94], [97, 95, 99, 95, 97]]
};
for (const entry of importedCards) {
  const suffix = Number(entry.id.slice(1));
  const stats = specialtyBases[entry.categoryId][entry.rarity].map((value, index) =>
    Math.min(99, Math.max(12, value + (suffix * (index + 3) + index * 11) % 23 - 11)));
  const card = { ...entry, stats };
  CARD_BY_ID.set(card.id, card);
  CATEGORY_BY_ID.get(card.categoryId).cards.push(card);
}

const CARDS = [...CARD_BY_ID.values()];
const traitText = card => [card.traits ?? "", ...(card.tags ?? [])].join(" ");

const themedPacks = [
  ["nikon", "camera", "尼康包", "DX 与全画幅尼康机身", "C11", "C10 C11 C12 C13 C14 C15 C16 C17"],
  ["canon", "camera", "佳能包", "从 EOS 入门机到旗舰机身", "C20", "C18 C19 C20 C21 C22 C23 C24 C25"],
  ["aps-c", "camera", "APS-C 包", "轻便机身与长焦搭档", "C13", "C10 C11 C12 C13 C18 C19 C20 C21"],
  ["full-frame", "camera", "全画幅包", "尼康与佳能的全画幅机身", "C15", "C14 C15 C16 C17 C22 C23 C24 C25"],
  ["classic", "camera", "经典机身包", "认识不同的相机结构", "C06", "C01 C02 C03 C04 C05 C06 C07 C08 C09"],
  ["songbirds", "birds", "鸣禽包", "麻雀、鹎与鹊类", "B11", "B01 B02 B10 B11 B12"],
  ["waders", "birds", "涉禽包", "鹭、琵鹭与长脚鹬", "B08", "B03 B04 B08 B13"],
  ["waterfowl", "birds", "雁鸭包", "近岸与水面的鸭类", "B07", "B07 B14 B15"],
  ["raptors", "birds", "猛禽包", "鸢与隼的飞行轮廓", "B18", "B16 B17 B18"],
  ["woodland", "birds", "林地飞羽包", "林间与林缘的鲜明羽色", "B09", "B05 B06 B09 B11 B12"],
  ["light", "aircraft", "轻型与涡桨包", "从双翼教练机到通勤涡桨机", "A01", "A01 A02 A03 A10 A11"],
  ["narrow", "aircraft", "小型与窄体包", "支线喷气、窄体与公务机", "A13", "A04 A12 A13 A18"],
  ["wide", "aircraft", "大型宽体包", "双发、四发和双层大型机", "A14", "A06 A07 A14 A16"],
  ["cargo", "aircraft", "货运飞机包", "瞄准货舱门和运输机翼型", "A15", "A08 A15 A16"],
  ["special", "aircraft", "特色航空包", "水上飞机、直升机与超音速客机", "A09", "A05 A09 A17"],
  ["portrait", "photo", "模特人像包", "自然光、棚拍肖像、国风与漫展人像", "P01", "P01 P02 P03"],
  ["landscape", "photo", "自然风光包", "海岸、云海和雪峰", "P06", "P04 P05 P06"],
  ["street", "photo", "城市街拍包", "路过的人、光影与街道", "P07", "P07 P08 P09"],
  ["macro", "photo", "微距观察包", "拍近露珠、叶片和复眼", "P10", "P10 P11 P12"],
  ["night", "photo", "夜景星空包", "灯轨、蓝调与银河", "P15", "P13 P14 P15"],
  ["sports", "photo", "运动抓拍包", "滑板定格、单车摇拍与泳池起跳", "P17", "P16 P17 P18"]
];

const PACKS = CATEGORIES.map(category => ({
  id: category.id, categoryId: category.id, title: category.title, description: category.description,
  cover: category.cover, cards: category.cards
}));

const themesByTrait = {
  nikon: "尼康", canon: "佳能", "aps-c": "APS-C", "full-frame": "全画幅",
  classic: "胶片机身|大画幅座机", songbirds: "鸣禽", waders: "涉禽", waterfowl: "雁鸭", raptors: "猛禽",
  woodland: "翠鸟|噪鹛科|八色鸫科|绣眼鸟科|啄木鸟科",
  light: "轻型|涡桨", narrow: "窄体|支线飞机|支线喷气", wide: "宽体", cargo: "特种运输|运输货机",
  special: "特种运输|直升机|水上飞机|试验机", portrait: "模特人像", landscape: "自然风光",
  street: "城市街拍", macro: "微距观察", night: "夜景星空", sports: "运动抓拍"
};
for (const [id, categoryId, title, description, cover, ids] of themedPacks) {
  const pattern = themesByTrait[id] && new RegExp(themesByTrait[id]);
  const additions = pattern ? importedCards.filter(card =>
    card.categoryId === categoryId && pattern.test(traitText(card))
  ).map(card => card.id) : [];
  PACKS.push({ id, categoryId, title, description, cover, cards: [...new Set([...ids.split(" "), ...additions])].map(id => CARD_BY_ID.get(id)) });
}

const extraThemedPacks = [
  ["sony", "camera", "索尼相机包", "便携相机与不同卡口的机身", "索尼"],
  ["fuji", "camera", "富士相机包", "从随身相机到中画幅机身", "富士"],
  ["dslr", "camera", "光学取景包", "尼康、佳能与经典单反", "单反", "C05", ["C05"]],
  ["mirrorless", "camera", "无反系统包", "不同卡口的微单机身", "微单", "C16", ["C07"]],
  ["kingfishers", "birds", "翠鸟与蜂虎包", "从水面到林缘的长嘴飞羽", "翠鸟与蜂虎", "B06", ["B06"]],
  ["waterbirds", "birds", "水禽观察包", "低机位记录水面活动", "水禽|雁鸭", "B07", ["B07", "B14", "B15"]],
  ["cranes", "birds", "鹤鹳湿地包", "宽翼越过开阔湿地", "鹤鹳|涉禽", "B08", ["B08","B13"]],
  ["city-birds", "birds", "城市鸟迹包", "从窗边、街角到公园树枝", "城市鸟类|鸠鸽科|麻雀科|燕科|椋鸟科", "B01", ["B01","B02","B10","B12"]],
  ["china-air", "aircraft", "国产民航包", "从支线到干线的中国商飞机型", "中国商飞"],
  ["airbus", "aircraft", "空客家族包", "从 A220 到大白鲸运输机", "空中客车", "A07", ["A04","A07","A13"]],
  ["boeing", "aircraft", "波音家族包", "窄体干线、大型宽体与特种运输", "波音", "A14", ["A06","A14","A16"]],
  ["charter", "aircraft", "通航与公务包", "私人飞机、通勤与公务机", "轻型|公务|直升机", "A18", ["A02","A05","A10","A17","A18"]],
  ["architecture", "photo", "建筑光影包", "从穹顶与立面看几何关系", "建筑"],
  ["water", "photo", "水面与水下包", "瀑布、水面倒影和珊瑚礁", "水下", "P04", ["P04","P14","P22","P23","P26"]],
  ["long", "photo", "长曝光包", "从车灯轨迹到星空与烟花", "夜景星空|瀑布|长曝光", "P15", ["P13","P14","P15"]],
  ["hummingbirds", "birds", "蜂鸟包", "从蜂鸟的花间悬停认羽色", "蜂鸟科|Trochilidae"],
  ["parrots", "birds", "鹦鹉包", "凤头鹦鹉与多种鹦形目鸟类", "鹦形目|鹦鹉科"],
  ["owls", "birds", "夜行鸮类包", "鸮与鸱鸮的正面和侧面实拍", "鸮形目|草鸮科|猫头鹰", "B54", ["B54","B55"]],
  ["pelagic", "birds", "远洋海鸟包", "鹱、鲣鸟、海燕与其他海鸟", "海鸟|鹱形目|鲣鸟目|鹲形目"],
  ["woodpeckers", "birds", "啄木鸟包", "树干旁活动的啄木鸟科", "啄木鸟科|Picidae"],
  ["groundbirds", "birds", "雉鸡与陆栖鸟包", "地面活动的雉鸡、鹑与鸵鸟", "陆栖鸟|雉科", "B09", ["B09"]],
  ["loons-grebes", "birds", "潜鸟与䴙䴘包", "从水面姿态比较潜鸟和䴙䴘", "潜鸟目|䴙䴘目", "B41", ["B41"]],
  ["pigeons", "birds", "鸽鸠包", "来自鸽形目和鸠鸽科的实拍", "鸽形目|鸠鸽科", "B23", ["B23"]],
  ["penguins", "birds", "企鹅包", "从企鹅的面部花纹辨认种类", "企鹅目|企鹅科"],
  ["thrushes", "birds", "鸫鹟包", "鸫科和鹟科的姿态与羽色", "鸫科|鹟科", "B20", ["B20","B27"]],
  ["vintage-film", "camera", "胶片机身包", "旁轴、单反和不同胶卷画幅", "胶片机身", "C06", ["C02","C03","C04","C06","C08"]],
  ["glass", "camera", "镜头收藏包", "不同卡口和焦距的镜头档案", "镜头"],
  ["medium-format", "camera", "中画幅包", "哈苏、富士等不同中画幅系统", "中画幅|120 胶卷", "C08", ["C08"]],
  ["micro-four-thirds", "camera", "M4/3 系统包", "从便携微单认识小画幅系统", "M4/3", "C53", ["C53"]],
  ["leica", "camera", "徕卡机身包", "徕卡数字机身与胶片相机", "徕卡", "C04", ["C04"]],
  ["panasonic", "camera", "松下 Lumix 包", "松下 Lumix 的不同机身", "松下", "C07", ["C07"]],
  ["olympus", "camera", "奥林巴斯包", "奥林巴斯与 OM SYSTEM 机身", "奥林巴斯|OM SYSTEM", "C53", ["C53"]],
  ["pentax", "camera", "宾得包", "宾得单反与胶片器材", "宾得", "C05", ["C05"]],
  ["helicopters", "aircraft", "旋翼摄影包", "搜救、通航及其他直升机轮廓", "直升机", "A17", ["A17","A43"]],
  ["sailplanes", "aircraft", "滑翔机包", "细长机翼与轻量机身的组合", "滑翔机"],
  ["regional-air", "aircraft", "支线客机包", "涡桨通勤与支线喷气机型", "支线飞机|支线喷气|通勤涡桨", "A12", ["A03","A12","A20"]],
  ["freighters", "aircraft", "大型运输机包", "大货舱与不同运输构型", "运输货机|特种运输", "A31", ["A08","A15","A16","A31"]],
  ["seaplanes", "aircraft", "水上飞机包", "浮筒、水上机身和两栖构型", "水上飞机", "A05", ["A05"]],
  ["trainers", "aircraft", "教练与运动机包", "练习飞行与飞行表演的常见轮廓", "教练机|运动飞机", "A01", ["A01"]],
  ["mountain-photo", "photo", "山岳风光包", "山脊、雪峰和不同的山地光线", "山岳", "P06", ["P06","P24"]],
  ["forest-photo", "photo", "森林景观包", "林间、树群和森林景观实拍", "森林"],
  ["coast-photo", "photo", "海岸取景包", "潮线、礁石和水面的构图", "海岸", "P04", ["P04"]],
  ["flowers-photo", "photo", "花卉细节包", "用近距离观察花色与纹理", "花卉"],
  ["articulation", "photo", "蝶蛾与昆虫包", "昆虫、蝶蛾和微距题材实拍", "蝶蛾|昆虫", "P12", ["P12","P35"]],
  ["bridge-photo", "photo", "桥梁与线条包", "从桥梁结构里寻找透视和光影", "桥梁"],
  ["still-life", "photo", "静物与美食包", "自然纹理和布光构成的静物", "静物|美食"],
  ["studio", "photo", "棚拍人像包", "观察布光下的表情、动作和服装细节", "棚拍人像"],
  ["rail-photo", "photo", "铁路摄影包", "机车、站台和轨道构图", "铁路"],
  ["underwater", "photo", "水下实拍包", "记录潜水取景中的珊瑚与海洋生物", "水下摄影"],
  ["china-portraits", "photo", "国内人像题材包", "国内拍摄的漫展人像、汉服与国风服饰", "中国常拍"],
  ["cosplay", "photo", "漫展 Cosplay 包", "国内展馆内外的真人角色摄影", "漫展Cosplay"],
  ["anime-cosplay", "photo", "动漫角色人像包", "从作品与角色名称认出真人扮演", "动漫角色"],
  ["game-cosplay", "photo", "游戏角色人像包", "关注角色服装、动作和舞台还原", "游戏角色"],
  ["virtual-singers", "photo", "虚拟歌手人像包", "初音未来、镜音等角色的真人演绎", "虚拟歌手"],
  ["hanfu", "photo", "国风汉服人像包", "衣襟、裙摆与环境中的国风人像", "国风人像|汉服"],
  ["china-artists", "artist", "中国摄影师包", "从国内创作者到纪实、时尚与生态摄影师", "中国摄影师", "F01"],
  ["world-artists", "artist", "国际摄影师包", "街头、风光、人物与自然领域的摄影师", "国际摄影师", "F14"]
];
for (const [id, categoryId, title, description, pattern, cover, seed = []] of extraThemedPacks) {
  const category = CATEGORY_BY_ID.get(categoryId);
  if (!category) continue;
  const match = new RegExp(pattern);
  const cards = [...new Set([...seed.map(id => CARD_BY_ID.get(id)).filter(Boolean), ...category.cards
    .filter(card => match.test(traitText(card)))])];
  if (cards.length >= 2) PACKS.push({
    id, categoryId, title, description, cover: cards.some(card => card.id === cover) ? cover : cards.at(-1).id, cards
  });
}

PACKS.unshift({ id: "base", categoryId: "camera", title: "基础包", description: "从图鉴各主题中随机显影", cover: "C04", cards: CARDS });
PACKS.push({ id: "gold", categoryId: "photo", title: "金封典藏包", description: "10 级赠礼，汇集珍藏与典藏卡", cover: "P06", cards: CARDS.filter(card => card.rarity >= 3) });

for (const pack of PACKS) {
  pack.buckets = RARITIES.map((_, rarity) => pack.cards.filter(card => card.rarity === rarity));
  pack.hasHighRarity = pack.buckets.slice(3).some(bucket => bucket.length);
  pack.topTier = pack.buckets.findLastIndex(bucket => bucket.length);
  if (pack.id === "base" || pack.id === "gold") {
    pack.coverage = pack.buckets.map(bucket =>
      CATEGORIES.map(category => bucket.filter(card => card.categoryId === category.id)).filter(group => group.length)
    );
  }
}

const PACK_BY_ID = new Map(PACKS.map(pack => [pack.id, pack]));

const EXPOSURES = {
  aperture: { title: "光圈", values: ["f/1.8", "f/2.8", "f/4", "f/5.6", "f/8", "f/11"], points: 22 },
  shutter: { title: "快门", values: ["1/2000 s", "1/1000 s", "1/500 s", "1/250 s", "1/125 s", "1/30 s", "1 s", "4 s", "10 s", "15 s"], points: 26 },
  iso: { title: "感光度", values: ["ISO 100", "ISO 200", "ISO 400", "ISO 800", "ISO 1600", "ISO 3200"], points: 18 }
};

const MISSIONS = [
  { id: "portrait", title: "窗边人像", text: "用浅景深突出模特，同时留住眼神和柔和窗光。", cover: "P01", pack: "portrait",
    goals: { aperture: [0, 1], shutter: [3, 4], iso: [1, 3] },
    clues: ["大光圈让背景虚化，焦点留在眼睛。", "手持模特人像要兼顾轻微动作。", "室内窗光能用中低感光度保住细节。"], cameraStat: 2 },
  { id: "landscape", title: "云海与山脊", text: "用三脚架拍摄清晨山景，让近处山脊和远山都清楚。", cover: "P05", pack: "landscape",
    goals: { aperture: [4, 5], shutter: [4, 5], iso: [0, 1] },
    clues: ["收小光圈能增加景深。", "三脚架允许适当放慢快门。", "低感光度有助于保留云层亮部。"], cameraStat: 1 },
  { id: "birds", title: "翠鸟入水", text: "等待翠鸟从枝头扑向水面，定格翅膀和水花。", cover: "B06", pack: "birds",
    goals: { aperture: [2, 3], shutter: [0, 1], iso: [3, 4] },
    clues: ["适中的光圈给翅膀留出景深。", "高速快门用来定格飞行。", "提高感光度为高速快门补足曝光。"], cameraStat: 3 },
  { id: "aircraft", title: "客机离地", text: "长焦追随客机离开跑道，保留机翼和机身细节。", cover: "A06", pack: "aircraft",
    goals: { aperture: [3, 4], shutter: [0, 1], iso: [1, 3] },
    clues: ["稍收光圈能留住机翼两端的轮廓。", "追拍离地瞬间宜用高速快门。", "白天可以从中低感光度开始。"], cameraStat: 3 },
  { id: "street", title: "雨巷抓拍", text: "在灰暗的街道等到一个行人经过明亮倒影。", cover: "P07", pack: "street",
    goals: { aperture: [2, 3], shutter: [3, 4], iso: [2, 4] },
    clues: ["保留行人与街道倒影的层次。", "中等快门能留住行走的动作。", "阴雨环境可以适当提高感光度。"], cameraStat: 0 },
  { id: "macro", title: "露珠微距", text: "放大露珠，保留叶缘和闪亮的水滴轮廓。", cover: "P10", pack: "macro",
    goals: { aperture: [4, 5], shutter: [3, 4], iso: [1, 3] },
    clues: ["近距离拍摄时收小光圈能保留边缘。", "清晨微风里的叶片需要一定速度。", "保留水滴高光和细节要控制感光度。"], cameraStat: 2 },
  { id: "night", title: "城市夜光轨", text: "在稳定支撑上长曝光，让车灯连成整条轨迹。", cover: "P13", pack: "night",
    goals: { aperture: [4, 5], shutter: [7, 9], iso: [0, 1] },
    clues: ["收小光圈，给街灯和道路足够景深。", "数秒曝光才能把车辆位置连成光轨。", "低感光度避免大片亮部过曝。"], cameraStat: 1 },
  { id: "sports", title: "运动定格", text: "守住起跳点，在滑手越过台阶时冻结动作。", cover: "P16", pack: "sports",
    goals: { aperture: [1, 2], shutter: [0, 1], iso: [2, 4] },
    clues: ["较大的光圈让运动员从背景中突出。", "高快门速度有助于冻结起跳。", "感光度配合高速快门和现场光线。"], cameraStat: 3 }
];

const extraMissions = [
  { id: "planes-pan", title: "摇拍涡桨飞机", text: "顺着飞机滑行方向平稳转动机身，给螺旋桨和背景留一点运动感。", cover: "A03", pack: "light",
    goals: { aperture: [3, 5], shutter: [4, 5], iso: [0, 2] },
    clues: ["稍收光圈保留机身前后的层次。", "快门放慢到能在转动中表现运动。", "日间从低 ISO 开始试拍。"], cameraStat: 2 },
  { id: "raptor", title: "猛禽展翼", text: "沿着盘旋方向预构图，等翅膀完整展开才拍。", cover: "B51", pack: "raptors",
    goals: { aperture: [2, 4], shutter: [0, 2], iso: [2, 4] },
    clues: ["保留适度景深让翼尖落在焦内。", "高速快门留住突然改变的翼形。", "根据光线调高感光度，维持所需快门。"], cameraStat: 3 },
  { id: "architecture", title: "建筑中轴", text: "以正向视点对齐建筑与倒影，保留近岸线条。", cover: "P27", pack: "architecture",
    goals: { aperture: [4, 5], shutter: [3, 5], iso: [0, 1] },
    clues: ["用较深景深同时交代前景和主体。", "稳定机位后，快门留足构图调整余地。", "低感光度保留明亮表面纹理。"], cameraStat: 1 },
  { id: "water-slow", title: "瀑布慢门", text: "固定机位，让水流成为连成一笔的白线。", cover: "P26", pack: "water",
    goals: { aperture: [4, 5], shutter: [6, 7], iso: [0, 1] },
    clues: ["收小光圈，固定水流和两边岩石的景深。", "把快门放到一秒或更慢，观察流线。", "低感光度有助于控制白水部分的亮度。"], cameraStat: 1 }
];
for (const mission of extraMissions) {
  if (PACK_BY_ID.has(mission.pack) && CARD_BY_ID.has(mission.cover)) MISSIONS.push(mission);
}

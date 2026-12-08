"use strict";

const SAVE_KEY = "camera-world.save.atlas.v3";
const LEGACY_SAVE_KEY = "camera-world.save.v1";
const HOURS_DAY = 86_400_000;
const RULES = {
  starter: 10, restock: 5, baseCooldown: 300_000, rotation: 180_000, unlock: 3, goldLevel: 10,
  sr: 10, ssr: 50, firstUr: 50, repeatUr: 80, passScore: 75, historyLimit: 24, maxStock: 800
};
const WRAPS = {
  base: { size: 1, min: 0, label: "基础封包", xp: 1 },
  field: { size: 3, min: 1, label: "主题封包", xp: 2 },
  rare: { size: 3, min: 2, label: "珍选封包", xp: 3 },
  roll: { size: 10, min: 3, label: "十连封包", xp: 0 },
  gold: { size: 4, min: 3, label: "等级限定", xp: 4 }
};
const BASE_KEY = "base/base";
const GOLD_KEY = "gold/gold";
const SELL_BACK = [1, 2, 6, 14, 32];
const SINGLE_COST = [8, 18, 38, 90, 180];
const THEME_PACKS = PACKS.filter(pack => !["base", "gold"].includes(pack.id));
const MISSION_BY_ID = new Map(MISSIONS.map(mission => [mission.id, mission]));

function wrapFor(key) {
  if (typeof key !== "string") return null;
  const [packId, wrapId, ...tail] = key.split("/");
  const pack = PACK_BY_ID.get(packId);
  const wrap = Object.hasOwn(WRAPS, wrapId) ? WRAPS[wrapId] : null;
  if (!pack || !wrap || tail.length) return null;
  if ((packId === "base") !== (wrapId === "base") && key !== "base/roll") return null;
  if ((packId === "gold") !== (wrapId === "gold")) return null;
  const title = wrapId === "rare" ? `珍选·${pack.title}` : wrapId === "roll" ?
    `${packId === "base" ? "全主题" : pack.title.replace(/包$/, "")}十连` : pack.title;
  return { key, pack, wrap, wrapId, title, size: wrap.size };
}

function goalAt(level) {
  return (level - 1) * (level + 4) / 2;
}

function currentLevel(save) {
  return 1 + Math.floor((Math.sqrt(25 + save.xp * 8) - 5) / 2);
}

function inventorySize(save) {
  return Object.values(save.stock).reduce((sum, count) => sum + count, 0);
}

function currentWrap(save) {
  return wrapFor(save.stock[save.selected] ? save.selected : Object.keys(save.stock)[0] ?? BASE_KEY);
}

function packProgress(save, pack) {
  return pack.cards.filter(card => save.collection[card.id]).length;
}

function photosPassed(save) {
  return Object.values(save.missions).filter(score => score >= RULES.passScore).length;
}

const ACHIEVEMENTS = [
  { id: "first", title: "封条开了", detail: "拆开第一包底片", icon: "pack", goal: 1, xp: 1, count: save => save.openedPacks },
  { id: "market", title: "第一次取货", detail: "从市场货架领走 1 份补给", icon: "market", goal: 1, xp: 1, count: save => save.marketClaims },
  { id: "stock", title: "柜子放满了", detail: "累计从市场领走 10 份补给", icon: "stack", goal: 10, xp: 3, count: save => save.marketClaims },
  { id: "collector", title: "翻页有声音", detail: "收录 25 种不同的卡片", icon: "image", goal: 25, xp: 4, count: save => Object.keys(save.collection).length },
  { id: "rare", title: "冲洗过曝", detail: "收录任意一张 SSR 或 UR", icon: "stars", goal: 1, xp: 2, count: save => cardsAt(save, 3) },
  { id: "ur", title: "一格奇迹", detail: "收录任意一张 UR", icon: "stars", goal: 1, xp: 4, count: save => cardsAt(save, 4) },
  { id: "foil", title: "有一张在反光", detail: "收录一张幻彩底片", icon: "stars", goal: 1, xp: 3, count: save => Object.values(save.collection).filter(entry => entry.foil).length },
  { id: "chest", title: "冲印柜开锁", detail: "打开第一只升级宝箱", icon: "box", goal: 1, xp: 1, count: save => save.chestsOpened },
  { id: "burst", title: "十格连拍", detail: "打开 1 个十连封包", icon: "stack", goal: 1, xp: 2, count: save => save.tenOpened },
  { id: "hundred", title: "一百格底片", detail: "累计从卡包翻出 100 张", icon: "lens", goal: 100, xp: 5, count: save => save.openedCards },
  { id: "photo", title: "第一份委托", detail: "通过 1 项拍摄委托", icon: "camera", goal: 1, xp: 2, count: photosPassed },
  { id: "all-shoots", title: "多题材摄影师", detail: "通过全部拍摄委托", icon: "camera", goal: MISSIONS.length, xp: 8, count: photosPassed },
  { id: "complete", title: "完整取景图鉴", detail: "收齐所有卡片", icon: "trophy", goal: CARDS.length, xp: 20, count: save => Object.keys(save.collection).length }
];

function cardsAt(save, floor) {
  return Object.keys(save.collection).filter(id => CARD_BY_ID.get(id).rarity >= floor).length;
}

function freshSave() {
  return {
    format: "camera-world", version: 2, stock: { [BASE_KEY]: RULES.starter }, selected: BASE_KEY,
    collection: {}, missions: {}, history: [], awards: [], silver: 0, xp: 0, chests: 0,
    openedPacks: 0, openedCards: 0, chestsOpened: 0, tenOpened: 0, marketClaims: 0,
    pity: { sr: 0, ssr: 0, ur: 0, seenUr: false }, firstQuick: true, goldClaimed: false,
    market: { round: 0, claimed: [] }, nextBase: 0, sound: false,
    receipt: null, sequence: 0
  };
}

const isObject = data => data !== null && typeof data === "object" && !Array.isArray(data);
const isCount = (value, maximum = 100_000_000) => Number.isSafeInteger(value) && value >= 0 && value <= maximum;
const isTime = value => isCount(value, 8_640_000_000_000_000);

function readSave(data) {
  if (!isObject(data) || data.format !== "camera-world" || ![1, 2].includes(data.version)) {
    throw new Error("请选择相机世界导出的 JSON 存档。");
  }
  const invalid = new Error("存档里的卡包、卡片或进度字段无法识别。");
  const next = freshSave();
  if (!isObject(data.collection) || !isObject(data.missions)) throw invalid;
  for (const [id, entry] of Object.entries(data.collection)) {
    if (!CARD_BY_ID.has(id) || !isObject(entry) || !isCount(entry.count) || !entry.count ||
        !isTime(entry.firstAt) || typeof entry.favorite !== "boolean") throw invalid;
    next.collection[id] = { count: entry.count, firstAt: entry.firstAt, favorite: entry.favorite, foil: entry.foil === true };
  }
  for (const [id, score] of Object.entries(data.missions)) {
    if (!MISSION_BY_ID.has(id) || !isCount(score, 100)) throw invalid;
    next.missions[id] = score;
  }
  if (data.version === 1) {
    if (!isCount(data.tickets) || !Array.isArray(data.history)) throw invalid;
    if (data.tickets) next.stock[BASE_KEY] = Math.min(RULES.maxStock, data.tickets);
    else delete next.stock[BASE_KEY];
    next.silver = Math.max(0, data.tickets - RULES.maxStock);
    next.openedCards = Object.values(next.collection).reduce((sum, entry) => sum + entry.count, 0);
    next.openedPacks = Math.min(data.history.length, next.openedCards);
    next.xp = next.openedCards;
    next.chests = Math.max(0, currentLevel(next) - 1);
    next.tenOpened = data.openedTen ? 1 : 0;
    next.pity.seenUr = cardsAt(next, 4) > 0;
    next.awards = ACHIEVEMENTS.filter(award => award.count(next) >= award.goal).map(award => award.id);
    return next;
  }

  const counters = ["silver", "xp", "chests", "openedPacks", "openedCards", "chestsOpened", "tenOpened", "marketClaims", "sequence"];
  const toggles = ["firstQuick", "goldClaimed", "sound"];
  if (!counters.every(key => isCount(data[key])) || !toggles.every(key => typeof data[key] === "boolean") ||
      !isObject(data.stock) || !wrapFor(data.selected) || !isTime(data.nextBase) ||
      !isObject(data.pity) || !isObject(data.market) || !isCount(data.market.round) || !Array.isArray(data.market.claimed) ||
      !Array.isArray(data.awards) || !Array.isArray(data.history) || data.history.length > RULES.historyLimit) throw invalid;
  next.stock = {};
  for (const [key, count] of Object.entries(data.stock)) {
    if (!wrapFor(key) || !isCount(count, RULES.maxStock) || !count) throw invalid;
    next.stock[key] = count;
  }
  if (inventorySize(next) > RULES.maxStock) throw invalid;
  for (const key of [...counters, ...toggles, "selected", "nextBase"]) next[key] = data[key];
  if (!isCount(data.pity.sr, RULES.sr - 1) || !isCount(data.pity.ssr, RULES.ssr - 1) ||
      !isCount(data.pity.ur, RULES.repeatUr - 1) || typeof data.pity.seenUr !== "boolean") throw invalid;
  next.pity = { sr: data.pity.sr, ssr: data.pity.ssr, ur: data.pity.ur, seenUr: data.pity.seenUr };
  if (!data.market.claimed.every(key => wrapFor(key)) ||
      !data.awards.every(id => ACHIEVEMENTS.some(award => award.id === id))) throw invalid;
  next.market = { round: data.market.round, claimed: [...new Set(data.market.claimed)].slice(0, 6) };
  next.awards = [...new Set(data.awards)];
  const readReceipt = receipt => {
    if (!isObject(receipt) || !isCount(receipt.id) || !isTime(receipt.time) ||
        !["single", "quick", "exchange"].includes(receipt.mode) || !wrapFor(receipt.key) ||
        !Array.isArray(receipt.entries) || !receipt.entries.length || receipt.entries.length > 500 ||
        !["physical", "silver", "fee", "beforeLevel", "afterLevel", "xp"].every(key => isCount(receipt[key])) ||
        !Array.isArray(receipt.awards) || !receipt.awards.every(id => ACHIEVEMENTS.some(award => award.id === id))) throw invalid;
    const entries = receipt.entries.map(entry => {
      if (!isObject(entry) || !CARD_BY_ID.has(entry.id) || !next.collection[entry.id] || !isCount(entry.count) ||
          !isCount(entry.silver) || typeof entry.isNew !== "boolean" || typeof entry.foil !== "boolean") throw invalid;
      return { id: entry.id, count: entry.count, silver: entry.silver, isNew: entry.isNew, foil: entry.foil };
    });
    return {
      id: receipt.id, time: receipt.time, mode: receipt.mode, key: receipt.key,
      physical: receipt.physical, silver: receipt.silver, fee: receipt.fee,
      beforeLevel: receipt.beforeLevel, afterLevel: receipt.afterLevel, xp: receipt.xp, awards: receipt.awards.slice(), entries
    };
  };
  next.history = data.history.map(readReceipt);
  next.receipt = data.receipt === null ? null : readReceipt(data.receipt);
  return next;
}

function levelWeights(level) {
  const t = 1 - Math.exp(-(level - 1) / 16);
  return [5400 - 1500 * t, 2800 + 100 * t, 1250 + 750 * t, 450 + 450 * t, 100 + 200 * t];
}

function dropWeights(pack, level = 1, floor = 0) {
  return levelWeights(level).map((weight, index) => index >= floor && pack.buckets[index].length ? weight : 0);
}

function pityLeft(save) {
  const { pity } = save;
  return {
    sr: RULES.sr - pity.sr, ssr: RULES.ssr - pity.ssr,
    ur: (pity.seenUr ? RULES.repeatUr : RULES.firstUr) - pity.ur
  };
}

function pickCard(save, pack, requestedFloor, level, random) {
  const left = pityLeft(save);
  let floor = Math.min(requestedFloor, pack.topTier);
  if (left.ur <= 1 && pack.topTier >= 4) floor = 4;
  else if (left.ssr <= 1 && pack.topTier >= 3) floor = Math.max(floor, 3);
  else if (left.sr <= 1 && pack.topTier >= 2) floor = Math.max(floor, 2);
  const weights = dropWeights(pack, level, floor);
  let roll = random() * weights.reduce((total, weight) => total + weight, 0);
  const rarity = weights.findIndex(weight => (roll -= weight) < 0);
  const groups = pack.coverage?.[rarity];
  const choices = groups ? groups[Math.floor(random() * groups.length)] : pack.buckets[rarity];
  const card = choices[Math.floor(random() * choices.length)];
  const { pity } = save;
  if (rarity === 4) pity.seenUr = true;
  pity.ur = rarity === 4 ? 0 : Math.min(pity.ur + 1, (pity.seenUr ? RULES.repeatUr : RULES.firstUr) - 1);
  pity.ssr = rarity >= 3 ? 0 : Math.min(pity.ssr + 1, RULES.ssr - 1);
  pity.sr = rarity >= 2 ? 0 : Math.min(pity.sr + 1, RULES.sr - 1);
  return card;
}

function registerCard(save, card, time, foil) {
  const isNew = !save.collection[card.id];
  if (isNew) save.collection[card.id] = { count: 0, firstAt: time, favorite: false, foil: false };
  const entry = save.collection[card.id];
  entry.count++;
  entry.foil ||= foil;
  const silver = isNew ? 0 : SELL_BACK[card.rarity] + Number(foil) * 3;
  save.silver += silver;
  return { id: card.id, count: entry.count, silver, isNew, foil };
}

function incrementProgress(save, xp = 0) {
  const beforeLevel = currentLevel(save);
  const awards = [];
  for (const award of ACHIEVEMENTS) {
    if (!save.awards.includes(award.id) && award.count(save) >= award.goal) {
      save.awards.push(award.id);
      awards.push(award.id);
      xp += award.xp;
    }
  }
  save.xp += xp;
  const afterLevel = currentLevel(save);
  save.chests += afterLevel - beforeLevel;
  return { xp, awards, beforeLevel, afterLevel };
}

function addStock(save, key, amount) {
  if (!wrapFor(key) || inventorySize(save) + amount > RULES.maxStock) return false;
  if (!save.stock[save.selected]) save.selected = key;
  save.stock[key] = (save.stock[key] ?? 0) + amount;
  return true;
}

function marketRound(now) {
  return Math.floor(now / RULES.rotation);
}

function marketOffers(now) {
  const round = marketRound(now);
  const offers = CATEGORIES.map((category, index) => {
    const themed = THEME_PACKS.filter(pack => pack.categoryId === category.id);
    const pack = themed[(round + 3 * index) % themed.length];
    return wrapFor(`${pack.id}/${(round + index) % 4 === 0 ? "rare" : "field"}`);
  });
  const extra = THEME_PACKS.filter(pack => !offers.some(offer => offer.pack.id === pack.id));
  for (let index = 0; offers.length < 6 && index < extra.length; index++) {
    const pack = extra[(round * 3 + index) % extra.length];
    offers.push(wrapFor(`${pack.id}/${index === 0 ? "rare" : "field"}`));
  }
  return offers;
}

function marketOpen(save) {
  return currentLevel(save) >= RULES.unlock || inventorySize(save) === 0;
}

function canClaimOffer(save, key, now) {
  if (!marketOpen(save)) return false;
  if (key === BASE_KEY) return save.nextBase <= now;
  if (key === GOLD_KEY) return currentLevel(save) >= RULES.goldLevel && !save.goldClaimed;
  return marketOffers(now).some(offer => offer.key === key) &&
    (save.market.round !== marketRound(now) || !save.market.claimed.includes(key));
}

function claimOffer(save, key, now) {
  if (!canClaimOffer(save, key, now)) return null;
  const amount = key === BASE_KEY ? RULES.restock : 1;
  if (!addStock(save, key, amount)) return null;
  if (key === BASE_KEY) save.nextBase = now + RULES.baseCooldown;
  else if (key === GOLD_KEY) save.goldClaimed = true;
  else {
    const round = marketRound(now);
    if (save.market.round !== round) save.market = { round, claimed: [] };
    save.market.claimed.push(key);
  }
  save.marketClaims++;
  return { key, amount, ...incrementProgress(save) };
}

function openChest(save, random = Math.random) {
  if (!save.chests) return null;
  const level = currentLevel(save);
  const edition = save.chestsOpened % 3 === 2 || random() >= .69 ? "field" : "base";
  const key = edition === "base" ? BASE_KEY : `${THEME_PACKS[Math.floor(random() * THEME_PACKS.length)].id}/${level >= 6 && random() >= .7 ? "rare" : "field"}`;
  const amount = edition === "base" ? 3 : 1;
  if (!addStock(save, key, amount)) return null;
  save.chests--;
  save.chestsOpened++;
  return { key, amount, ...incrementProgress(save) };
}

function tradePrice(pack) {
  if (pack.id === "base") return 64;
  return [20, 29, 47, 64, 78][pack.topTier];
}

function buyRoll(save, pack) {
  if (!marketOpen(save) || pack.id === "gold") return null;
  const price = tradePrice(pack);
  const key = `${pack.id}/roll`;
  if (save.silver < price || !addStock(save, key, 1)) return null;
  save.silver -= price;
  return { key, amount: 1, price };
}

function quickPlan(save) {
  const lots = Object.entries(save.stock).filter(([key]) => ["base", "field", "rare"].includes(wrapFor(key).wrapId));
  const total = lots.reduce((value, [, count]) => value + count, 0);
  const canAfford = save.firstQuick || save.silver >= 20 ? total : Math.min(total, save.silver);
  const amount = Math.min(120, canAfford);
  const fee = save.firstQuick ? 0 : Math.min(20, amount);
  let remaining = amount;
  const plan = [];
  for (const [key, count] of lots) {
    const allocated = Math.min(count, remaining);
    if (allocated) plan.push([key, allocated]);
    remaining -= allocated;
  }
  return { total, amount, fee, plan };
}

function recordReceipt(save, data) {
  const receipt = { id: ++save.sequence, ...data };
  save.history.unshift(receipt);
  save.history.length = Math.min(RULES.historyLimit, save.history.length);
  save.receipt = receipt;
  return receipt;
}

function openInventory(save, key, quick = false, random = Math.random, time = Date.now()) {
  if (save.receipt) return { prior: true, receipt: save.receipt };
  const plan = quick ? quickPlan(save) : { amount: save.stock[key] ? 1 : 0, fee: 0, plan: [[key, 1]] };
  if (!plan.amount) return null;
  save.silver -= plan.fee;
  if (quick) save.firstQuick = false;
  const entries = [];
  let xp = 0;
  const level = currentLevel(save);
  for (const [stockKey, count] of plan.plan) {
    const offer = wrapFor(stockKey);
    save.stock[stockKey] -= count;
    if (!save.stock[stockKey]) delete save.stock[stockKey];
    if (offer.wrapId === "roll") save.tenOpened += count;
    xp += offer.wrap.xp * count;
    for (let packIndex = 0; packIndex < count; packIndex++) {
      const floor = Math.min(offer.wrap.min, offer.pack.topTier);
      let floorSeen = false;
      for (let index = 0; index < offer.size; index++) {
        const card = pickCard(save, offer.pack, index === offer.size - 1 && !floorSeen ? floor : 0, level, random);
        floorSeen ||= card.rarity >= floor;
        const foil = card.rarity === 4 || (card.rarity >= 2 && random() >= .93);
        entries.push(registerCard(save, card, time, foil));
      }
    }
  }
  save.openedPacks += plan.amount;
  save.openedCards += entries.length;
  const receipt = recordReceipt(save, {
    mode: quick ? "quick" : "single", key: quick ? plan.plan[0][0] : key, time, entries, physical: plan.amount,
    silver: entries.reduce((sum, entry) => sum + entry.silver, 0), fee: plan.fee, ...incrementProgress(save, xp)
  });
  return { prior: false, receipt };
}

function buyCard(save, id, now) {
  const card = CARD_BY_ID.get(id);
  if (!marketOpen(save) || !card || save.collection[id] || save.receipt || save.silver < SINGLE_COST[card.rarity]) return null;
  const fee = SINGLE_COST[card.rarity];
  save.silver -= fee;
  const entry = registerCard(save, card, now, false);
  return recordReceipt(save, {
    mode: "exchange", key: BASE_KEY, physical: 0, time: now, entries: [entry], silver: 0, fee, ...incrementProgress(save)
  });
}

function rateExposure(mission, settings, camera, subject) {
  const checks = Object.entries(EXPOSURES).map(([key, parameter], index) => {
    const selected = settings[key];
    const [min, max] = mission.goals[key];
    const distance = Math.max(0, min - selected, selected - max);
    const multiplier = [1, 0.55, 0.22][distance] ?? 0;
    return {
      key, title: parameter.title, value: parameter.values[selected],
      score: Math.round(parameter.points * multiplier), maximum: parameter.points,
      tip: distance === 0 ? "符合本次委托" : mission.clues[index]
    };
  });
  const gearBonus = camera ? Math.round(camera.stats[mission.cameraStat] * .13) : 0;
  const subjectBonus = subject ? 5 + subject.rarity : 0;
  const score = Math.min(100, 12 + gearBonus + subjectBonus + checks.reduce((total, check) => total + check.score, 0));
  return { score, checks, gearBonus, subjectBonus };
}

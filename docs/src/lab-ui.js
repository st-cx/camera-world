"use strict";

const $ = id => document.getElementById(id);
const svg = name => `<svg class="icon" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
const modal = $("lab-dialog");
const stage = $("stage-view");
const formatInt = new Intl.NumberFormat("zh-CN");
const stamp = new Intl.DateTimeFormat("zh-CN", { dateStyle: "medium", timeStyle: "short" });
const SCREEN = ["station", "market", "collection", "shoot", "achievements"];
const PAGE_SIZE = 24;
const PHOTO_BANKS = new Map();
const SEARCH_TERMS = new Map();
let diskAccessible = true;
let save = localRead() ?? freshSave();
let changeQueue = Promise.resolve();
let currentScreen = "station";
let marketMinute = 0;
let refreshedRound = marketRound(Date.now());
let refreshedBase = false;
let busyOpening = false;
let busyChest = false;
let stageVersion = 0;
let reveal = { id: 0, index: 0, overview: false, page: 0 };
let binder = { category: "all", rarity: "all", pack: "", order: "", page: 0 };
let filePreview = null;
let modalGeneration = 0;

function encode(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

function localRead() {
  try {
    const raw = localStorage.getItem(SAVE_KEY) ?? localStorage.getItem(LEGACY_SAVE_KEY);
    if (raw) return readSave(JSON.parse(raw));
  } catch (error) {
    if (error.name === "SecurityError") diskAccessible = false;
  }
  return null;
}

function transaction(change) {
  const apply = () => {
    const current = diskAccessible ? localRead() ?? save : save;
    const draft = structuredClone(current);
    const output = change(draft);
    if (output === null) {
      save = current;
      updateHeader();
      return null;
    }
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(draft));
      diskAccessible = true;
    } catch {
      diskAccessible = false;
    }
    save = draft;
    updateHeader();
    return output;
  };
  const job = changeQueue.then(async () => {
    if (!navigator.locks) return apply();
    try {
      return await navigator.locks.request(SAVE_KEY, apply);
    } catch (error) {
      if (error.name !== "SecurityError" && error.name !== "NotSupportedError") throw error;
      return apply();
    }
  });
  changeQueue = job.catch(() => {});
  return job;
}

function photoSource(id) {
  const photo = ART[id];
  if (photo.src) return photo.src;
  const bank = photo.bank;
  const cached = PHOTO_BANKS.get(bank);
  const block = cached ?? JSON.parse($(`photo-bank-${bank}`).textContent);
  PHOTO_BANKS.delete(bank);
  PHOTO_BANKS.set(bank, block);
  if (PHOTO_BANKS.size > 10) PHOTO_BANKS.delete(PHOTO_BANKS.keys().next().value);
  return `data:image/webp;base64,${block[id]}`;
}

function artPhoto(id, className = "", lazy = false) {
  return `<img alt="" decoding="async" ${lazy ? 'loading="lazy"' : ""} class="${className}" src="${photoSource(id)}">`;
}

const rarityClass = card => `tier-${RARITIES[card.rarity].code.toLowerCase()}`;
const rarityMark = card => `<span class="tier-mark ${rarityClass(card)}" title="${RARITIES[card.rarity].label}">${RARITIES[card.rarity].code}</span>`;

function notify(message, label = "") {
  const toast = document.createElement("div");
  toast.className = "toast";
  if (label) {
    const title = document.createElement("b");
    title.textContent = label;
    toast.append(title);
  }
  toast.append(document.createTextNode(message));
  $("toasts").replaceChildren(toast);
  setTimeout(() => toast.remove(), 2700);
}

function levelNotice(result) {
  if (!result) return;
  const gained = result.afterLevel - result.beforeLevel;
  if (gained > 0) {
    notify(`摄影等级升至 ${result.afterLevel}，宝箱 +${gained}`, "升级");
  } else if (result.awards.length) {
    const first = ACHIEVEMENTS.find(award => award.id === result.awards[0]);
    notify(result.awards.length === 1 ? first.title : `${first.title}等 ${result.awards.length} 个奖杯`, "新奖杯");
  }
}

function money(value) {
  return formatInt.format(value);
}

function clockText(until) {
  const seconds = Math.max(0, Math.ceil((until - Date.now()) / 1000));
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

function updateHeader() {
  $("account-silver").textContent = money(save.silver);
  $("chest-count").hidden = !save.chests;
  $("chest-count").textContent = Math.min(save.chests, 99);
  document.querySelector("[data-chest]").setAttribute("aria-label", `升级宝箱 ${save.chests} 个`);
  const sound = document.querySelector("[data-sound]");
  sound.innerHTML = svg(save.sound ? "sound" : "muted");
  sound.setAttribute("aria-pressed", String(save.sound));
  sound.setAttribute("aria-label", save.sound ? "关闭音效" : "开启音效");
  const now = Date.now();
  const keys = [BASE_KEY, GOLD_KEY, ...marketOffers(now).map(offer => offer.key)];
  const count = keys.filter(key => canClaimOffer(save, key, now)).length;
  $("market-badge").hidden = !count;
  $("market-badge").textContent = count;
}

function packArt(offer, full = false) {
  const { pack, wrap, wrapId, title, size } = offer;
  const edition = wrapId === "base" ? "综合卡池" : wrap.label;
  const artwork = pack.id === "base" && full ? "hero" : pack.cover;
  if (!full) return `<span class="foil-mini pack-${pack.categoryId} edition-${wrapId}" aria-hidden="true">
    ${artPhoto(artwork)}<i></i><strong>${svg(CATEGORY_BY_ID.get(pack.categoryId).icon)}</strong></span>`;
  return `<div class="pack-rig pack-${pack.categoryId} edition-${wrapId}" data-phase="ready">
    <div class="pack-undershadow"></div>
    <div class="rising-card" aria-hidden="true">${svg("lens")}<i></i><i></i><i></i><i></i></div>
    <button class="foil-action" type="button" data-tear="${offer.key}" aria-label="撕开${title}，也可以点击">
      <span class="foil-shell">
        <span class="pack-stamp">${edition}<span>${size} 张</span></span>
        <span class="foil-photo">${artPhoto(artwork)}<i></i></span>
        <span class="foil-name">${title}</span>
        <span class="foil-ranks">${RARITIES.map((_, index) => pack.buckets[index].length ? rarityMark({ rarity: index }) : "").join("")}</span>
        <span class="foil-glare"></span>
      </span>
      <span class="foil-top"><b></b></span><span class="foil-bottom"></span>
      <span class="seam"><span></span><i>${svg("cut")}</i></span>
    </button>
  </div>`;
}

function renderStationSide() {
  const level = currentLevel(save);
  const next = goalAt(level + 1);
  const previous = goalAt(level);
  const left = pityLeft(save);
  $("station-left").innerHTML = `<div class="console-panel profile-panel">
    <span class="overline">摄影等级</span>
    <span class="level-number number">Lv. ${level}</span>
    <progress value="${save.xp - previous}" max="${next - previous}" aria-label="下一级经验"></progress>
    <span class="quiet">经验 ${save.xp - previous} / ${next - previous}</span>
    <button class="mini-control" type="button" data-chest>${svg("box")}升级宝箱<span class="number">${save.chests}</span></button>
    </div>
    <div class="console-panel pity-panel">
    <span class="overline">跨包保底</span>
    ${[["SR+", "sr", RULES.sr], ["SSR+", "ssr", RULES.ssr], ["UR", "ur", save.pity.seenUr ? RULES.repeatUr : RULES.firstUr]].map(([label, key, limit]) =>
      `<div class="pity-meter"><span>${label}</span><progress value="${limit - left[key]}" max="${limit}" aria-label="${label}保底"></progress><b class="number">${left[key]}</b></div>`).join("")}
    <small class="quiet">数字为还差张数</small>
    </div>`;

  $("station-right").innerHTML = `<div class="console-panel load-panel"><span class="overline">仓内卡包</span>
    <span class="count-number number">${money(inventorySize(save))}</span>
    <span class="quiet">已拆 ${money(save.openedPacks)} 包 · ${money(save.openedCards)} 张</span>
    <button class="mini-control" type="button" data-route="market">${svg("market")}去市场领包</button></div>
    <div class="console-panel archive-panel"><span class="overline">取景图鉴</span>
    <span class="count-number number">${money(Object.keys(save.collection).length)}<small> / ${money(CARDS.length)}</small></span>
    <span class="quiet">已收录的卡片</span>
    <button class="mini-control" type="button" data-history>${svg("history")}冲印记录</button></div>`;
}

function renderTray() {
  const current = currentWrap(save);
  const order = Object.entries(save.stock).sort(([a], [b]) => Number(b === current.key) - Number(a === current.key));
  $("tray").innerHTML = `<div class="tray-head"><strong>我的卡包</strong><span class="number">${inventorySize(save)} 包</span></div>
    <div class="tray-scroll">${order.length ? order.map(([key, count]) => {
      const pack = wrapFor(key);
      return `<button type="button" class="tray-item" data-select-wrap="${key}" aria-pressed="${key === current.key}">
          ${packArt(pack)}<span>${pack.title}</span><b class="number">×${count}</b></button>`;
    }).join("") : `<button class="empty-pack" type="button" data-route="market">${svg("plus")}领一个新卡包</button>`}</div>`;
}

function renderIdleStage() {
  const offer = currentWrap(save);
  const count = save.stock[offer.key] ?? 0;
  const plan = quickPlan(save);
  $("lighttable").dataset.scene = "idle";
  $("lighttable").dataset.theme = offer.pack.id === "base" ? "base" : offer.pack.categoryId;
  stage.innerHTML = count ? `
    <div class="packet-space">${packArt(offer, true)}
      <div class="pack-count number"><span>${svg("stack")}</span>×${count}</div>
    </div>
    <div class="stage-actions">
      <button class="button primary" type="button" data-tear="${offer.key}">${svg("cut")}撕开一包</button>
      ${plan.total > 1 ? `<button class="button ghost" type="button" data-quick>${svg("stack")}全开</button>` : ""}
    </div>
    <p class="stage-hint">向右拖封条，也可以点击卡包</p>` : `
    <div class="empty-stage"><div class="empty-silhouette">${svg("pack")}</div><h2>卡包刚好拆完</h2>
    <p>市场有免费的基础包和轮换的主题包。</p>
    <button class="button primary" type="button" data-route="market">${svg("market")}去市场领包</button></div>`;
}

function renderStation() {
  renderStationSide();
  renderTray();
  if (busyOpening) return;
  if (save.receipt) renderReceipt(false);
  else renderIdleStage();
}

function cardScore(card) {
  return Math.round(card.stats.reduce((sum, value) => sum + value, 0) / card.stats.length);
}

function rankWithin(card) {
  const pool = CATEGORY_BY_ID.get(card.categoryId).cards;
  const score = cardScore(card);
  return `${1 + pool.filter(item => cardScore(item) > score).length} / ${pool.length}`;
}

function cardIntro(card) {
  return card.summary ?? card.description;
}

function contactCard(entry, reel = false) {
  const card = CARD_BY_ID.get(entry.id);
  const category = CATEGORY_BY_ID.get(card.categoryId);
  return `<article class="contact-card ${rarityClass(card)} ${entry.foil ? "hologram" : ""} ${reel ? "card-enter" : ""}">
    <header><span class="number">${card.id}</span><span>${category.name}</span>${rarityMark(card)}</header>
    <div class="contact-photo">${artPhoto(card.id)}<i class="card-prism"></i></div>
    <div class="contact-copy">
      <div class="contact-title"><div><h2>${encode(card.title)}</h2>${card.english !== card.title ? `<span class="contact-original">${encode(card.english)}</span>` : ""}</div>
      <div class="contact-score"><b class="number">${cardScore(card)}</b><small>图鉴分</small></div></div>
      <div class="contact-observation"><span>卡片介绍</span><p class="contact-note">${encode(cardIntro(card))}</p></div>
      <div class="contact-tags">
        <span>${entry.isNew ? "初次显影" : `重复 ×${money(entry.count)} · 银盐 +${entry.silver}`}</span>
        ${entry.foil ? "<span>幻彩底片</span>" : ""}
      </div>
    </div>
    <button class="square-button card-heart" type="button" data-favorite="${card.id}" aria-label="${save.collection[card.id]?.favorite ? "取消收藏" : "收藏这张卡"}" aria-pressed="${!!save.collection[card.id]?.favorite}">${svg("heart")}</button>
  </article>`;
}

function toneFor(card) {
  return card.rarity === 4 ? "ur" : card.rarity === 3 ? "ssr" : "reveal";
}

function renderReceipt(animate = true) {
  const receipt = save.receipt;
  if (!receipt) return;
  if (reveal.id !== receipt.id) reveal = { id: receipt.id, index: 0, overview: receipt.mode === "quick", page: 0 };
  const count = receipt.entries.length;
  $("lighttable").dataset.scene = reveal.overview ? "overview" : "result";
  $("lighttable").dataset.theme = wrapFor(receipt.key).pack.categoryId;
  if (reveal.overview) {
    const sorted = [...receipt.entries].sort((a, b) => CARD_BY_ID.get(b.id).rarity - CARD_BY_ID.get(a.id).rarity);
    const pages = Math.ceil(sorted.length / 15);
    stage.innerHTML = `<section class="receipt-overview">
      <header><div><h2>${receipt.mode === "quick" ? "全开结果" : "整包显影"}</h2>
      <p>${receipt.physical} 包 · ${count} 张 · 新收录 ${sorted.filter(entry => entry.isNew).length} 张</p></div>
      <div class="receipt-wallet">${svg("stars")}银盐 +${receipt.silver}${receipt.fee ? ` · 花费 ${receipt.fee}` : ""}</div></header>
      <div class="results-board">${sorted.slice(reveal.page * 15, (reveal.page + 1) * 15).map(entry => {
        const card = CARD_BY_ID.get(entry.id);
        return `<button class="proof-tile ${rarityClass(card)}" type="button" data-card="${entry.id}">
          ${artPhoto(card.id)}${rarityMark(card)}<b>${encode(card.title)}</b><small class="proof-intro">${encode(cardIntro(card))}</small>
          ${entry.isNew ? "<small class='proof-new'>新收录</small>" : ""}</button>`;
      }).join("")}</div>
      <div class="overview-actions">${pages > 1 ? `<button type="button" class="button ghost" data-receipt-page="${Math.max(0, reveal.page - 1)}" ${reveal.page === 0 ? "disabled" : ""}>上页</button>
      <span class="number">${reveal.page + 1} / ${pages}</span><button type="button" class="button ghost" data-receipt-page="${reveal.page + 1}" ${reveal.page + 1 >= pages ? "disabled" : ""}>下页</button>` : ""}
      <button type="button" class="button primary" data-finish>收起结果</button></div>
    </section>`;
    if (animate) {
      const [best] = sorted;
      const tier = CARD_BY_ID.get(best.id).rarity;
      burst(tier);
      playSound(toneFor(CARD_BY_ID.get(best.id)), save.sound);
    }
    return;
  }
  const entry = receipt.entries[reveal.index];
  const card = CARD_BY_ID.get(entry.id);
  const done = reveal.index + 1 === count;
  const heading = receipt.mode === "exchange" ? "兑换底片" : wrapFor(receipt.key).title;
  stage.innerHTML = `<div class="card-reveal ${rarityClass(card)}">
    <div class="reveal-spot"></div>
    <div class="reveal-label"><span>${heading}</span><span class="number">${reveal.index + 1} / ${count}</span></div>
    <div class="contact-deck ${count > 1 && !done ? "has-stack" : ""}">${contactCard(entry, animate)}</div>
    <div class="stage-actions result-actions">
      <button type="button" class="button ghost" data-card="${card.id}">查看档案</button>
      ${!done ? `<button type="button" class="button primary" data-next-card>下一张</button>` :
        count > 1 ? `<button type="button" class="button primary" data-overview>整包总览</button>` :
          `<button type="button" class="button primary" data-finish>${inventorySize(save) ? "下一包" : "收起底片"}</button>`}
      ${!done ? `<button type="button" class="light-button" data-overview>全显影</button>` : ""}
    </div>
    <p class="stage-hint">${receipt.afterLevel > receipt.beforeLevel ? `升至 ${receipt.afterLevel} 级 · 升级宝箱 +${receipt.afterLevel - receipt.beforeLevel}` : `本次经验 +${receipt.xp} · 银盐 +${receipt.silver}`}</p>
  </div>`;
  if (animate) {
    burst(card.rarity);
    playSound(toneFor(card), save.sound);
  }
}

async function launchFromStage(button, quick = false) {
  if (busyOpening || currentScreen !== "station") return;
  busyOpening = true;
  const token = ++stageVersion;
  const rig = stage.querySelector(".pack-rig");
  try {
    if (rig) {
      rig.dataset.phase = "breaking";
      rig.querySelector("[data-tear]").disabled = true;
    }
    if (modal.open) modal.close();
    $("lighttable").dataset.scene = "opening";
    playSound("tear", save.sound);
    const outcome = await transaction(draft => openInventory(draft, button?.dataset.tear ?? BASE_KEY, quick));
    if (!outcome) {
      renderIdleStage();
      if (quick) notify("全开需要足够的银盐，可以逐包手撕。");
      return;
    }
    if (!rig) stage.innerHTML = `<div class="batch-loading">${svg("lens")}正在冲印这一叠底片</div>`;
    burst(0, "seam");
    if (!outcome.prior) await motionPause(680);
    if (currentScreen === "station" && token === stageVersion) {
      renderStationSide();
      renderTray();
      renderReceipt(!outcome.prior);
      levelNotice(outcome.receipt);
      stage.querySelector("[data-next-card], [data-finish]")?.focus({ preventScroll: true });
    }
  } finally {
    busyOpening = false;
    if (currentScreen === "station" && token !== stageVersion) renderStation();
  }
}

async function finishReceipt() {
  const id = save.receipt?.id;
  await transaction(next => {
    if (next.receipt?.id === id) next.receipt = null;
  });
  reveal = { id: 0, index: 0, overview: false, page: 0 };
  renderStation();
  stage.querySelector(".stage-actions .primary, .empty-stage .primary")?.focus({ preventScroll: true });
}

function marketPack(offer, amount, claimable, reason, featured = false) {
  const rarity = RARITIES[offer.pack.topTier].code;
  return `<article class="market-pack pack-${offer.pack.categoryId} ${featured ? "market-featured" : ""} edition-${offer.wrapId}">
    <div class="market-art">${packArt(offer)}<span class="pack-orbit"></span></div>
    <div class="market-copy"><h2>${offer.title}${amount > 1 ? ` <span class="number">×${amount}</span>` : ""}</h2>
    <p>${offer.key === BASE_KEY ? "每包 1 张 · 全主题卡池" : `${offer.size} 张 / 包 · 最高 ${rarity}`}</p>
    <div class="market-controls"><button class="button ${claimable ? "primary" : "ghost"}" type="button" data-claim="${offer.key}" ${claimable ? "" : "disabled"}>${claimable ? "免费领取" : reason}</button>
    <button class="icon-only light-button" type="button" data-odds="${offer.key}" aria-label="查看${offer.title}卡池">${svg("info")}</button></div></div>
  </article>`;
}

function renderMarket() {
  const now = Date.now();
  const round = marketRound(now);
  marketMinute = round;
  const open = marketOpen(save);
  $("market-stock").textContent = `我的卡包 ${inventorySize(save)} 包`;
  if (!open) {
    $("market-view").innerHTML = `<div class="locked-market">${svg("lock")}<h2>市场将在 ${RULES.unlock} 级开放</h2>
      <p>在拆包台开出新卡、收获奖杯，就能积累经验。</p>
      <button class="button primary" type="button" data-route="station">回拆包台</button></div>`;
    return;
  }
  const canBase = canClaimOffer(save, BASE_KEY, now);
  const canGold = canClaimOffer(save, GOLD_KEY, now);
  $("market-view").innerHTML = `<div class="featured-stock">
    ${marketPack(wrapFor(BASE_KEY), RULES.restock, canBase, `补货 ${clockText(save.nextBase)}`, true)}
    ${marketPack(wrapFor(GOLD_KEY), 1, canGold, save.goldClaimed ? "已领等级赠包" : `达到 Lv. ${RULES.goldLevel}`, true)}
    </div>
    <div class="subheading"><h2>轮换货架</h2><span class="countdown"><i></i><span>换架</span><b id="market-timer" class="number">${clockText((round + 1) * RULES.rotation)}</b></span></div>
    <div class="market-grid">${marketOffers(now).map(offer => marketPack(offer, 1, canClaimOffer(save, offer.key, now), "已入库")).join("")}</div>
    <div class="subheading"><h2>银盐兑换</h2><span class="quiet">重复卡会返还银盐</span></div>
    <div class="trade-grid">
      <article><div>${svg("stack")}<h3>全主题十连</h3><p>十张底片 · 至少一张 SSR 或以上</p></div>
      <button class="button ghost" type="button" data-confirm-roll="base">${tradePrice(PACK_BY_ID.get("base"))} 银盐</button></article>
      <article><div>${svg("film")}<h3>自选主题十连</h3><p>指定相机品牌、鸟种或机型</p></div>
      <button class="button ghost" type="button" data-trade="roll">选卡包</button></article>
      <article><div>${svg("image")}<h3>指定补图鉴</h3><p>从待收录的底片中挑一张</p></div>
      <button class="button ghost" type="button" data-trade="card">选卡片</button></article>
    </div>`;
}

function optionGroup(items, chosen, field) {
  return items.map(([value, title]) => `<button type="button" class="filter-button" data-${field}="${value}" aria-pressed="${value === chosen}">${title}</button>`).join("");
}

function searchWord(text) {
  return String(text ?? "").normalize("NFKD").toLowerCase().replace(/[\p{M}\p{P}\p{Z}\p{S}]/gu, "");
}

function queryWords(query) {
  return query.trim().split(/\s+/).map(searchWord).filter(Boolean);
}

function matchesCard(card, terms) {
  if (!terms.length) return true;
  if (!SEARCH_TERMS.has(card.id)) {
    SEARCH_TERMS.set(card.id, [card.title, card.english, card.scientific, card.id, card.traits, card.order, card.family,
      ...(card.tags ?? []), ...(card.aliases ?? []), ...(card.facts ?? []).map(([, value]) => value)]
      .filter(Boolean).map(searchWord).join("|"));
  }
  const words = SEARCH_TERMS.get(card.id);
  return terms.every(term => words.includes(term));
}

function binderControls(pack) {
  const selector = $("binder-pool");
  const scope = binder.category;
  if (selector.dataset.scope !== scope) {
    const categories = scope === "all" ? CATEGORIES : [CATEGORY_BY_ID.get(scope)];
    selector.innerHTML = `<option value="">全部卡池</option>${
      scope === "all" ? [PACK_BY_ID.get("base"), PACK_BY_ID.get("gold")].map(pool =>
        `<option value="${pool.id}">${pool.title} · ${money(pool.cards.length)}</option>`).join("") : ""
    }${categories.map(category => `<optgroup label="${category.name}">${THEME_PACKS.filter(pool => pool.categoryId === category.id)
      .map(pool => `<option value="${pool.id}">${pool.title} · ${money(pool.cards.length)}</option>`).join("")}</optgroup>`).join("")}`;
    selector.dataset.scope = scope;
  }
  selector.value = binder.pack;
  const order = $("binder-order");
  const show = scope === "birds" || pack?.categoryId === "birds";
  $("binder-order-field").hidden = !show;
  if (!show) return;
  const fingerprint = pack?.id ?? scope;
  if (order.dataset.scope !== fingerprint) {
    const groups = new Map();
    for (const card of pack?.cards ?? CATEGORY_BY_ID.get("birds").cards) {
      if (!card.order) continue;
      if (!groups.has(card.order)) groups.set(card.order, { label: card.tags?.[0] ?? card.order, size: 0 });
      groups.get(card.order).size++;
    }
    order.innerHTML = `<option value="">所有鸟目</option>${[...groups.entries()].sort((a, b) => b[1].size - a[1].size)
      .map(([id, info]) => `<option value="${encode(id)}">${encode(info.label)} · ${money(info.size)}</option>`).join("")}`;
    order.dataset.scope = fingerprint;
  }
  order.value = binder.order;
}

function renderBinder() {
  const entries = Object.values(save.collection);
  const unique = entries.length;
  const favorites = entries.filter(entry => entry.favorite).length;
  const foilCount = entries.filter(entry => entry.foil).length;
  $("binder-meta").textContent = `总图鉴 ${money(CARDS.length)} 张 · 已收录 ${money(unique)} 张 · 收藏 ${money(favorites)} 张 · 幻彩 ${money(foilCount)} 张`;
  const fraction = unique * 100 / CARDS.length;
  $("binder-meter").innerHTML = `<progress max="${CARDS.length}" value="${unique}" aria-label="全图鉴收录进度"></progress><b class="number">${unique && fraction < .1 ? "&lt;0.1" : fraction.toFixed(1)}%</b>`;
  $("binder-categories").innerHTML = optionGroup([["all", "总图鉴"], ...CATEGORIES.map(category => [category.id, `${svg(category.icon)} ${category.name} <small>${money(category.cards.length)}</small>`])], binder.category, "filter-category");
  $("binder-rarities").innerHTML = optionGroup([["all", "所有稀有度"], ...RARITIES.map((rarity, index) => [rarity.code, rarityMark({ rarity: index })])], binder.rarity, "filter-rarity");
  const terms = queryWords($("binder-search").value);
  const state = $("binder-state").value;
  const sorting = $("binder-sort").value;
  const pack = binder.pack ? PACK_BY_ID.get(binder.pack) : null;
  binderControls(pack);
  const pool = pack?.cards ?? (binder.category === "all" ? CARDS : CATEGORY_BY_ID.get(binder.category).cards);
  const filtered = pool.filter(card => {
    const entry = save.collection[card.id];
    return (!binder.order || card.order === binder.order) &&
      (binder.rarity === "all" || binder.rarity === RARITIES[card.rarity].code) &&
      (state === "all" || state === "owned" && entry || state === "missing" && !entry || state === "favorite" && entry?.favorite || state === "foil" && entry?.foil) &&
      matchesCard(card, terms);
  });
  if (sorting === "recent") filtered.sort((a, b) => (save.collection[b.id]?.firstAt ?? 0) - (save.collection[a.id]?.firstAt ?? 0));
  if (sorting === "rare") filtered.sort((a, b) => b.rarity - a.rarity);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  binder.page = Math.max(0, Math.min(binder.page, pages - 1));
  $("binder-caption").innerHTML = `${pack ? `${pack.title} · ` : ""}${money(filtered.length)} 张卡片${
    pages > 1 ? ` · 当前显示 ${money(binder.page * PAGE_SIZE + 1)}–${money(Math.min(filtered.length, (binder.page + 1) * PAGE_SIZE))} 张` : ""
  }${pack ? ' <button class="light-button" type="button" data-clear-binder>清除卡池</button>' : ""}`;
  $("binder-grid").innerHTML = filtered.length ? filtered.slice(binder.page * PAGE_SIZE, (binder.page + 1) * PAGE_SIZE).map(card => {
    const entry = save.collection[card.id];
    return `<button class="binder-card ${rarityClass(card)} ${entry?.foil ? "hologram" : ""} ${entry ? "" : "unprinted"}" type="button" data-card="${card.id}">
      <span class="binder-photo">${artPhoto(card.id, "", true)}${rarityMark(card)}
      <span class="binder-count">${entry?.favorite ? svg("heart") : ""}${entry ? `×${money(entry.count)}` : svg("lock")}</span></span>
      <span class="binder-label"><strong>${encode(card.title)}</strong><span>${entry?.foil ? "幻彩底片 · " : entry ? "" : "待收录 · "}${encode(card.scientific ?? card.traits ?? card.english)}</span></span></button>`;
  }).join("") : `<div class="binder-empty">${svg("image")}<p>${!unique && state === "owned" ? "第一次显影后，底片会收录到这里。" : "这个筛选范围暂无底片。"}</p>${!unique && state === "owned" ? '<button class="button ghost" type="button" data-route="station">去撕第一包</button>' : ""}</div>`;
  const previous = `<button type="button" class="button ghost" data-binder-page="${binder.page - 1}" ${binder.page === 0 ? "disabled" : ""}>上一页</button>`;
  const next = `<button type="button" class="button ghost" data-binder-page="${binder.page + 1}" ${binder.page + 1 >= pages ? "disabled" : ""}>下一页</button>`;
  $("binder-pager").innerHTML = pages > 1 ? `${previous}
    <form id="binder-jump" class="page-jump"><input type="number" name="page" value="${binder.page + 1}" min="1" max="${pages}" required aria-label="跳转页码">
    <span class="number">/ ${money(pages)}</span><button type="submit" class="light-button">跳转</button></form>${next}` : "";
  $("binder-pager-bottom").innerHTML = pages > 1 ? `${previous}<span class="number">${money(binder.page + 1)} / ${money(pages)}</span>${next}` : "";
}

function renderShoot() {
  $("shoot-grid").innerHTML = MISSIONS.map(mission => `<button class="mission-card" type="button" data-mission="${mission.id}">
    ${artPhoto(mission.cover, "", true)}<span class="mission-copy"><strong>${mission.title}</strong>
    <span>${mission.text}</span>${save.missions[mission.id] === undefined ? "" : `<b class="number">最高 ${save.missions[mission.id]} 分</b>`}</span></button>`).join("");
}

function renderAwards() {
  $("award-meta").textContent = `已获得 ${save.awards.length} / ${ACHIEVEMENTS.length} 座 · 达成时自动加经验`;
  $("award-grid").innerHTML = ACHIEVEMENTS.map(award => {
    const count = Math.min(award.goal, award.count(save));
    return `<article class="award ${save.awards.includes(award.id) ? "earned" : ""}">
      <span class="award-icon">${svg(award.icon)}</span><div><h2>${award.title}</h2><p>${award.detail}</p>
      <progress max="${award.goal}" value="${count}" aria-label="${award.title}进度"></progress><small class="number">${count} / ${award.goal} · 经验 +${award.xp}</small></div></article>`;
  }).join("");
}

function renderCurrent() {
  updateHeader();
  if (currentScreen === "station") renderStation();
  if (currentScreen === "market") renderMarket();
  if (currentScreen === "collection") renderBinder();
  if (currentScreen === "shoot") renderShoot();
  if (currentScreen === "achievements") renderAwards();
}

function navigate() {
  const name = location.hash.slice(1);
  const requested = SCREEN.includes(name) ? name : "station";
  if (requested !== currentScreen) {
    stageVersion++;
    window.scrollTo(0, 0);
  }
  currentScreen = requested;
  for (const panel of document.querySelectorAll("[data-screen]")) panel.hidden = panel.dataset.screen !== currentScreen;
  for (const link of document.querySelectorAll("[data-nav]")) {
    if (link.dataset.nav === currentScreen) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  renderCurrent();
}

function go(screen) {
  if (modal.open) modal.close();
  if (location.hash !== `#${screen}`) location.hash = screen;
  else navigate();
}

function panel(title, html, mode = "") {
  modalGeneration++;
  modal.dataset.mode = mode;
  $("modal-body").innerHTML = `<div class="dialog-head"><h2 id="modal-title">${title}</h2>
    <button type="button" class="square-button" data-close aria-label="关闭">${svg("close")}</button></div><div class="dialog-content">${html}</div>`;
  if (!modal.open) modal.showModal();
  $("modal-body").querySelector("[data-close]").focus({ preventScroll: true });
  modal.scrollTop = 0;
}

function showOdds(key = currentWrap(save).key) {
  const offer = wrapFor(key);
  if (!offer) return;
  const weights = dropWeights(offer.pack, currentLevel(save));
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  const progress = pityLeft(save);
  const minTier = Math.min(offer.wrap.min, offer.pack.topTier);
  panel(`${offer.title} · 卡池`, `<table class="odds-table"><thead><tr><th scope="col">稀有度</th><th scope="col">种数</th><th scope="col">基础几率</th></tr></thead>
    <tbody>${RARITIES.map((rarity, index) => `<tr><th scope="row">${rarityMark({ rarity: index })} ${rarity.label}</th>
      <td class="number">${offer.pack.buckets[index].length}</td><td class="number">${(weights[index] / total * 100).toFixed(2)}%</td></tr>`).join("")}</tbody></table>
    <p>当前 Lv. ${currentLevel(save)}。提高摄影等级会增加高稀有度的基础几率。${offer.pack.coverage ? "确定稀有度后，在该稀有度有卡的主题中等概率选择一个。" : ""}</p>
    <p>${minTier ? `本包至少 1 张 ${RARITIES[minTier].code} 或以上。` : ""}保底跨包累计，遇到卡池没有对应稀有度时延后兑现。</p>
    <div class="dialog-facts"><span>SR+ 还差 <b>${progress.sr}</b></span><span>SSR+ 还差 <b>${progress.ssr}</b></span><span>UR 还差 <b>${progress.ur}</b></span></div>
    <button type="button" class="button ghost" data-view-pool="${offer.pack.id}">${svg("image")}查看完整卡池</button>`);
}

function showQuick() {
  const plan = quickPlan(save);
  panel("成叠冲印", `<p>把手中的基础包、主题包和珍选包批量显影。十连包与等级赠包会留在卡包架上。</p>
    <div class="dialog-facts"><span>可冲印 <b>${plan.total} 包</b></span><span>这次 <b>${plan.amount} 包</b></span><span>花费 <b>${plan.fee ? `${plan.fee} 银盐` : "免费"}</b></span></div>
    <p>${save.firstQuick ? "首次全开免费。" : "每包 1 银盐，一次至多收 20 银盐。"}</p>
    <button type="button" class="button primary" data-quick-confirm ${plan.amount ? "" : "disabled"}>开始冲印 ${plan.amount} 包</button>`);
}

function showChest(opened = null) {
  panel("升级宝箱", `<div class="chest-case ${opened ? "case-open" : ""}" aria-hidden="true">
    <i class="case-light"></i><i class="case-lid"></i><i class="case-base"></i><i class="case-latch">${svg("lens")}</i>
    ${opened ? packArt(wrapFor(opened.key)) : ""}</div>
    ${opened ? `<p class="chest-result">已入库 · ${wrapFor(opened.key).title} ×${opened.amount}</p>` :
      `<p>${save.chests ? `有 ${save.chests} 只待开启。每升一级可获得一只。` : "每升一级会在这里留下一只宝箱。"}</p>`}
    <div class="inline-actions"><button type="button" class="button primary" data-open-chest ${save.chests ? "" : "disabled"}>${opened ? "再开一只" : `开启宝箱 · ${save.chests}`}</button>
    ${opened ? '<button type="button" class="button ghost" data-route="station">回拆包台</button>' : ""}</div>`, "chest");
}

function showTrade(mode) {
  if (mode === "roll") {
    panel("自选主题十连", `<p>领取兑换过的实体包后，到拆包台开启。至少一张达到对应卡池的保底稀有度。</p>
      <label class="block-label">选择主题<select id="roll-select">${THEME_PACKS.map(pack => `<option value="${pack.id}">${pack.title} · ${tradePrice(pack)} 银盐</option>`).join("")}</select></label>
      <button type="button" class="button primary" data-pick-roll>确认主题</button>`);
  } else {
    panel("补一张图鉴", `<p>只显示目前待收录的卡。你有 ${money(save.silver)} 银盐。</p>
      <label class="block-label">搜索未收录的卡<input id="trade-query" type="search" placeholder="例如 Z50II、翠鸟、747"></label>
      <div id="trade-results" class="trade-results"></div>`, "trade");
    renderTradeList();
  }
}

function renderTradeList() {
  const target = $("trade-results");
  if (!target) return;
  const query = queryWords($("trade-query").value);
  const cards = CARDS.filter(card => !save.collection[card.id] &&
    matchesCard(card, query)).slice(0, 26);
  target.innerHTML = cards.length ? cards.map(card => `<div>${rarityMark(card)}<b>${encode(card.title)}</b>
    <button type="button" class="button ghost" data-buy-card="${card.id}" ${save.silver < SINGLE_COST[card.rarity] || save.receipt ? "disabled" : ""}>${SINGLE_COST[card.rarity]} 银盐</button></div>`).join("") : "<p>没有符合条件的待收录底片。</p>";
}

function confirmRoll(id) {
  const pack = PACK_BY_ID.get(id);
  const price = tradePrice(pack);
  const minimum = RARITIES[Math.min(pack.topTier, 3)].code;
  panel("兑换十连封包", `<p>${pack.title} · 十张底片 · 至少一张 ${minimum} 或以上</p>
    <div class="dialog-facts"><span>需要 <b>${price} 银盐</b></span><span>余额 <b>${money(save.silver)} 银盐</b></span><span>封包经验 <b>+0</b></span></div>
    <button type="button" class="button primary" data-buy-roll="${id}" ${save.silver >= price ? "" : "disabled"}>兑换并入库</button>`);
}

function creditText(photo) {
  const { author, sourceUrl, licenseUrl, license, portraitNotice, provider = "维基共享资源" } = photo;
  return `${encode(author)} · <a href="${encode(sourceUrl)}" target="_blank" rel="noopener">${encode(provider)}</a>
    · <a href="${encode(licenseUrl)}" target="_blank" rel="noopener">${encode(license)}</a> · 缩放展示${portraitNotice ? " · 肖像权说明见原图页面" : ""}`;
}

function plotRadar(card) {
  const canvas = $("radar");
  if (!canvas) return;
  const context = canvas.getContext("2d");
  canvas.width = 384;
  canvas.height = 320;
  context.scale(2, 2);
  const x = 96;
  const y = 76;
  const labels = CATEGORY_BY_ID.get(card.categoryId).statLabels;
  const point = (index, distance) => {
    const angle = index * Math.PI * 2 / labels.length - Math.PI / 2;
    return [x + distance * Math.cos(angle), y + distance * Math.sin(angle)];
  };
  const connect = distances => {
    context.beginPath();
    distances.forEach((distance, index) => {
      const P = point(index, distance);
      if (index) context.lineTo(...P);
      else context.moveTo(...P);
    });
    context.closePath();
  };
  context.strokeStyle = "#668f8a";
  context.lineWidth = .65;
  for (const radius of [13, 26, 39, 52]) {
    connect(labels.map(() => radius));
    context.stroke();
  }
  context.font = '11px "Microsoft YaHei UI", sans-serif';
  context.fillStyle = "#cee3dd";
  context.textAlign = "center";
  context.textBaseline = "middle";
  labels.forEach((label, index) => {
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(...point(index, 52));
    context.stroke();
    context.fillText(`${label} ${card.stats[index]}`, ...point(index, 68));
  });
  connect(card.stats.map(value => value / 100 * 52));
  context.fillStyle = "#70c6bc60";
  context.fill();
  context.strokeStyle = "#a8ffdc";
  context.lineWidth = 1.25;
  context.stroke();
}

function showCard(id) {
  const card = CARD_BY_ID.get(id);
  const entry = save.collection[id];
  if (!card) return;
  const photo = ART[id];
  const category = CATEGORY_BY_ID.get(card.categoryId);
  const facts = card.facts ?? [["类别", category.name]];
  const sources = card.sources ?? (card.recordSource ? [["型号资料", card.recordSource]] : []);
  const originalLabel = card.categoryId === "artist" ? "外文名或拼音" : card.referenceTitle ? "原题" : "原名";
  panel(encode(card.title), `<div class="detail-card ${rarityClass(card)} ${entry?.foil ? "hologram" : ""}">
    <div class="detail-photo">${artPhoto(id)}${rarityMark(card)}${photo.mediaLabel ? `<span class="detail-media-label">${encode(photo.mediaLabel)}</span>` : ""}</div>
    <div class="detail-copy"><span class="card-index number">${id} · ${category.name}${card.referenceTitle ? " · 中文参考译名" : ""}</span>
    ${card.english !== card.title ? `<p class="detail-original"><b>${originalLabel}</b> ${encode(card.english)}</p>` : ""}
    ${card.traits ? `<span class="detail-traits">${encode(card.traits)}</span>` : ""}
    <section class="detail-intro"><h3>卡片介绍</h3><p>${encode(card.description)}</p></section>
    <dl class="detail-data">${facts.map(([label, value]) => `<div><dt>${encode(label)}</dt><dd>${encode(value)}</dd></div>`).join("")}</dl>
    ${sources.length ? `<div class="detail-links">${sources.map(([label, url]) => `<a href="${encode(url)}" target="_blank" rel="noopener">${encode(label)} <span aria-hidden="true">↗</span></a>`).join("")}</div>` : ""}
    ${category.id !== "artist" ? `<div class="dialog-facts"><span>图鉴分 <b>${cardScore(card)}</b></span><span>同类排序 <b>${rankWithin(card)}</b></span></div>
    <canvas id="radar" class="radar" role="img" aria-label="${category.statLabels.map((label, index) => `${label} ${card.stats[index]} 分`).join("，")}"></canvas>` : ""}
    ${entry ? `<p class="quiet">已收录 ${money(entry.count)} 张 · ${stamp.format(entry.firstAt)}</p><div class="inline-actions">
      <button type="button" class="button ghost" data-favorite="${id}" aria-pressed="${entry.favorite}">${svg("heart")}${entry.favorite ? "已收藏" : "收藏"}</button>
      <button type="button" class="button ghost" data-export-card="${id}">${svg("download")}保存卡面</button></div>` : "<p class='quiet'>这张底片等待首次收录。</p>"}
    ${photo.mediaType !== "profile" ? `<p class="credit">${creditText(photo)}</p>` : ""}</div></div>`, "card");
  plotRadar(card);
}

function showHistory() {
  panel("冲印记录", save.history.length ? `<ol class="history">${save.history.map(receipt =>
    `<li><div><strong>${receipt.mode === "quick" ? "全开" : receipt.mode === "exchange" ? "指定兑换" : wrapFor(receipt.key).title}</strong>
    <span>${stamp.format(receipt.time)} · ${receipt.entries.length} 张</span></div><div>${[...new Set(receipt.entries.map(entry => entry.id))].map(id => {
      const card = CARD_BY_ID.get(id);
      return `<button type="button" class="filter-button" data-card="${id}">${rarityMark(card)} ${encode(card.title)}</button>`;
    }).join("")}</div></li>`).join("")}</ol>` : "<p>开包后的底片会按冲印时间显示在这里。</p>", "history");
}

function showArchive() {
  filePreview = null;
  panel("本机存档", `<p>${diskAccessible ? "卡包库存、银盐、收录进度和保底都保存在本机。" : "当前浏览器无法写入本地存档，建议导出文件保留进度。"}</p>
    <div class="inline-actions"><button type="button" class="button primary" data-export>${svg("download")}导出 JSON</button>
    <button type="button" class="button ghost" data-import-pick>${svg("save")}选择存档文件</button></div>
    <input id="import-file" type="file" accept=".json,application/json" hidden><p id="import-note" role="status" hidden></p>
    <button type="button" class="button ghost" id="import-confirm" data-import-confirm hidden>导入并替换当前进度</button>
    <details class="credit"><summary>实拍与许可</summary><p>卡片详情提供各自的署名和许可。基础包照片 ${creditText(ART.hero)}</p>
    <p>鸟类中文名和物种资料参考 <a href="https://birdnet.cornell.edu/taxonomy/download" target="_blank" rel="noopener">BirdNET+ Taxonomy v0.6-Dec2026（CC BY-SA 4.0）</a>，分布以 <a href="https://www.birds.cornell.edu/clementschecklist/download/" target="_blank" rel="noopener">eBird/Clements v2026</a> 为参考。<a href="https://www.birds.cornell.edu/home/ebird-data-access-terms-of-use/" target="_blank" rel="noopener">分布资料使用条款</a>。鸟类照片主要来自 <a href="https://avicommons.org/" target="_blank" rel="noopener">Avicommons · eBird 2025</a>，其中包含限非商业使用的照片。</p>
    <p>器材与飞机资料参考 <a href="https://www.wikidata.org/" target="_blank" rel="noopener">Wikidata</a>，部分胶片机和镜头来自 <a href="https://github.com/kapsikkum/camera-gear-database" target="_blank" rel="noopener">Camera Gear Database</a>。外文图题保留原题，中文提供参考译名。相片许可和人物资料见各卡详情。游戏存档由浏览器本地保存。</p></details>`);
}

function saveFile(name, blob) {
  const href = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = href;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(href), 3000);
}

async function exportCard(id) {
  const card = CARD_BY_ID.get(id);
  const photo = ART[id];
  const image = new Image();
  image.src = photoSource(id);
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = 720;
  canvas.height = 827;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#102325";
  ctx.fillRect(0, 0, 720, canvas.height);
  ctx.strokeStyle = "#8fd1b7";
  ctx.strokeRect(18, 18, 684, canvas.height - 36);
  ctx.fillStyle = "#c7ffe6";
  ctx.font = '600 28px "Microsoft YaHei", sans-serif';
  ctx.fillText(`相机世界 · ${RARITIES[card.rarity].code} · ${id}`, 40, 68);
  const ratio = Math.min(640 / image.width, 416 / image.height);
  const width = image.width * ratio;
  const height = image.height * ratio;
  ctx.drawImage(image, (720 - width) / 2, 96 + (416 - height) / 2, width, height);
  ctx.fillStyle = "#f6f3e6";
  ctx.font = '700 39px "Microsoft YaHei", sans-serif';
  ctx.fillText(card.title, 40, 580, 640);
  ctx.font = "22px sans-serif";
  ctx.fillText(card.english, 40, 620, 640);
  ctx.font = '19px "Microsoft YaHei", sans-serif';
  const lines = [];
  let line = "";
  for (const letter of cardIntro(card)) {
    if (ctx.measureText(line + letter).width > 640 && line) {
      lines.push(line);
      line = "";
    }
    line += letter;
  }
  if (line) lines.push(line);
  lines.slice(0, 3).forEach((value, index) => ctx.fillText(index === 2 && lines.length > 3 ? value.slice(0, -1) + "…" : value, 40, 654 + index * 26));
  ctx.font = '16px "Microsoft YaHei", sans-serif';
  const credit = photo.mediaType === "profile" ? "文字档案卡" : `${photo.author} · ${photo.license} · 缩放展示`;
  ctx.fillText(credit, 40, 768, 640);
  ctx.font = "13px sans-serif";
  ctx.fillText(photo.shortUrl ?? photo.sourceUrl, 40, 793, 640);
  canvas.toBlob(blob => { if (blob) saveFile(`相机世界-${id}.png`, blob); }, "image/png");
}

function optionCards(cards, defaultLabel) {
  return `<option value="">${defaultLabel}</option>${cards.filter(card => save.collection[card.id]).map(card => `<option value="${card.id}">${encode(card.title)}</option>`).join("")}`;
}

function showMission(id) {
  const mission = MISSION_BY_ID.get(id);
  const pack = PACK_BY_ID.get(mission.pack);
  const defaults = { aperture: 2, shutter: 4, iso: 1 };
  panel(mission.title, `<form id="mission-form" data-mission="${id}">
    <div class="mission-intro">${artPhoto(mission.cover)}<p>${mission.text}</p></div>
    <div class="form-grid"><label>器材<select name="camera">${optionCards(CATEGORIES[0].cards, "练习机身")}</select></label>
    <label>题材卡<select name="subject">${optionCards(pack.cards, "现场观察")}</select></label></div>
    <div class="form-grid exposures">${Object.entries(EXPOSURES).map(([key, spec]) => `<label>${spec.title}<select name="${key}">
      ${spec.values.map((value, index) => `<option value="${index}" ${index === defaults[key] ? "selected" : ""}>${value}</option>`).join("")}</select></label>`).join("")}</div>
    <details><summary>拍摄提示</summary><ul>${mission.clues.map(clue => `<li>${clue}</li>`).join("")}</ul></details>
    <button type="submit" class="button primary full-width">${svg("camera")}按下快门</button>
    <div id="mission-result" role="status" hidden></div></form>`, "mission");
}

async function submitMission(form) {
  const submit = form.querySelector("[type=submit]");
  if (submit.disabled) return;
  submit.disabled = true;
  const mission = MISSION_BY_ID.get(form.dataset.mission);
  const values = new FormData(form);
  const settings = Object.fromEntries(Object.keys(EXPOSURES).map(key => [key, Number(values.get(key))]));
  try {
    playSound("reveal", save.sound);
    const outcome = await transaction(next => {
      const pack = PACK_BY_ID.get(mission.pack);
      const camera = CATEGORIES[0].cards.find(card => card.id === values.get("camera") && next.collection[card.id]);
      const subject = pack.cards.find(card => card.id === values.get("subject") && next.collection[card.id]);
      const result = rateExposure(mission, settings, camera, subject);
      const prior = next.missions[mission.id] ?? 0;
      const reward = prior < RULES.passScore && result.score >= RULES.passScore;
      if (reward && !addStock(next, `${pack.id}/field`, 1)) return null;
      next.missions[mission.id] = Math.max(prior, result.score);
      return { result, reward, pack, ...incrementProgress(next, reward ? 2 : 0) };
    });
    if (!outcome) {
      notify("卡包柜已满。先拆几包，再交付委托。");
      return;
    }
    const { result, reward, pack } = outcome;
    const preview = form.querySelector("#mission-result");
    preview.hidden = false;
    preview.innerHTML = `<strong class="number">${result.score} / 100</strong>
      <p>${result.score >= RULES.passScore ? "委托通过" : "可以再调整曝光"}${reward ? ` · ${pack.title} ×1 已入库` : ""}</p>
      <ul>${result.checks.map(check => `<li><b>${check.title} ${check.value}</b><span>${check.tip}</span><em class="number">${check.score}/${check.maximum}</em></li>`).join("")}</ul>
      <p class="quiet">器材 +${result.gearBonus} · 题材 +${result.subjectBonus}</p>`;
    levelNotice(outcome);
  } finally {
    submit.disabled = false;
  }
}

async function handle(button) {
  const data = button.dataset;
  if ("close" in data) modal.close();
  else if (data.route) go(data.route);
  else if ("archive" in data) showArchive();
  else if ("chest" in data) showChest();
  else if ("odds" in data) showOdds(data.odds || currentWrap(save).key);
  else if ("history" in data) showHistory();
  else if ("sound" in data) {
    await transaction(next => { next.sound = !next.sound; });
    playSound("reveal", save.sound);
  } else if (data.selectWrap) {
    if (busyOpening || save.receipt) return;
    await transaction(next => { if (next.stock[data.selectWrap]) next.selected = data.selectWrap; });
    renderStation();
    $("tray").querySelector(`[data-select-wrap="${data.selectWrap}"]`)?.focus({ preventScroll: true });
  } else if (data.tear && !stage.dataset.suppressPress) await launchFromStage(button);
  else if ("quick" in data) showQuick();
  else if ("quickConfirm" in data) await launchFromStage(null, true);
  else if ("nextCard" in data) {
    if (!save.receipt) return;
    reveal.index = Math.min(save.receipt.entries.length - 1, reveal.index + 1);
    renderReceipt();
    stage.querySelector("[data-next-card], [data-overview]")?.focus({ preventScroll: true });
  } else if ("overview" in data) {
    reveal.overview = true;
    renderReceipt();
  } else if ("receiptPage" in data) {
    reveal.page = Number(data.receiptPage);
    renderReceipt(false);
  } else if ("finish" in data) await finishReceipt();
  else if (data.claim) {
    button.disabled = true;
    const result = await transaction(next => claimOffer(next, data.claim, Date.now()));
    if (result) {
      animatePackToTray(button);
      await motionPause(260);
      const name = wrapFor(result.key).title;
      if (result.beforeLevel === result.afterLevel) notify(`${name} ×${result.amount} 已入库`);
      else levelNotice(result);
    } else if (inventorySize(save) >= RULES.maxStock) notify("卡包柜已满，先拆几包。");
    if (currentScreen === "market") renderMarket();
  } else if ("openChest" in data && !busyChest) {
    busyChest = true;
    button.disabled = true;
    try {
      const outcome = await transaction(next => openChest(next));
      if (outcome) {
        playSound("chest", save.sound);
        if (modal.open && modal.dataset.mode === "chest") showChest(outcome);
        renderCurrent();
        levelNotice(outcome);
      } else notify("当前没有可打开的宝箱，或卡包柜已满。");
    } finally {
      busyChest = false;
      button.disabled = false;
    }
  } else if (data.trade) showTrade(data.trade);
  else if (data.confirmRoll) confirmRoll(data.confirmRoll);
  else if ("pickRoll" in data) confirmRoll($("roll-select").value);
  else if (data.buyRoll) {
    button.disabled = true;
    try {
      const result = await transaction(next => buyRoll(next, PACK_BY_ID.get(data.buyRoll)));
      if (!result) return notify("银盐不足或卡包柜已满。");
      modal.close();
      renderMarket();
      notify(`${wrapFor(result.key).title}已入库`);
    } finally {
      button.disabled = false;
    }
  } else if (data.buyCard) {
    const receipt = await transaction(next => buyCard(next, data.buyCard, Date.now()));
    if (!receipt) return notify("请检查银盐余额和待显影结果。");
    go("station");
  } else if (data.card) showCard(data.card);
  else if (data.favorite) {
    const status = await transaction(next => {
      const entry = next.collection[data.favorite];
      if (!entry) return null;
      entry.favorite = !entry.favorite;
      return entry.favorite;
    });
    if (status === null) return;
    if (modal.open && modal.dataset.mode === "card") showCard(data.favorite);
    renderCurrent();
    notify(status ? "已收藏" : "已取消收藏");
  } else if (data.exportCard) await exportCard(data.exportCard);
  else if (data.viewPool) {
    binder = { category: "all", rarity: "all", pack: data.viewPool, order: "", page: 0 };
    $("binder-state").value = "all";
    $("binder-search").value = "";
    go("collection");
  } else if (data.filterCategory || data.filterRarity || "clearBinder" in data || "binderPage" in data) {
    const lowerPager = button.closest("#binder-pager-bottom");
    if ("clearBinder" in data) {
      binder.pack = "";
      binder.order = "";
    }
    if (data.filterCategory) {
      binder.category = data.filterCategory;
      binder.pack = "";
      binder.order = "";
    }
    if (data.filterRarity) binder.rarity = data.filterRarity;
    binder.page = Number(data.binderPage ?? 0);
    renderBinder();
    if (lowerPager) $("binder-caption").scrollIntoView({ block: "start" });
  } else if (data.mission) showMission(data.mission);
  else if ("export" in data) saveFile("相机世界-存档.json", new Blob([JSON.stringify(save, null, 2)], { type: "application/json" }));
  else if ("importPick" in data) {
    $("import-file").value = "";
    $("import-file").click();
  } else if ("importConfirm" in data && filePreview) {
    const imported = filePreview;
    button.disabled = true;
    try {
      await transaction(next => Object.assign(next, imported));
      filePreview = null;
      modal.close();
      renderCurrent();
      notify("已导入存档");
    } finally {
      button.disabled = false;
    }
  }
}

function catchAction(error) {
  console.error(error);
  notify("这次操作遇到问题，可以重试。");
}

document.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (button) handle(button).catch(catchAction);
});

document.addEventListener("submit", event => {
  if (event.target.id === "binder-jump") {
    event.preventDefault();
    binder.page = Number(new FormData(event.target).get("page")) - 1;
    renderBinder();
    return;
  }
  if (event.target.id !== "mission-form") return;
  event.preventDefault();
  submitMission(event.target).catch(catchAction);
});

document.addEventListener("input", event => {
  if (event.target.id === "binder-search") {
    binder.page = 0;
    renderBinder();
  }
  if (event.target.id === "trade-query") renderTradeList();
});

document.addEventListener("change", async event => {
  if (event.target.id === "binder-pool") {
    binder.pack = event.target.value;
    binder.order = "";
  }
  if (event.target.id === "binder-order") binder.order = event.target.value;
  if (["binder-state", "binder-sort", "binder-pool", "binder-order"].includes(event.target.id)) {
    binder.page = 0;
    renderBinder();
  }
  if (event.target.id !== "import-file" || !event.target.files.length) return;
  const file = event.target.files[0];
  const generation = ++modalGeneration;
  $("import-confirm").hidden = true;
  filePreview = null;
  let candidate;
  let note;
  try {
    if (file.size > 8_000_000) throw new Error("文件过大，请选择游戏导出的存档。");
    candidate = readSave(JSON.parse(await file.text()));
    note = `${Object.keys(candidate.collection).length} 张已收录底片 · ${inventorySize(candidate)} 个未拆包`;
  } catch (error) {
    note = error instanceof SyntaxError ? "文件无法读取为 JSON。" : error.message;
  }
  if (generation !== modalGeneration || !modal.open) return;
  filePreview = candidate;
  $("import-note").textContent = note;
  $("import-note").hidden = false;
  $("import-confirm").hidden = !candidate;
});

modal.addEventListener("close", () => { if (!modal.open) modalGeneration++; });
window.addEventListener("hashchange", navigate);
window.addEventListener("storage", event => {
  if (event.key !== SAVE_KEY) return;
  save = localRead() ?? freshSave();
  renderCurrent();
});
attachFoilGesture(stage, button => launchFromStage(button).catch(catchAction));

setInterval(() => {
  const now = Date.now();
  const newRound = marketRound(now);
  const baseReady = save.nextBase <= now;
  if (newRound !== refreshedRound || baseReady !== refreshedBase) {
    refreshedRound = newRound;
    refreshedBase = baseReady;
    updateHeader();
  }
  if (currentScreen !== "market" || !marketOpen(save)) return;
  if (newRound !== marketMinute ||
      now >= save.nextBase && document.querySelector("[data-claim='base/base']:disabled")) {
    renderMarket();
    updateHeader();
    return;
  }
  if ($("market-timer")) $("market-timer").textContent = clockText((marketMinute + 1) * RULES.rotation);
  const base = document.querySelector("[data-claim='base/base']:disabled");
  if (base) base.textContent = `补货 ${clockText(save.nextBase)}`;
}, 1000);

navigate();

const items = [
  "가슴 통증",
  "가정 폭력/성폭력",
  "객혈",
  "경련",
  "고혈압",
  "관절 통증/부기",
  "구토",
  "근골/감각 이상",
  "기분 변화",
  "기억력 저하",
  "기침",
  "나쁜 소식 전하기",
  "두근거림",
  "두통",
  "떨림/운동이상",
  "목통증/허리통증",
  "물질오남용",
  "발열",
  "배뇨 이상",
  "배변이상(변비/설사)",
  "복통",
  "불안",
  "붉은색 소변",
  "산전 진찰",
  "성장/발달 지연",
  "소변량변화(다뇨증/핍뇨)",
  "소화불량",
  "수면장애",
  "쉽게 멍이 듦",
  "실신",
  "어지럼",
  "예방접종",
  "월경이상/월경통",
  "유방통/유방덩이(멍울)",
  "음주/금연 상담",
  "의식장애",
  "이상 지질혈증",
  "자살",
  "질 분비물/질 출혈",
  "체중 감소",
  "체중 증가/비만",
  "콧물/코막힘",
  "토혈",
  "피로",
  "피부 발진",
  "혈변",
  "호흡곤란",
  "황달",
];

const appConfig = window.APP_CONFIG || {};
const storageConfig = appConfig.storage || {};
const defaultCount = 5;
const defaultTargetPerItem = 10;
const storageModeLabel = document.querySelector("#storageMode");
const userKeyLabel = document.querySelector("#userKeyLabel");

const pickCountInput = document.querySelector("#pickCount");
const drawButton = document.querySelector("#drawButton");
const clearHistoryButton = document.querySelector("#clearHistory");
const toggleHistoryButton = document.querySelector("#toggleHistory");
const todayLabel = document.querySelector("#todayLabel");
const resultMeta = document.querySelector("#resultMeta");
const resultList = document.querySelector("#resultList");
const resultEmpty = document.querySelector("#resultEmpty");
const historyWrap = document.querySelector("#historyWrap");
const historyList = document.querySelector("#historyList");
const progressMeta = document.querySelector("#progressMeta");
const progressFill = document.querySelector("#progressFill");
const progressText = document.querySelector("#progressText");
const targetPerItemInput = document.querySelector("#targetPerItemInput");
const toggleProgressButton = document.querySelector("#toggleProgress");
const itemProgressWrap = document.querySelector("#itemProgressWrap");
const itemProgressList = document.querySelector("#itemProgressList");
const appState = {
  history: [],
  adjustments: {},
};

function getUserKey() {
  const params = new URLSearchParams(window.location.search);
  const rawUser = (params.get("user") || "").trim().toLowerCase();
  const normalized = rawUser.replace(/[^a-z0-9_-]/g, "");
  return normalized || "default";
}

function getScopedStorageKey(baseKey) {
  return `${baseKey}:${getUserKey()}`;
}

function getCountStorageKey() {
  return getScopedStorageKey("daily-random-picker-count");
}

function getHistoryStorageKey() {
  return getScopedStorageKey("daily-random-picker-history");
}

function getAdjustmentsStorageKey() {
  return getScopedStorageKey("daily-random-picker-adjustments");
}

function getTargetPerItemStorageKey() {
  return getScopedStorageKey("daily-random-picker-target-per-item");
}

function toKoreanDate(date) {
  return new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
  }).format(date);
}

function getTodaySeed(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getReadableDate(seed) {
  const [year, month, day] = seed.split("-");
  return `${year}.${month}.${day}`;
}

function hashSeed(seed) {
  let hash = 2166136261;

  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  return hash >>> 0;
}

function createSeededRandom(seedText) {
  let state = hashSeed(seedText);

  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithSeed(source, seedText) {
  const random = createSeededRandom(seedText);
  const clone = [...source];

  for (let i = clone.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [clone[i], clone[j]] = [clone[j], clone[i]];
  }

  return clone;
}

function readHistory() {
  try {
    const parsed = JSON.parse(localStorage.getItem(getHistoryStorageKey()) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveHistory(entries) {
  localStorage.setItem(getHistoryStorageKey(), JSON.stringify(entries));
}

function readAdjustments() {
  try {
    const parsed = JSON.parse(localStorage.getItem(getAdjustmentsStorageKey()) || "{}");
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function saveAdjustments(adjustments) {
  localStorage.setItem(getAdjustmentsStorageKey(), JSON.stringify(adjustments));
}

function getTargetPerItem() {
  const parsed = Number(targetPerItemInput.value);

  if (!Number.isFinite(parsed)) {
    return defaultTargetPerItem;
  }

  return Math.max(1, Math.min(999, Math.floor(parsed)));
}

function saveTargetPerItem(value) {
  localStorage.setItem(getTargetPerItemStorageKey(), String(value));
}

function getStorageMode() {
  if (
    storageConfig.mode === "supabase" &&
    storageConfig.supabaseUrl &&
    storageConfig.supabaseAnonKey
  ) {
    return "supabase";
  }

  return "local";
}

function updateStorageModeLabel() {
  storageModeLabel.textContent =
    getStorageMode() === "supabase" ? "외부 저장" : "브라우저 저장";
}

function updateUserKeyLabel() {
  userKeyLabel.textContent = `user=${getUserKey()}`;
}

function getAppId() {
  return `${storageConfig.appId || "daily-random-picker"}:${getUserKey()}`;
}

function getTableName() {
  return storageConfig.tableName || "draw_history";
}

function getSupabaseHeaders() {
  return {
    apikey: storageConfig.supabaseAnonKey,
    Authorization: `Bearer ${storageConfig.supabaseAnonKey}`,
    "Content-Type": "application/json",
  };
}

async function loadRemoteHistory() {
  const url = new URL(`${storageConfig.supabaseUrl}/rest/v1/${getTableName()}`);
  url.searchParams.set("app_id", `eq.${getAppId()}`);
  url.searchParams.set("select", "draw_date,count,picks");
  url.searchParams.set("order", "draw_date.desc");

  const response = await fetch(url.toString(), {
    headers: getSupabaseHeaders(),
  });

  if (!response.ok) {
    throw new Error(`Failed to load remote history: ${response.status}`);
  }

  const rows = await response.json();
  return rows.map((row) => ({
    date: row.draw_date,
    count: row.count,
    picks: Array.isArray(row.picks) ? row.picks : [],
  }));
}

async function upsertRemoteEntry(entry) {
  const url = new URL(`${storageConfig.supabaseUrl}/rest/v1/${getTableName()}`);
  url.searchParams.set("on_conflict", "app_id,draw_date");

  const response = await fetch(url.toString(), {
    method: "POST",
    headers: {
      ...getSupabaseHeaders(),
      Prefer: "resolution=merge-duplicates",
    },
    body: JSON.stringify([
      {
        app_id: getAppId(),
        draw_date: entry.date,
        count: entry.count,
        picks: entry.picks,
      },
    ]),
  });

  if (!response.ok) {
    throw new Error(`Failed to save remote history: ${response.status}`);
  }
}

async function clearRemoteHistory() {
  const url = new URL(`${storageConfig.supabaseUrl}/rest/v1/${getTableName()}`);
  url.searchParams.set("app_id", `eq.${getAppId()}`);

  const response = await fetch(url.toString(), {
    method: "DELETE",
    headers: getSupabaseHeaders(),
  });

  if (!response.ok) {
    throw new Error(`Failed to clear remote history: ${response.status}`);
  }
}

async function loadHistoryFromStorage() {
  if (getStorageMode() === "supabase") {
    try {
      const history = await loadRemoteHistory();
      saveHistory(history);
      return history;
    } catch {
      return readHistory();
    }
  }

  return readHistory();
}

async function persistEntry(entry) {
  if (getStorageMode() !== "supabase") {
    return;
  }

  try {
    await upsertRemoteEntry(entry);
  } catch {
    storageModeLabel.textContent = "외부 저장 오류";
  }
}

async function clearHistoryInStorage() {
  if (getStorageMode() !== "supabase") {
    return;
  }

  try {
    await clearRemoteHistory();
  } catch {
    storageModeLabel.textContent = "외부 저장 오류";
  }
}

function getValidCount() {
  const parsed = Number(pickCountInput.value);

  if (!Number.isFinite(parsed)) {
    return defaultCount;
  }

  return Math.max(1, Math.min(items.length, Math.floor(parsed)));
}

function buildBaseItemProgress(history) {
  const counts = new Map(items.map((item) => [item, 0]));

  history.forEach((entry) => {
    entry.picks.forEach((pick) => {
      counts.set(pick.label, (counts.get(pick.label) || 0) + 1);
    });
  });

  return items.map((item, index) => ({
    index: index + 1,
    label: item,
    count: counts.get(item) || 0,
  }));
}

function buildItemProgress(history) {
  return buildBaseItemProgress(history).map((item) => ({
    ...item,
    count: Math.max(0, item.count + (appState.adjustments[item.label] || 0)),
  }));
}

function buildHistorySignature(progressItems) {
  return progressItems.map((item) => `${item.index}:${item.count}`).join("|");
}

function getItemWeight(count) {
  const shortage = Math.max(getTargetPerItem() - count, 0);
  return (shortage + 1) ** 2;
}

function sortPicksByProgress(picks, history) {
  const progressMap = new Map(
    buildItemProgress(history).map((item) => [item.label, item.count])
  );

  return [...picks].sort((a, b) => {
    const countDiff = (progressMap.get(a.label) || 0) - (progressMap.get(b.label) || 0);

    if (countDiff !== 0) {
      return countDiff;
    }

    return a.index - b.index;
  });
}

function getWeightedPicks(count, history) {
  const baseProgress = buildItemProgress(history);
  const seed = [
    getTodaySeed(),
    getUserKey(),
    count,
    buildHistorySignature(baseProgress),
  ].join("::");
  const random = createSeededRandom(seed);
  const pool = baseProgress.map((item) => ({
    ...item,
    weight: getItemWeight(item.count),
  }));
  const picks = [];

  while (picks.length < count && pool.length > 0) {
    const totalWeight = pool.reduce((sum, item) => sum + item.weight, 0);
    let target = random() * totalWeight;
    let selectedIndex = 0;

    for (let i = 0; i < pool.length; i += 1) {
      target -= pool[i].weight;
      if (target <= 0) {
        selectedIndex = i;
        break;
      }
    }

    const [selected] = pool.splice(selectedIndex, 1);
    picks.push({
      index: selected.index,
      label: selected.label,
    });
  }

  return sortPicksByProgress(picks, history);
}

function renderProgress(history) {
  const targetPerItem = getTargetPerItem();
  const progressItems = buildItemProgress(history);
  const totalTarget = items.length * targetPerItem;
  const totalCompleted = progressItems.reduce((sum, item) => sum + item.count, 0);
  const completedItems = progressItems.filter((item) => item.count >= targetPerItem).length;
  const percent = Math.min((totalCompleted / totalTarget) * 100, 100);

  progressMeta.textContent = `${completedItems}/${items.length}개 완료`;
  progressFill.style.width = `${percent}%`;
  progressText.textContent = `전체 ${totalTarget}회 목표 중 ${totalCompleted}회 진행했습니다.`;
  itemProgressList.innerHTML = "";

  progressItems.forEach((item) => {
    const cappedCount = Math.min(item.count, targetPerItem);
    const isComplete = item.count >= targetPerItem;
    const card = document.createElement("div");
    card.className = "item-progress-card";
    card.innerHTML = `
      <div class="item-progress-top">
        <div class="item-progress-name">${item.index}. ${item.label}</div>
        <div class="item-progress-actions">
          <div class="item-progress-count">${item.count}/${targetPerItem}</div>
          <div class="item-progress-controls">
            <button class="progress-step-button" type="button" data-label="${item.label}" data-delta="-1">-</button>
            <button
              class="progress-step-button${isComplete ? " is-complete" : ""}"
              type="button"
              data-label="${item.label}"
              data-delta="1"
              ${isComplete ? "disabled" : ""}
            >+</button>
          </div>
        </div>
      </div>
      <div class="mini-progress-bar">
        <div class="mini-progress-fill" style="width: ${(cappedCount / targetPerItem) * 100}%"></div>
      </div>
    `;
    itemProgressList.appendChild(card);
  });
}

function toggleProgressDetails() {
  const isHidden = itemProgressWrap.hidden;
  itemProgressWrap.hidden = !isHidden;
  toggleProgressButton.textContent = isHidden ? "접기" : "펼치기";
}

function toggleHistoryDetails() {
  const isHidden = historyWrap.hidden;
  historyWrap.hidden = !isHidden;
  toggleHistoryButton.textContent = isHidden ? "접기" : "펼치기";
}

function renderHistory() {
  const history = appState.history;
  historyList.innerHTML = "";
  renderProgress(history);

  if (history.length === 0) {
    historyList.innerHTML = `
      <div class="empty-history">
        아직 저장된 기록이 없습니다. 오늘 결과가 자동으로 여기에 쌓여요.
      </div>
    `;
    return;
  }

  history.forEach((entry) => {
    const wrapper = document.createElement("section");
    wrapper.className = "history-item";
    wrapper.innerHTML = `
      <div class="history-meta">
        <div class="history-date">${getReadableDate(entry.date)}</div>
        <div class="chip">${entry.count}개</div>
      </div>
      <div class="history-picks">
        ${entry.picks
          .map(
            (pick) => `
              <span class="history-pill">
                <span class="history-number">${pick.index}</span>
                <span>${pick.label}</span>
              </span>
            `
          )
          .join("")}
      </div>
    `;
    historyList.appendChild(wrapper);
  });
}

function displayPicks(count, picks) {
  pickCountInput.value = String(count);
  todayLabel.textContent = toKoreanDate(new Date());
  resultMeta.textContent = `${count}개 선택됨`;
  resultEmpty.hidden = true;
  resultList.hidden = false;
  resultList.innerHTML = "";

  picks.forEach((pick) => {
    const li = document.createElement("li");
    li.className = "result-item";
    li.innerHTML = `
      <div class="result-number">${pick.index}</div>
      <div class="item-text">${pick.label}</div>
    `;
    resultList.appendChild(li);
  });
}

function getTodayPicks(count) {
  const todaySeed = getTodaySeed();
  const historyWithoutToday = appState.history.filter((item) => item.date !== todaySeed);
  const picks = getWeightedPicks(count, historyWithoutToday);

  return {
    date: todaySeed,
    picks,
  };
}

function renderTodayPicks() {
  const count = getValidCount();
  const todayResult = getTodayPicks(count);
  const nextHistory = appState.history.filter((item) => item.date !== todayResult.date);
  const entry = {
    date: todayResult.date,
    count,
    picks: todayResult.picks,
  };

  displayPicks(count, todayResult.picks);

  localStorage.setItem(getCountStorageKey(), String(count));
  nextHistory.unshift(entry);
  appState.history = nextHistory.slice(0, 30);
  saveHistory(appState.history);
  renderHistory();
  void persistEntry(entry);
}

function showEmptyResult() {
  todayLabel.textContent = toKoreanDate(new Date());
  resultMeta.textContent = "대기 중";
  resultList.hidden = true;
  resultList.innerHTML = "";
  resultEmpty.hidden = false;
}

function clearHistory() {
  appState.history = [];
  appState.adjustments = {};
  localStorage.removeItem(getHistoryStorageKey());
  localStorage.removeItem(getAdjustmentsStorageKey());
  renderHistory();
  void clearHistoryInStorage();
}

function getItemMeta(label) {
  const index = items.indexOf(label);

  if (index === -1) {
    return null;
  }

  return {
    index: index + 1,
    label,
  };
}

function updateTodayHistory(label, delta) {
  const itemMeta = getItemMeta(label);

  if (!itemMeta) {
    return false;
  }

  const todaySeed = getTodaySeed();
  const historyWithoutToday = appState.history.filter((entry) => entry.date !== todaySeed);
  const todayEntry =
    appState.history.find((entry) => entry.date === todaySeed) || {
      date: todaySeed,
      count: 0,
      picks: [],
    };
  const nextPicks = [...todayEntry.picks];
  let changed = false;

  if (delta > 0) {
    nextPicks.push(itemMeta);
    changed = true;
  } else if (delta < 0) {
    const removeIndex = nextPicks.findLastIndex((pick) => pick.label === label);

    if (removeIndex !== -1) {
      nextPicks.splice(removeIndex, 1);
      changed = true;
    }
  }

  if (!changed) {
    return false;
  }

  const nextEntry = {
    date: todaySeed,
    count: nextPicks.length,
    picks: nextPicks,
  };

  appState.history =
    nextEntry.count > 0 ? [nextEntry, ...historyWithoutToday].slice(0, 30) : historyWithoutToday;
  saveHistory(appState.history);
  void persistEntry(nextEntry);
  return true;
}

function adjustItemProgress(label, delta) {
  const updatedTodayHistory = updateTodayHistory(label, delta);

  if (updatedTodayHistory) {
    renderHistory();
    return;
  }

  const baseItem = buildBaseItemProgress(appState.history).find((item) => item.label === label);
  const minimumAdjustment = -(baseItem?.count || 0);
  const nextValue = Math.max(minimumAdjustment, (appState.adjustments[label] || 0) + delta);

  if (nextValue === 0) {
    delete appState.adjustments[label];
  } else {
    appState.adjustments[label] = nextValue;
  }

  saveAdjustments(appState.adjustments);
  renderHistory();
}

function loadStoredCount() {
  const stored = Number(localStorage.getItem(getCountStorageKey()));

  if (Number.isInteger(stored) && stored >= 1 && stored <= items.length) {
    pickCountInput.value = String(stored);
  }
}

function loadStoredTargetPerItem() {
  const stored = Number(localStorage.getItem(getTargetPerItemStorageKey()));
  const nextValue =
    Number.isInteger(stored) && stored >= 1 && stored <= 999 ? stored : defaultTargetPerItem;

  targetPerItemInput.value = String(nextValue);
}

pickCountInput.addEventListener("input", () => {
  pickCountInput.value = String(getValidCount());
});
targetPerItemInput.addEventListener("input", () => {
  const nextValue = getTargetPerItem();
  targetPerItemInput.value = String(nextValue);
  saveTargetPerItem(nextValue);
  renderHistory();
});
drawButton.addEventListener("click", renderTodayPicks);
clearHistoryButton.addEventListener("click", clearHistory);
toggleProgressButton.addEventListener("click", toggleProgressDetails);
toggleHistoryButton.addEventListener("click", toggleHistoryDetails);
itemProgressList.addEventListener("click", (event) => {
  const button = event.target.closest(".progress-step-button");

  if (!button) {
    return;
  }

  const label = button.dataset.label;
  const delta = Number(button.dataset.delta);

  if (!label || !Number.isInteger(delta)) {
    return;
  }

  adjustItemProgress(label, delta);
});

async function initializeApp() {
  updateStorageModeLabel();
  updateUserKeyLabel();
  loadStoredCount();
  loadStoredTargetPerItem();
  appState.adjustments = readAdjustments();
  appState.history = await loadHistoryFromStorage();
  renderHistory();
  showEmptyResult();
}

void initializeApp();

// 4번 화면(주간 기록) — 담당: 정예진
// 메인(index.html)의 '오늘 루틴 완료 기록하기'가 저장한 localStorage["somnia_records"]
//   형식: { "2026-12-09": 80, ... }  (날짜: 그날 루틴 달성률 0~100)
// 를 읽어서 월~일 달성 여부와 주간 달성률을 보여 줍니다.
// 저장된 기록이 없는 최근 14일은 시연용 예시 데이터로 채웁니다(점선으로 표시).
document.addEventListener("DOMContentLoaded", () => {
  // ===== 설정 =====
  const ACHIEVE_PCT = 80; // 이 값 이상이면 그날 '달성'
  const GOAL_DAYS = 5;    // 주간 목표(일)
  const DOW = ["월", "화", "수", "목", "금", "토", "일"];
  // 예시 데이터: 14일 전 → 어제 순서 (달성률 %)
  const FAKE_PATTERN = [100, 100, 60, 80, 40, 100, 100, 100, 75, 100, 60, 100, 40, 100];

  // ===== 날짜 도구 =====
  const pad = (n) => String(n).padStart(2, "0");
  const keyOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = (key) => { const [y, m, dd] = key.split("-").map(Number); return new Date(y, m - 1, dd); };
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const mondayOf = (d) => addDays(d, -((d.getDay() + 6) % 7));
  const md = (d) => `${d.getMonth() + 1}/${d.getDate()}`;
  const dowOf = (d) => DOW[(d.getDay() + 6) % 7];

  // ===== 기록 모으기: 예시 데이터 + 저장된 기록(있으면 덮어씀) =====
  const today = new Date();
  const todayKey = keyOf(today);
  const records = {}; // key -> { pct, fake }

  FAKE_PATTERN.forEach((pct, idx) => {
    records[keyOf(addDays(today, idx - FAKE_PATTERN.length))] = { pct, fake: true };
  });

  try {
    const saved = JSON.parse(localStorage.getItem("somnia_records")) || {};
    Object.keys(saved).forEach((k) => {
      const v = Number(saved[k]);
      if (/^\d{4}-\d{2}-\d{2}$/.test(k) && Number.isFinite(v)) {
        records[k] = { pct: Math.max(0, Math.min(100, Math.round(v))), fake: false };
      }
    });
  } catch (e) { /* 저장값을 읽을 수 없으면 예시 데이터만 사용 */ }

  // 기록이 있는 주(월요일) + 이번 주
  const thisWeek = keyOf(mondayOf(today));
  const weekSet = new Set(Object.keys(records).map((k) => keyOf(mondayOf(parse(k)))));
  weekSet.add(thisWeek);
  const weeks = Array.from(weekSet).sort();
  let weekIndex = weeks.indexOf(thisWeek);
  let selectedKey = null;

  // ===== 화면 요소 =====
  const $ = (id) => document.getElementById(id);
  const el = {
    prev: $("prevWeek"), next: $("nextWeek"), rangeText: $("rangeText"), rangeTag: $("rangeTag"),
    ring: $("ring"), ringPct: $("ringPct"), statDays: $("statDays"), statAvg: $("statAvg"), statGoal: $("statGoal"),
    grid: $("weekGrid"), cheer: $("cheerText"), badge: $("badge"),
    detailTitle: $("detailTitle"), detailSub: $("detailSub"), detailFill: $("detailFill"),
    achieveText: $("achieveText")
  };
  el.achieveText.textContent = ACHIEVE_PCT;

  const ICON = { ok: "✓", miss: "✕", none: "–" };
  const LABEL = { ok: "달성", miss: "미달성", none: "기록 없음" };

  function statusOf(key) {
    const r = records[key];
    if (!r) return "none";
    return r.pct >= ACHIEVE_PCT ? "ok" : "miss";
  }

  function cheerFor(days) {
    if (days >= 7) return "일주일 내내 루틴을 지켰어요! 이 리듬을 이어 가 봐요.";
    if (days >= GOAL_DAYS) return "목표 달성! 오늘 밤도 가볍게 이어 가 봐요.";
    if (days >= 3) return "절반을 넘었어요. 오늘 밤도 한 가지부터 시작해 봐요.";
    return "괜찮아요. 오늘 밤은 루틴 한 가지만 해 봐도 충분해요.";
  }

  function render() {
    const start = parse(weeks[weekIndex]);
    const end = addDays(start, 6);
    const dayKeys = [];
    for (let i = 0; i < 7; i++) dayKeys.push(keyOf(addDays(start, i)));

    // 주 이동
    el.rangeText.textContent = `${md(start)} ~ ${md(end)}`;
    el.rangeTag.textContent = weeks[weekIndex] === thisWeek ? "이번 주" : "이전 기록";
    el.prev.disabled = weekIndex <= 0;
    el.next.disabled = weekIndex >= weeks.length - 1;

    // 요약
    let okDays = 0, sum = 0, cnt = 0;
    dayKeys.forEach((k) => {
      const r = records[k];
      if (r) { sum += r.pct; cnt++; if (r.pct >= ACHIEVE_PCT) okDays++; }
    });
    const ringPct = Math.round((okDays / 7) * 100);
    el.ring.style.setProperty("--p", ringPct);
    el.ring.setAttribute("aria-label", `주간 달성률 ${ringPct}퍼센트`);
    el.ringPct.textContent = `${ringPct}%`;
    el.statDays.textContent = `${okDays} / 7일`;
    el.statAvg.textContent = cnt ? `${Math.round(sum / cnt)}%` : "-";
    el.statGoal.textContent = okDays >= GOAL_DAYS ? `${GOAL_DAYS}일 달성 ✓` : `${GOAL_DAYS}일 (${GOAL_DAYS - okDays}일 남음)`;

    // 응원 + 뱃지
    el.cheer.textContent = cheerFor(okDays);
    el.badge.hidden = okDays < GOAL_DAYS;

    // 선택한 날 기본값: 오늘(이 주에 있으면) → 기록 있는 마지막 날 → 월요일
    if (!selectedKey || !dayKeys.includes(selectedKey)) {
      selectedKey = dayKeys.includes(todayKey)
        ? todayKey
        : (dayKeys.slice().reverse().find((k) => records[k]) || dayKeys[0]);
    }

    // 월~일 칸
    el.grid.innerHTML = "";
    dayKeys.forEach((k) => {
      const d = parse(k);
      const st = statusOf(k);
      const r = records[k];
      const b = document.createElement("button");
      b.type = "button";
      b.className = `rec-day ${st}` + (r && r.fake ? " is-fake" : "") + (k === selectedKey ? " is-selected" : "") + (k === todayKey ? " is-today" : "");
      b.setAttribute("aria-label", `${md(d)}(${dowOf(d)}) ${LABEL[st]}` + (r ? ` ${r.pct}%` : ""));
      b.setAttribute("aria-pressed", k === selectedKey ? "true" : "false");
      b.innerHTML =
        `<span class="dow">${dowOf(d)}</span>` +
        `<span class="date">${d.getDate()}</span>` +
        `<span class="icon">${ICON[st]}</span>` +
        `<span class="pct">${r ? r.pct + "%" : "–"}</span>`;
      b.addEventListener("click", () => { selectedKey = k; render(); });
      el.grid.appendChild(b);
    });

    // 선택한 날 상세
    const sd = parse(selectedKey);
    const sr = records[selectedKey];
    el.detailTitle.textContent = `${md(sd)}(${dowOf(sd)})` + (sr ? ` · 루틴 ${sr.pct}% 완료` : "");
    if (sr) {
      el.detailSub.textContent = `${LABEL[statusOf(selectedKey)]}` + (sr.fake ? " · 시연용 예시 데이터" : "");
      el.detailFill.style.width = `${sr.pct}%`;
    } else {
      el.detailFill.style.width = "0%";
      if (selectedKey === todayKey) el.detailSub.textContent = "오늘은 아직 기록 전이에요. 오늘 루틴 페이지에서 ‘오늘 루틴 완료 기록하기’를 눌러 보세요.";
      else if (selectedKey > todayKey) el.detailSub.textContent = "아직 오지 않은 날이에요.";
      else el.detailSub.textContent = "이 날은 기록이 없어요.";
    }
  }

  el.prev.addEventListener("click", () => { if (weekIndex > 0) { weekIndex--; selectedKey = null; render(); } });
  el.next.addEventListener("click", () => { if (weekIndex < weeks.length - 1) { weekIndex++; selectedKey = null; render(); } });

  render();
});

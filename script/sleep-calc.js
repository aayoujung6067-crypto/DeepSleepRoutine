(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);

  const minutes = (t) => {
    const [h, m] = t.split(":").map(Number);
    return h * 60 + m;
  };

  const clock = (n) => {
    const normalized = ((n % 1440) + 1440) % 1440;
    const hh = String(Math.floor(normalized / 60)).padStart(2, "0");
    const mm = String(normalized % 60).padStart(2, "0");
    return `${hh}:${mm}`;
  };

  const durationText = (n) => `${Math.floor(n / 60)}시간 ${n % 60}분`;

  const dateKey = (d) => {
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  };

  function load(key, fallback) {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? fallback;
    } catch {
      return fallback;
    }
  }

  function save(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      $("notice").textContent = "브라우저 저장 기능을 사용할 수 없습니다.";
      return false;
    }
  }

  let mode = "wake";
  let latestSummaryText = "23:45 취침 권장 (07:30 기상)";
  let records = load("deepsleep.sleep.records", []);
  if (!Array.isArray(records)) records = [];

  // 목표 수면 시간 옵션 채우기 (4시간 ~ 12시간, 30분 단위)
  for (let n = 240; n <= 720; n += 30) {
    const option = new Option(durationText(n), n);
    $("duration").add(option);
  }
  $("duration").value = "450";

  function calculate() {
    const targetVal = $("target").value;
    const t = minutes(targetVal);
    const d = Number($("duration").value);
    const l = Number($("latency").value);

    if (!Number.isFinite(t)) return;

    const raw = t + (mode === "wake" ? -1 : 1) * (d + l);
    const resultClock = clock(raw);
    const dayPrefix = raw < 0 ? "전날" : raw >= 1440 ? "다음 날" : "당일";

    $("resultTime").textContent = resultClock;
    $("resultLabel").textContent = mode === "wake" ? "권장 취침 시간" : "예상 기상 시간";
    $("resultNote").textContent =
      `${dayPrefix} · 목표 수면 ${durationText(d)}` + (l ? ` · 입면 ${l}분 반영` : "");

    // 메인 페이지(index.html) 배너 표시용 문구 생성
    if (mode === "wake") {
      latestSummaryText = `${resultClock} 취침 권장 (${targetVal} 기상)`;
    } else {
      latestSummaryText = `${targetVal} 취침 권장 (${resultClock} 기상)`;
    }
    $("applyNotice").textContent = "";
  }

  function setMode(next) {
    mode = next;
    $("wakeMode").setAttribute("aria-pressed", String(mode === "wake"));
    $("bedMode").setAttribute("aria-pressed", String(mode === "bed"));
    $("timeLabel").textContent = mode === "wake" ? "일어날 시간" : "자고 싶은 시간";
    $("target").value = mode === "wake" ? "07:30" : "23:30";
    calculate();
  }

  $("wakeMode").addEventListener("click", () => setMode("wake"));
  $("bedMode").addEventListener("click", () => setMode("bed"));

  $("calc").addEventListener("submit", (e) => {
    e.preventDefault();
    calculate();
  });

  // 메인 화면(index.html) 추천 취침 시간과 연동
  $("applyToMainBtn").addEventListener("click", () => {
    calculate();
    try {
      localStorage.setItem("somnia_target_sleep", latestSummaryText);
      $("applyNotice").textContent = `✓ 메인 화면에 "${latestSummaryText}"이 반영되었어요!`;
    } catch {
      $("applyNotice").textContent = "저장에 실패했습니다.";
    }
  });

  // 수면 기록 폼 초기화 및 토글
  const todayStr = dateKey(new Date());
  $("date").value = todayStr;
  $("date").max = todayStr;

  $("toggleRecord").addEventListener("click", () => {
    const form = $("recordForm");
    form.hidden = !form.hidden;
    $("toggleRecord").setAttribute("aria-expanded", String(!form.hidden));
  });

  function render() {
    const tbody = $("records");
    tbody.replaceChildren();

    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 6);
    const minKey = dateKey(cutoff);
    const maxKey = dateKey(new Date());

    const recent = records.filter((r) => r.date >= minKey && r.date <= maxKey);
    $("count").textContent = `${recent.length}일`;
    $("average").textContent = recent.length
      ? durationText(Math.round(recent.reduce((sum, r) => sum + r.total, 0) / recent.length))
      : "—";

    if (!records.length) {
      const td = tbody.insertRow().insertCell();
      td.colSpan = 4;
      td.textContent = "아직 수면 기록이 없습니다.";
      return;
    }

    const sorted = [...records].sort((a, b) => b.date.localeCompare(a.date));
    for (const r of sorted) {
      const tr = tbody.insertRow();
      for (const val of [r.date, `${r.bed} ~ ${r.wake}`, durationText(r.total)]) {
        tr.insertCell().textContent = val;
      }

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "sleep-del-btn";
      delBtn.textContent = "삭제";
      delBtn.setAttribute("aria-label", `${r.date} 기록 삭제`);
      delBtn.addEventListener("click", () => {
        if (confirm("이 수면 기록을 삭제할까요?")) {
          records = records.filter((x) => x.date !== r.date);
          save("deepsleep.sleep.records", records);
          render();
        }
      });

      tr.insertCell().append(delBtn);
    }
  }

  $("recordForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const date = $("date").value;
    const bed = $("bed").value;
    const wake = $("wake").value;
    const total = (minutes(wake) - minutes(bed) + 1440) % 1440;

    if (!total) {
      $("notice").textContent = "취침 시간과 기상 시간을 다르게 입력해 주세요.";
      return;
    }

    if (records.some((r) => r.date === date) && !confirm("해당 날짜 기록을 수정할까요?")) {
      return;
    }

    records = records.filter((r) => r.date !== date);
    records.push({ date, bed, wake, total });
    $("notice").textContent = "";

    if (save("deepsleep.sleep.records", records)) {
      $("notice").textContent = "수면 기록을 저장했습니다.";
    }

    render();
    $("recordForm").hidden = true;
    $("toggleRecord").setAttribute("aria-expanded", "false");
  });

  calculate();
  render();
})();
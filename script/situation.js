// ===== 상황 데이터 =====
const SITUATIONS = [
  {
    id: "dopamine",
    tab: " 도파민 과부하",
    title: "도파민 과부하 (숏폼·SNS 무한 스크롤)",
    desc: "내일 일정에 대한 막연한 회피 심리나 심심함 때문에 침대에 누워 릴스, 유튜브 쇼츠, 커뮤니티를 멈추지 못하고 계속 넘기는 상태입니다.",
    direction: "스마트폰을 물리적으로 멀리 두고 시각적 자극을 즉시 차단해 뇌를 멍한 상태로 전환하는 루틴",
    routines: [
      { title: "휴대폰을 침대에서 먼 책상 위 충전기에 꽂아두기", tip: "손이 닿지 않는 거리면 다시 집을 확률이 확 줄어요", min: 1 },
      { title: "알림 끄고 방해금지 모드 켜기", tip: "화면을 흑백 모드로 바꾸면 자극이 더 줄어요", min: 1 },
      { title: "불 끄고 천장 보며 멍하게 있기", tip: "아무것도 안 해도 괜찮아요, 그냥 눈만 감아도 돼요", min: 5 },
      { title: "종이책이나 잡지 몇 장 넘기기", tip: "화면이 아닌 종이로 시선을 옮겨요", min: 10 }
    ]
  },
  {
    id: "thoughts",
    tab: " 생각 과부하",
    title: "생각 과부하 (내일 걱정·과제 압박)",
    desc: "시험, 팀플, 진로 고민이나 오늘 했던 실수들이 꼬리에 꼬리를 물고 떠올라 머릿속이 시끄러워서 눈을 감아도 잠이 오지 않는 상태입니다.",
    direction: "머릿속의 불안을 종이나 화면에 짧게 적어 밖으로 비워낸 뒤, 호흡이나 청각에 주의를 돌리는 루틴",
    routines: [
      { title: "떠오르는 걱정 3줄로 적어두기", tip: "해결하려 하지 말고 그냥 꺼내 놓기만 해요", min: 5 },
      { title: "내일 할 일 딱 3개만 메모하기", tip: "적어두면 뇌가 '기억할 필요 없음'으로 처리해요", min: 3 },
      { title: "4-7-8 호흡 4회 반복하기", tip: "4초 들이쉬고, 7초 멈추고, 8초 내쉬기", min: 3 },
      { title: "빗소리·백색소음 들으며 눕기", tip: "생각 대신 소리에 주의를 옮겨요", min: 10 }
    ]
  },
  {
    id: "cram",
    tab: " 벼락치기 후 각성",
    title: "늦은 밤 벼락치기 후 각성 상태",
    desc: "새벽까지 노트북 화면을 보며 과제나 공부를 막 끝내서 몸은 피곤하지만, 신경은 곤두서 있고 눈과 어깨가 뻣뻣하게 긴장된 상태입니다.",
    direction: "블루라이트와 집중 모드에서 벗어나, 뭉친 신체 긴장을 이완하고 체온을 서서히 떨어뜨리는 루틴",
    routines: [
      { title: "노트북 덮고 방 조명 어둡게 바꾸기", tip: "작업 모드 끝! 신호를 몸에 보내요", min: 1 },
      { title: "미지근한 물로 짧게 샤워하기", tip: "샤워 후 체온이 내려가며 졸음이 와요", min: 10 },
      { title: "목·어깨 가볍게 스트레칭하기", tip: "어깨를 귀 쪽으로 올렸다 툭 떨어뜨리기", min: 5 },
      { title: "따뜻한 수건으로 눈 찜질하기", tip: "화면에 지친 눈 근육을 풀어줘요", min: 5 },
      { title: "누워서 발끝부터 힘 빼기 (근육 이완)", tip: "발→종아리→허벅지 순서로 힘주고 풀기", min: 5 }
    ]
  }
];

// 오늘 루틴 페이지와 같은 localStorage 키를 쓰면 담은 루틴이 그대로 연동돼요.
const STORAGE_KEY = "somnia_routines";   // index.html과 같은 키
const THEME_KEY = "somnia_theme";

// index.html 기본 루틴 (저장값이 없을 때 기본 루틴이 사라지지 않도록)
const defaultRoutines = [
  { id: 1, title: "내일 첫 강의 알람 & 시간표 확인하기", time: "2분", done: false },
  { id: 2, title: "물 한 잔 천천히 마시기", time: "1분", done: false },
  { id: 3, title: "방 형광등 끄고 간접 조명(무드등) 켜기", time: "1분", done: false },
  { id: 4, title: "침대 밖 책상에 휴대폰 충전기 꽂아두기", time: "1분", done: false },
  { id: 5, title: "목·어깨 가볍게 스트레칭하기", time: "5분", done: false }
];

let current = SITUATIONS[0].id;
let myRoutines = load(STORAGE_KEY, defaultRoutines.map(r => ({ ...r })));

function load(key, fallback) {
  try { const v = localStorage.getItem(key); if (!v) return fallback; return key === THEME_KEY && !v.startsWith('"') ? v : JSON.parse(v); }
  catch (e) { return fallback; }
}
function save(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
}
const isAdded = (title) => myRoutines.some(r => r.title === title);

// ===== 렌더링 =====
function renderTabs() {
  const tabs = document.getElementById("tabs");
  tabs.innerHTML = SITUATIONS.map(s =>
    `<button class="tab ${s.id === current ? "active" : ""}" data-id="${s.id}">${s.tab}</button>`
  ).join("");
  tabs.querySelectorAll(".tab").forEach(btn =>
    btn.addEventListener("click", () => { current = btn.dataset.id; render(true); })
  );
}

function renderSituation(s) {
  document.getElementById("situationBox").innerHTML = `
    <h2>${s.title}</h2>
    <p>${s.desc}</p>
    <p class="direction"><b>루틴 방향 ·</b> ${s.direction}</p>
  `;
}

function renderRoutines(s) {
  const list = document.getElementById("routineList");
  list.innerHTML = s.routines.map((r, i) => {
    const added = isAdded(r.title);
    return `
      <div class="routine">
        <span class="in-check ${added ? "on" : ""}">${added ? "✓" : ""}</span>
        <div class="text">
          <div class="title">${r.title}</div>
          <div class="tip">${r.tip}</div>
        </div>
        <span class="time-chip">${r.min}분</span>
        <button class="add-btn ${added ? "added" : ""}" data-i="${i}">
          ${added ? "담김 ✓" : "내 루틴 담기"}
        </button>
      </div>`;
  }).join("");

  list.querySelectorAll(".add-btn").forEach(btn =>
    btn.addEventListener("click", () => toggleRoutine(s.routines[btn.dataset.i]))
  );
}

function render(animate = false) {
  document.getElementById("routineList").classList.toggle("anim", animate);
  const s = SITUATIONS.find(x => x.id === current);
  renderTabs();
  renderSituation(s);
  renderRoutines(s);
}

// ===== 담기 / 빼기 =====
function toggleRoutine(r) {
  if (isAdded(r.title)) {
    myRoutines = myRoutines.filter(x => x.title !== r.title);
    toast("오늘 루틴에서 뺐어요");
  } else {
    myRoutines.push({ id: Date.now(), title: r.title, time: `${r.min}분`, done: false });
    toast("오늘 루틴에 담았어요 🌙");
  }
  save(STORAGE_KEY, myRoutines);
  render();
}

document.getElementById("addAll").addEventListener("click", () => {
  const s = SITUATIONS.find(x => x.id === current);
  let count = 0;
  s.routines.forEach(r => {
    if (!isAdded(r.title)) { myRoutines.push({ id: Date.now(), title: r.title, time: `${r.min}분`, done: false }); count++; }
  });
  save(STORAGE_KEY, myRoutines);
  render();
  toast(count ? `${count}개 루틴을 담았어요 🌙` : "이미 모두 담겨 있어요");
});

// ===== 토스트 =====
let toastTimer;
function toast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 1600);
}

// ===== 테마 전환 =====
function setTheme(name) {
  document.documentElement.dataset.theme = name;
  document.querySelectorAll(".theme-btn").forEach(b =>
    b.classList.toggle("active", b.dataset.set === name)
  );
  try { localStorage.setItem(THEME_KEY, name); } catch (e) {}
}
document.querySelectorAll(".theme-btn").forEach(btn =>
  btn.addEventListener("click", () => setTheme(btn.dataset.set))
);

setTheme(document.documentElement.dataset.theme || "yellow");
render(true);
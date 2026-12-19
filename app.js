const formatter = new Intl.NumberFormat("fa-IR");
const views = ["home", "missions", "games", "leaderboard", "worship", "profile", "community", "achievements", "notices", "settings"];
const viewTitles = { home: "خانه", missions: "مأموریت‌ها", games: "بازی‌ها", leaderboard: "رتبه‌بندی", worship: "عبادت", profile: "پروفایل من", community: "گروه من", achievements: "نشان‌ها", notices: "خبرها", settings: "تنظیمات" };
let state = { user: null, missions: [], notices: [], leaderboard: { students: [], groups: [] }, rankTab: "students" };
let toastTimer;

async function api(path, options = {}) {
  const response = await fetch(path, { ...options, headers: { ...(options.body ? { "content-type": "application/json" } : {}), ...options.headers } });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "ارتباط با سرور برقرار نشد.");
  return result;
}

function toast(message) {
  const element = document.querySelector("#toast");
  element.textContent = message;
  element.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => element.classList.remove("show"), 2600);
}

function showView(name) {
  if (!views.includes(name)) return;
  document.querySelectorAll(".view").forEach((view) => view.classList.toggle("active", view.id === `view-${name}`));
  document.querySelectorAll("[data-view]").forEach((button) => button.classList.toggle("active", button.dataset.view === name));
  document.querySelector("#page-title").textContent = viewTitles[name];
  document.querySelector("#sidebar").classList.remove("open");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderMissions() {
  const home = document.querySelector("#home-missions");
  const all = document.querySelector("#all-missions");
  home.innerHTML = "";
  all.innerHTML = "";
  for (const mission of state.missions) {
    const complete = mission.progress >= mission.target;
    const row = document.createElement("article");
    row.className = "mission-row";
    row.innerHTML = `<span class="mission-icon">${escapeHtml(mission.icon)}</span><div class="mission-info"><strong>${escapeHtml(mission.title)}</strong><small>${escapeHtml(mission.description)}</small>${mission.target > 1 ? `<div class="mission-progress"><span style="width:${Math.min(100, mission.progress / mission.target * 100)}%"></span></div>` : ""}</div><span class="mission-reward"><b>+${formatter.format(mission.rewardPoints)}</b> امتیاز <em>+${formatter.format(mission.rewardTokens)} ◈</em></span><button class="mission-action" data-claim="${escapeHtml(mission.id)}" ${complete ? "" : "disabled"}>${complete ? "دریافت" : "ادامه"}</button>`;
    home.append(row);
    const card = document.createElement("article");
    card.className = "mission-card";
    const progressText = mission.target > 1 ? `${formatter.format(mission.progress)} از ${formatter.format(mission.target)}` : "قابل انجام";
    card.innerHTML = `<div class="mission-card-top"><span class="mission-icon">${escapeHtml(mission.icon)}</span><span class="mission-tag">${mission.kind === "once" ? "یک‌بارمصرف" : "روزانه"}</span></div><h3>${escapeHtml(mission.title)}</h3><p>${escapeHtml(mission.description)}</p><div class="mission-card-bottom"><span class="mission-reward">+${formatter.format(mission.rewardPoints)} امتیاز <em>+${formatter.format(mission.rewardTokens)} ◈</em></span><button class="mission-action" data-claim="${escapeHtml(mission.id)}" ${complete ? "" : "disabled"}>${complete ? "دریافت جایزه" : progressText}</button></div>`;
    all.append(card);
  }
}

function renderLeaderboard() {
  for (const target of [document.querySelector("#home-rank-list"), document.querySelector("#full-rank-list")]) {
    const values = state.leaderboard[state.rankTab] || [];
    target.innerHTML = values.slice(0, target.id === "home-rank-list" ? 4 : 50).map((entry) => {
      const isGroup = state.rankTab === "groups";
      const initials = isGroup ? entry.avatar : entry.avatar;
      return `<div class="rank-row"><span class="rank-number ${entry.rank === 1 ? "gold" : ""}">${formatter.format(entry.rank)}</span><span class="rank-avatar ${entry.rank % 3 === 0 ? "av-purple" : entry.rank % 2 === 0 ? "av-green" : ""}">${escapeHtml(initials)}</span><span class="rank-name"><strong>${escapeHtml(isGroup ? entry.name : entry.name)}</strong><small>${isGroup ? "گروه اعتکاف" : `سطح ${formatter.format(entry.level)}`}</small></span><span class="rank-score">${formatter.format(entry.points)} <small>امتیاز</small></span></div>`;
    }).join("");
  }
}

function renderNotices() {
  const make = (notice) => `<article class="notice-item"><span class="notice-symbol">${notice.tag === "برنامه" ? "☾" : "✧"}</span><span class="notice-copy"><strong>${escapeHtml(notice.title)}</strong><small>${escapeHtml(notice.body)}</small></span><span class="notice-date">${escapeHtml(notice.date)}</span></article>`;
  document.querySelector("#notice-list").innerHTML = state.notices.slice(0, 2).map(make).join("");
  document.querySelector("#all-notices").innerHTML = state.notices.map(make).join("");
}

function applyUser(user) {
  if (!user) return;
  state.user = user;
  for (const id of ["stat-points", "profile-points"]) document.getElementById(id).textContent = formatter.format(user.points);
  for (const id of ["stat-tokens", "profile-tokens"]) document.getElementById(id).textContent = formatter.format(user.tokens);
  document.querySelector("#mini-name").textContent = user.name;
  document.querySelector("#profile-name").textContent = user.name;
  const rank = state.leaderboard.students.find((entry) => entry.id === user.id)?.rank || "—";
  document.querySelector("#stat-rank").textContent = `#${formatter.format(rank)}`;
  document.querySelector("#profile-rank").textContent = `#${formatter.format(rank)}`;
  document.querySelectorAll(".avatar").forEach((avatar) => { avatar.textContent = user.avatar; });
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}

async function load() {
  const bootstrap = await api("/api/bootstrap");
  document.querySelector("#brand-name").textContent = bootstrap.brand.name;
  document.querySelector(".brand-mark").textContent = bootstrap.brand.logo;
  document.documentElement.style.setProperty("--lime", bootstrap.brand.accent);
  state = { ...state, ...bootstrap };
  document.querySelector("#demo-login").hidden = !bootstrap.demoAuthEnabled || Boolean(bootstrap.user);
  document.querySelector("#today-label").textContent = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { weekday: "long", day: "numeric", month: "long" }).format(new Date());
  applyUser(bootstrap.user || bootstrap.leaderboard.students[0]);
  renderMissions();
  renderLeaderboard();
  renderNotices();
}

document.addEventListener("click", async (event) => {
  const navigation = event.target.closest("[data-view], [data-navigate]");
  if (navigation) showView(navigation.dataset.view || navigation.dataset.navigate);
  const toastButton = event.target.closest("[data-toast]");
  if (toastButton) toast(toastButton.dataset.toast);
  const rankButton = event.target.closest("[data-rank]");
  if (rankButton) {
    state.rankTab = rankButton.dataset.rank;
    document.querySelectorAll("[data-rank]").forEach((button) => button.classList.toggle("active", button.dataset.rank === state.rankTab));
    renderLeaderboard();
  }
  const claimButton = event.target.closest("[data-claim]");
  if (claimButton && !claimButton.disabled) {
    try {
      const result = await api(`/api/missions/${encodeURIComponent(claimButton.dataset.claim)}/claim`, { method: "POST" });
      applyUser(result.user);
      state.leaderboard = result.leaderboard;
      renderLeaderboard();
      state.missions = state.missions.filter((mission) => mission.id !== claimButton.dataset.claim || mission.kind !== "once");
      renderMissions();
      toast("جایزه مأموریت به حسابت اضافه شد ✦");
    } catch (error) { toast(error.message); }
  }
});

document.querySelector("#menu-toggle").addEventListener("click", () => document.querySelector("#sidebar").classList.toggle("open"));
document.querySelector("#demo-login").addEventListener("click", async () => {
  try {
    await api("/api/demo-login", { method: "POST", body: JSON.stringify({ role: "student" }) });
    await load();
    toast("با حساب آزمایشی وارد شدی.");
  } catch (error) { toast(error.message); }
});
document.querySelector("#salavat-add").addEventListener("click", async () => {
  try {
    const result = await api("/api/missions/salavat/progress", { method: "POST", body: JSON.stringify({ amount: 1 }) });
    document.querySelector("#salavat-count").textContent = formatter.format(result.progress);
    const mission = state.missions.find((item) => item.id === "salavat");
    if (mission) mission.progress = result.progress;
    renderMissions();
  } catch (error) { toast(error.message); }
});

const searchModal = document.querySelector("#search-modal");
function openSearch() {
  searchModal.classList.add("open");
  searchModal.setAttribute("aria-hidden", "false");
  document.querySelector("#search-input").focus();
  renderSearch("");
}
function closeSearch() {
  searchModal.classList.remove("open");
  searchModal.setAttribute("aria-hidden", "true");
}
function renderSearch(query) {
  const results = views.filter((name) => viewTitles[name].includes(query.trim()));
  document.querySelector("#search-results").innerHTML = results.slice(0, 5).map((name) => `<button class="search-result" data-view="${name}">${viewTitles[name]} <span>←</span></button>`).join("");
}
document.querySelector("#search-open").addEventListener("click", openSearch);
document.querySelector("#search-input").addEventListener("input", (event) => renderSearch(event.target.value));
searchModal.addEventListener("click", (event) => { if (event.target === searchModal) closeSearch(); });
document.addEventListener("keydown", (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); openSearch(); }
  if (event.key === "Escape") closeSearch();
});
document.querySelector("#search-results").addEventListener("click", (event) => {
  if (event.target.closest("[data-view]")) closeSearch();
});

load().catch((error) => toast(error.message));

const DATA_URL = new URL("../data/jobs.json", document.currentScript.src).href;
const CITY_ALIASES = { bangalore: "Bengaluru", gurgaon: "Gurugram", delhi: "New Delhi", "navi mumbai": "Mumbai" };
const palette = [
  ["#eeeaff", "#6550d1"], ["#ffeadb", "#cb815f"], ["#e2f3eb", "#579579"],
  ["#e8f0ff", "#5277b9"], ["#fff0d9", "#ba8a38"], ["#fce5f0", "#bd648e"]
];

const searchInput = document.querySelector("#role-search");
const citySelect = document.querySelector("#city-filter");
const list = document.querySelector("#job-list");
const count = document.querySelector("#result-count");
const empty = document.querySelector("#empty-state");
const roleDialog = document.querySelector("#role-dialog");
const roleDialogClose = document.querySelector("#role-dialog-close");
const roleDialogDone = document.querySelector("#role-dialog-done");
let fresherJobs = [];

function normalizeCity(city) {
  const clean = String(city || "").trim().replace(/\s+/g, " ");
  if (!clean) return "";
  return CITY_ALIASES[clean.toLowerCase()] || clean.toLowerCase().replace(/\b\w/g, letter => letter.toUpperCase());
}

function minimumYears(value) {
  const text = String(value || "").toLowerCase();
  if (text.includes("fresher") || text.includes("intern")) return 0;
  const match = text.match(/\d+/);
  return match ? Number(match[0]) : null;
}

function canonicalUrl(value) {
  try {
    const url = new URL(value);
    for (const key of [...url.searchParams.keys()]) {
      if (key.toLowerCase().startsWith("utm_") || ["fbclid", "gclid"].includes(key.toLowerCase())) url.searchParams.delete(key);
    }
    url.hash = "";
    url.pathname = url.pathname.replace(/\/$/, "");
    url.searchParams.sort();
    return url.href;
  } catch {
    return String(value || "").trim().toLowerCase();
  }
}

function buildFresherFeed(jobs) {
  const seen = new Set();
  const result = [];
  for (const job of jobs) {
    if (minimumYears(job.experience) === null || minimumYears(job.experience) > 1) continue;
    const company = String(job.company || "").trim().replace(/\s+/g, " ").toLowerCase();
    const title = String(job.title || "").trim().replace(/\s+/g, " ").toLowerCase();
    const city = normalizeCity(job.city).toLowerCase();
    const canonical = canonicalUrl(job.url);
    const key = canonical ? `url:${canonical}` : `fields:${company}|${title}|${city}`;
    if (seen.has(key)) continue;
    seen.add(key);
    result.push({ ...job, city: normalizeCity(job.city) });
  }
  return result.sort((a, b) => String(b.posted_on || "").localeCompare(String(a.posted_on || "")));
}

function escapeHtml(text) {
  return String(text ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}

function relativeDate(dateText) {
  const parsed = new Date(`${dateText}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return "Recently";
  const days = Math.max(0, Math.floor((new Date() - parsed) / 86400000));
  if (days === 0) return "Today";
  if (days === 1) return "1 day ago";
  if (days < 7) return `${days} days ago`;
  if (days < 30) return `${Math.floor(days / 7)} wk${days >= 14 ? "s" : ""} ago`;
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(parsed);
}

function render() {
  const query = searchInput.value.trim().toLowerCase();
  const city = citySelect.value;
  const filtered = fresherJobs.filter(job => {
    const searchable = `${job.title || ""} ${job.company || ""}`.toLowerCase();
    return (!query || searchable.includes(query)) && (!city || job.city === city);
  });
  count.textContent = `${filtered.length} ${filtered.length === 1 ? "opportunity" : "opportunities"} to explore`;
  empty.hidden = filtered.length > 0;
  list.hidden = filtered.length === 0;
  list.innerHTML = filtered.map((job, index) => {
    const [background, foreground] = palette[index % palette.length];
    const companyInitial = escapeHtml(String(job.company || "?").trim().charAt(0).toUpperCase());
    const title = escapeHtml(job.title || "Untitled role");
    const company = escapeHtml(job.company || "Company");
    const jobCity = escapeHtml(job.city || "Location not listed");
    const experience = escapeHtml(job.experience || "Early career");
    return `<article class="job-card">
      <div class="job-card-top"><div class="company-mark" style="background:${background};color:${foreground}">${companyInitial}</div><span class="job-posted">${escapeHtml(relativeDate(job.posted_on))}</span></div>
      <h3 class="job-title">${title}</h3><p class="company-name">${company}</p>
      <div class="job-tags"><span class="job-tag city-tag">⌖ ${jobCity}</span><span class="job-tag">${experience}</span></div>
      <div class="job-card-bottom"><span class="experience">Fresher friendly</span><button class="apply-link" type="button" data-job-id="${escapeHtml(job.id)}">View details ↗</button></div>
    </article>`;
  }).join("");
}

function showRoleDetails(job) {
  if (!job) return;
  document.querySelector("#role-dialog-title").textContent = job.title || "Untitled role";
  document.querySelector("#role-dialog-company").textContent = job.company || "Company not listed";
  document.querySelector("#role-dialog-city").textContent = job.city || "Location not listed";
  document.querySelector("#role-dialog-experience").textContent = job.experience || "Early career";
  document.querySelector("#role-dialog-date").textContent = job.posted_on ? new Intl.DateTimeFormat("en", { dateStyle: "long" }).format(new Date(`${job.posted_on}T00:00:00`)) : "Not listed";
  if (typeof roleDialog.showModal === "function") roleDialog.showModal();
  else roleDialog.setAttribute("open", "");
}

function populateCities() {
  const cities = [...new Set(fresherJobs.map(job => job.city).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  citySelect.insertAdjacentHTML("beforeend", cities.map(city => `<option value="${escapeHtml(city)}">${escapeHtml(city)}</option>`).join(""));
}

async function initialize() {
  try {
    const response = await fetch(DATA_URL);
    if (!response.ok) throw new Error(`Dataset request failed (${response.status})`);
    fresherJobs = buildFresherFeed(await response.json());
    populateCities();
    render();
  } catch (error) {
    count.textContent = "Could not load the job feed";
    list.innerHTML = `<p class="load-error">${escapeHtml(error.message)}. Run this page from the repository root using a local web server (for example, <code>python -m http.server 8080</code>).</p>`;
  }
}

searchInput.addEventListener("input", render);
citySelect.addEventListener("change", render);
list.addEventListener("click", event => {
  const button = event.target.closest("button[data-job-id]");
  if (!button) return;
  showRoleDetails(fresherJobs.find(job => String(job.id) === button.dataset.jobId));
});
roleDialogClose.addEventListener("click", () => roleDialog.close());
roleDialogDone.addEventListener("click", () => roleDialog.close());
roleDialog.addEventListener("click", event => {
  if (event.target === roleDialog) roleDialog.close();
});
document.querySelector("#clear-filters").addEventListener("click", () => {
  searchInput.value = "";
  citySelect.value = "";
  searchInput.focus();
  render();
});
document.querySelector("#reset-empty").addEventListener("click", () => {
  searchInput.value = "";
  citySelect.value = "";
  render();
});
document.addEventListener("keydown", event => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    searchInput.focus();
  }
});

initialize();

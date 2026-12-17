// Travel sayt — mijoz qismi
// Hamma ma'lumot Supabase'da. Qaysi sayt ochilishi manzildagi ?a=... dan aniqlanadi
// (masalan index.html?a=samarqand-tour). Hech narsa yozilmasa — "safargo".

const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// Asosiy sayt — Super admin bo'limi faqat shu saytda ko'rinadi
const HOME_SLUG = "safargo";
const AGENCY_SLUG = (new URLSearchParams(location.search).get("a") || HOME_SLUG).trim().toLowerCase();
const AGENCY_COLS = "id,slug,name,active,tagline,hero_text,hero_img,note,accent,phone,telegram,address,usd_rate,airlines,faq";
let agency = null;

const MONTHS = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];
const FLIGHT_TIMES = ["07:40", "14:15", "09:05", "22:30"];
const TAG_LABELS = { popular: "Mashhur", near: "Yaqin", offer: "Chegirmada" };
const TIERS = [["Bronza", 0], ["Kumush", 1000], ["Oltin", 3000], ["Platina", 6000]];

// ---------- ikonkalar ----------
const svg = (p) => `<svg viewBox="0 0 24 24">${p}</svg>`;
const I = {
  home: svg('<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'),
  ticket: svg('<path d="M4 6h16v4a2 2 0 0 0 0 4v4H4v-4a2 2 0 0 0 0-4z"/><path d="M14 6v12" stroke-dasharray="2 3"/>'),
  heart: svg('<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21.2l8.8-8.8a5.5 5.5 0 0 0 0-7.8z"/>'),
  wallet: svg('<rect x="3" y="6" width="18" height="14" rx="2"/><path d="M3 10h18M16 15h2"/>'),
  help: svg('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6M12 17h.01"/>'),
  gift: svg('<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7M7.5 8a2.5 2.5 0 0 1 0-5C10 3 12 8 12 8s2-5 4.5-5a2.5 2.5 0 0 1 0 5"/>'),
  sliders: svg('<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>'),
  panel: svg('<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 9h18M9 21V9"/>'),
  crown: svg('<path d="m3 7 4 4 5-7 5 7 4-4-2 12H5z"/>'),
  logout: svg('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>'),
  menu: svg('<path d="M4 7h16M4 12h10M4 17h16"/>'),
  search: svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'),
  bell: svg('<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0"/>'),
  mail: svg('<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 6-10 7L2 6"/>'),
  plane: svg('<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>'),
  bed: svg('<path d="M3 19V6M3 14h18v5M21 14v-2a3 3 0 0 0-3-3h-7v5"/><circle cx="7" cy="11" r="2"/>'),
  map: svg('<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>'),
  swap: svg('<path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>'),
  x: svg('<path d="M6 6l12 12M18 6 6 18"/>'),
  pin: svg('<path d="M12 22s7-6 7-12a7 7 0 0 0-14 0c0 6 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
  trash: svg('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>'),
  check: svg('<path d="m5 12 5 5 9-10"/>'),
  phone: svg('<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>'),
  send: svg('<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>'),
  user: svg('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'),
  copy: svg('<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>'),
};

// yo'nalishlar bazadan keladi
const DESTS = [];

// ---------- yordamchi funksiyalar ----------
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const byId = (id) => DESTS.find((d) => d.id === id);
const finalPrice = (d) => (d.off ? Math.round(d.price * (1 - d.off / 100)) : d.price);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function toISO(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function plusDays(n, from) {
  const d = from ? new Date(from + "T00:00") : new Date();
  d.setDate(d.getDate() + n);
  return toISO(d);
}
function niceDate(s) {
  const d = new Date(s.length === 10 ? s + "T00:00" : s);
  return `${d.getDate()}-${MONTHS[d.getMonth()]}`;
}
function timeStr(iso) {
  const d = new Date(iso);
  return `${d.getDate()}-${MONTHS[d.getMonth()]}, ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}
const daysBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / 864e5);
const siteLink = (slug) => location.href.split(/[?#]/)[0] + "?a=" + slug;
const homeLink = () => location.href.split(/[?#]/)[0] + "#super";

// $320 yoki 4 112 000 so'm
function money(usd) {
  if (state.currency === "UZS") {
    const sum = Math.round((usd * (agency?.usd_rate || 12850)) / 1000) * 1000;
    return String(sum).replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " so'm";
  }
  return "$" + Number(usd).toLocaleString("en-US");
}

function noImg(img) {
  img.parentNode.classList.add("noimg");
  img.remove();
}
const imgTag = (src, alt = "") => (src ? `<img src="${esc(src)}" alt="${esc(alt)}" loading="lazy" onerror="noImg(this)">` : "");

const firstName = () => state.user.name.trim().split(/\s+/)[0] || "Mehmon";
const initials = () => state.user.name.trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase() || "?";

// Supabase xatolarini o'zbekchaga o'giramiz
function errText(e) {
  const m = e?.message || String(e);
  if (/Invalid login credentials/i.test(m)) return "Email yoki parol noto'g'ri (yoki bu email bilan hali ro'yxatdan o'tilmagan)";
  if (/Email not confirmed/i.test(m)) return "Avval emailingizni tasdiqlang — pochtangizga xat yuborilgan";
  if (/already registered/i.test(m)) return "Bu email bilan allaqachon ro'yxatdan o'tilgan";
  if (/Password should be at least/i.test(m)) return "Parol kamida 6 ta belgidan iborat bo'lsin";
  if (/Unable to validate email|invalid format/i.test(m)) return "Email manzil noto'g'ri";
  if (/email rate limit/i.test(m)) return "Supabase soatiga faqat bir necha xat yuboradi. Biroz kutib turing yoki adminga murojaat qiling";
  if (/rate limit|too many|security purposes/i.test(m)) return "Juda ko'p urinish (Supabase cheklovi). Taxminan 1 soat kuting yoki admin hisobni Supabase panelidan yaratsin";
  if (/Failed to fetch|NetworkError|Load failed/i.test(m)) return "Serverga ulanib bo'lmadi. Internetni tekshiring";
  if (/duplicate key.*slug|agencies_slug_key/i.test(m)) return "Bu sayt manzili band — boshqasini tanlang";
  if (/row-level security|permission denied/i.test(m)) return "Bunga ruxsatingiz yo'q";
  return m;
}

// ---------- holat (state) ----------
const blankState = () => ({
  user: { id: null, name: "", email: "", phone: "" },
  role: "customer", // customer | admin (sayt egasi) | super
  favs: [],
  bookings: [],
  payments: [],
  coupons: [],
  cards: [],
  notes: [],
  rewards: [],
  messages: [],
  points: 0,
  subscribed: false,
  notesSeen: "1970-01-01T00:00:00Z",
  msgsSeen: "1970-01-01T00:00:00Z",
  currency: "USD",
  notify: true,
  loggedOut: true,
});
let state = blankState();

const isAdmin = () => state.role === "admin" || state.role === "super";
// Super admin paneli faqat asosiy saytda (mijozlarga yaratilgan saytlarda ko'rinmaydi)
const isSuperHere = () => state.role === "super" && agency?.slug === HOME_SLUG;
const bellUnread = () => state.notify && state.notes.some((n) => new Date(n.created_at) > new Date(state.notesSeen));
const mailUnread = () => state.messages.some((m) => m.from_admin && new Date(m.created_at) > new Date(state.msgsSeen));

// bazadagi qatorlarni saytdagi ko'rinishga o'tkazish
const fromDest = (r) => ({
  id: r.id, name: r.name, country: r.country,
  code: r.code || r.name.slice(0, 3).toUpperCase(),
  rating: Number(r.rating), price: r.price, off: r.off || 0,
  tags: r.tags || [], flight: r.flight || "", img: r.img || "", text: r.description || "", sort: r.sort,
});
const fromBooking = (r) => ({
  id: r.id, user: r.user_id, dest: r.dest_id, place: r.place, type: r.type, title: r.title || "",
  from: r.start_date, nights: r.nights, people: r.people, total: r.total, status: r.status,
});
const fromPayment = (r) => ({ date: r.created_at.slice(0, 10), text: r.text, amount: r.amount });
const fromCard = (r) => ({ id: r.id, brand: r.brand, num: r.masked, exp: r.exp, color: r.color });
const findBooking = (id) => state.bookings.find((b) => String(b.id) === String(id));

// sahifa ichidagi vaqtinchalik holatlar
let homeFilter = "all";
let showAll = false;
let mode = "flight";
let trip = "round";
let bFilter = "all";
let detail = null;
let lastResults = [];
let authMode = "login";

// admin.js shu ro'yxatlarga o'z sahifa va amallarini qo'shadi
const PAGE_HOOKS = {};
const EXTRA_ACTIONS = {};
const EXTRA_SUBMITS = {};

// ---------- toast ----------
let toastTimer;
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 3200);
}

// ---------- modal ----------
function openModal(html, wide = false) {
  $("#modalBox").className = "modal-box" + (wide ? " wide" : "");
  $("#modalBox").innerHTML = html;
  $("#modal").classList.add("open");
}
function closeModal() {
  $("#modal").classList.remove("open");
  detail = null;
}
function confirmBox(title, text, action, id, okText) {
  openModal(`
    <h2>${title}</h2>
    <p class="muted">${text}</p>
    <div class="modal-actions">
      <button class="btn ghost" data-action="close">Yo'q</button>
      <button class="btn primary" data-action="${action}" data-id="${id}">${okText}</button>
    </div>`);
}

function chatHtml(list, adminView) {
  if (!list.length) {
    return `<p class="muted chat-empty">${adminView ? "Xabarlar yo'q." : "Hali xabar yo'q. Savolingizni yozing — menejer javob beradi."}</p>`;
  }
  return `<div class="chat">${list.map((m) => `
    <div class="bub ${m.from_admin === adminView ? "me" : ""}">${esc(m.text)}
      <small>${m.from_admin ? "Menejer" : adminView ? "Mijoz" : "Siz"} · ${timeStr(m.created_at)}</small>
    </div>`).join("")}</div>`;
}
function scrollChat() {
  const c = $(".chat");
  if (c) c.scrollTop = c.scrollHeight;
}

// ---------- brend (har saytning o'z nomi va rangi) ----------
const brandHtml = () =>
  `<span class="brand-mark">${esc((agency.name[0] || "S").toUpperCase())}</span><span>${esc(agency.name)}</span>`;

function applyBrand() {
  document.title = `${agency.name} — sayohat agentligi`;
  document.documentElement.style.setProperty("--accent", agency.accent);
  $("#side .brand").innerHTML = brandHtml();
  $("#sideNoteText").textContent = agency.note;
  $(".side-note").hidden = !agency.note.trim();
}

// =====================================================
//  SAHIFALAR
// =====================================================

function destCard(d) {
  const fav = state.favs.includes(d.id);
  return `
    <article class="dest" data-action="open" data-id="${d.id}">
      <div class="pic" data-name="${esc(d.name)}">
        ${imgTag(d.img, d.name)}
        ${d.off ? `<span class="tag">-${d.off}%</span>` : ""}
        <button class="fav ${fav ? "on" : ""}" data-action="fav" data-id="${d.id}" title="Saqlash">${I.heart}</button>
        <div class="pic-over">
          <small>${I.pin} ${esc(d.country)}</small>
          <h3>${esc(d.name)}</h3>
          <div class="pic-price">
            ${d.off ? `<s>${money(d.price)}</s>` : ""}
            <b>${money(finalPrice(d))}</b><span>dan</span>
          </div>
        </div>
      </div>
      <div class="dest-foot">
        <span class="star">★ ${d.rating}</span>
        <span>${d.flight ? I.plane.replace("<svg", '<svg style="width:13px;height:13px;vertical-align:-2px"') + " " + esc(d.flight) : ""}</span>
        <span class="go-mini">5 kecha →</span>
      </div>
    </article>`;
}

function gridHtml() {
  let list = DESTS.filter((d) => homeFilter === "all" || d.tags.includes(homeFilter));
  if (!list.length) return `<p class="muted">Bu bo'limda hozircha yo'nalish yo'q.</p>`;
  if (!showAll) list = list.slice(0, 6);
  return list.map(destCard).join("");
}

function refreshGrid() {
  const grid = $("#grid");
  if (!grid) return;
  grid.innerHTML = gridHtml();
  $$(".chip[data-f]").forEach((c) => c.classList.toggle("on", c.dataset.f === homeFilter));
  const more = $('[data-action="all"]');
  const total = DESTS.filter((d) => homeFilter === "all" || d.tags.includes(homeFilter)).length;
  more.style.visibility = total > 6 ? "visible" : "hidden";
  more.textContent = showAll ? "Kamroq ko'rsatish ↑" : `Hammasi (${total}) →`;
}

// "Yaqin kunlardagi reyslar" — "Yaqin" belgili yo'nalishlardan
function nearFlights() {
  const near = DESTS.filter((d) => d.tags.includes("near"));
  const list = (near.length ? near : DESTS).slice(0, 4);
  const air = agency.airlines.length ? agency.airlines : ["Aviareys"];
  return list.map((d, i) => ({
    d,
    air: air[i % air.length],
    time: FLIGHT_TIMES[i],
    inDays: 2 + i * 2,
    price: Math.round(d.price * 0.42),
  }));
}

function formFields() {
  const d1 = plusDays(7);
  const d2 = plusDays(12);
  const today = plusDays(0);
  const people = `
    <select name="p">
      <option value="1">1 kishi</option>
      <option value="2" selected>2 kishi</option>
      <option value="3">3 kishi</option>
      <option value="4">4 kishi</option>
    </select>`;

  if (mode === "flight") {
    return `
      <label class="f"><span>Qayerdan</span><input name="from" value="Toshkent" autocomplete="off"></label>
      <button type="button" class="swap" data-action="swap" title="Almashtirish">${I.swap}</button>
      <label class="f"><span>Qayerga</span><input name="to" list="places" placeholder="Shahar nomi" autocomplete="off"></label>
      <label class="f"><span>Ketish</span><input type="date" name="d1" value="${d1}" min="${today}"></label>
      ${trip === "round" ? `<label class="f"><span>Qaytish</span><input type="date" name="d2" value="${d2}" min="${today}"></label>` : ""}
      <label class="f"><span>Yo'lovchi</span>${people}</label>
      <button class="go">${I.search} Qidirish</button>`;
  }
  if (mode === "hotel") {
    return `
      <label class="f"><span>Shahar</span><input name="to" list="places" placeholder="Shahar nomi" autocomplete="off"></label>
      <label class="f"><span>Kirish</span><input type="date" name="d1" value="${d1}" min="${today}"></label>
      <label class="f"><span>Chiqish</span><input type="date" name="d2" value="${d2}" min="${today}"></label>
      <label class="f"><span>Mehmonlar</span>${people}</label>
      <button class="go">${I.search} Qidirish</button>`;
  }
  return `
    <label class="f"><span>Yo'nalish</span><input name="to" list="places" placeholder="Shahar nomi" autocomplete="off"></label>
    <label class="f"><span>Uchish sanasi</span><input type="date" name="d1" value="${d1}" min="${today}"></label>
    <label class="f"><span>Davomiyligi</span>
      <select name="n">
        <option value="5">5 kecha</option>
        <option value="7" selected>7 kecha</option>
        <option value="10">10 kecha</option>
        <option value="14">14 kecha</option>
      </select>
    </label>
    <label class="f"><span>Kishi</span>${people}</label>
    <button class="go">${I.search} Turlarni ko'rish</button>`;
}

function pageHome() {
  const modeBtn = (m, icon, label) =>
    `<button class="mode ${mode === m ? "on" : ""}" data-action="mode" data-m="${m}">${I[icon]} ${label}</button>`;
  const chip = (f, label) => `<button class="chip ${homeFilter === f ? "on" : ""}" data-action="filter" data-f="${f}">${label}</button>`;

  const hero = `
    <section class="hero">
      <div class="hero-photo">${imgTag(agency.hero_img)}</div>
      <div class="hero-in">
        <span class="kicker">${I.plane} ${esc(agency.tagline)}</span>
        <h1 class="giant">${esc(agency.name)}</h1>
        <p>${esc(agency.hero_text)}</p>
      </div>
    </section>

    <section class="finder">
      <div class="finder-top">
        <div class="modes">
          ${modeBtn("flight", "plane", "Aviabilet")}
          ${modeBtn("hotel", "bed", "Mehmonxona")}
          ${modeBtn("tour", "map", "Tur paket")}
        </div>
        <select class="trip ${mode === "flight" ? "" : "hidden"}" id="tripSel">
          <option value="round" ${trip === "round" ? "selected" : ""}>Borish-qaytish</option>
          <option value="one" ${trip === "one" ? "selected" : ""}>Bir tomonga</option>
        </select>
      </div>
      <form id="searchForm" class="finder-form" autocomplete="off">${formFields()}</form>
      <datalist id="places">${DESTS.map((d) => `<option value="${esc(d.name)}">`).join("")}</datalist>
    </section>

    <div class="perks">
      ${[
        ["check", "Eng yaxshi narx", "Arzonini topsangiz, farqini qaytaramiz"],
        ["phone", "24/7 yordam", "Kechasi ham javob beramiz"],
        ["wallet", "Xavfsiz to'lov", "Uzcard, Humo, Visa"],
        ["swap", "Moslashuvchan", "Sanani o'zgartirish oson"],
      ].map(([ic, t, s]) => `<div class="perk"><i>${I[ic]}</i><div><b>${t}</b><span>${s}</span></div></div>`).join("")}
    </div>`;

  // hali birorta yo'nalish qo'shilmagan yangi sayt
  if (!DESTS.length) {
    return `${hero}
      <div class="empty" style="margin-top:28px">
        <span class="hand">sayt endigina ochildi</span>
        <p>${isAdmin()
          ? "Birinchi yo'nalishlaringizni qo'shing — ular shu yerda narxlari bilan chiqadi."
          : "Yo'nalishlar tez orada qo'shiladi. Savollaringiz bo'lsa, menejerga yozing."}</p>
        ${isAdmin()
          ? `<button class="btn primary" data-go="admin">Boshqaruv paneliga o'tish</button>`
          : `<button class="btn primary" data-action="chat">Menejerga yozish</button>`}
      </div>`;
  }

  const popular = DESTS.filter((d) => d.tags.includes("popular"));
  const featured = [...popular, ...DESTS.filter((d) => !popular.includes(d))].slice(0, 2);

  const city = (d, label) => `
    <article class="city" data-action="open" data-id="${d.id}">
      ${imgTag(d.img, d.name)}
      <div class="city-in">
        <span class="pill">${label}</span>
        <h3>${esc(d.name)}</h3>
        <small>${esc(d.country)}</small>
        <div class="cp">
          ${d.off ? `<s>${money(d.price)}</s>` : ""}
          <b>${money(finalPrice(d))}</b> <small>dan</small>
        </div>
        <span class="btn">Bron qilish</span>
      </div>
    </article>`;

  const flights = nearFlights().map((f, i) => `
    <div class="flight-row">
      <div class="codes">TAS ${I.plane} ${esc(f.d.code)}</div>
      <div class="when">
        <b>${niceDate(plusDays(f.inDays))}, ${f.time}</b>
        <p>${esc(f.air)}${f.d.flight ? " · " + esc(f.d.flight) : ""}</p>
      </div>
      <span class="price">${money(f.price)}</span>
      <button class="btn" data-action="quick" data-i="${i}">Olish</button>
    </div>`).join("");

  const offerList = DESTS.filter((d) => d.off);
  const offers = offerList.length
    ? offerList.map((d) => `
      <button class="offer" data-action="open" data-id="${d.id}">
        <div class="pic" data-name="${esc(d.name)}">${imgTag(d.img, d.name)}</div>
        <div>
          <h4>${esc(d.name)}</h4>
          <p>${money(finalPrice(d))} dan · 5 kecha</p>
        </div>
        <span class="off">-${d.off}%</span>
      </button>`).join("")
    : `<p class="muted">Hozircha chegirmalar yo'q — tez orada bo'ladi.</p>`;

  return `${hero}
    <div class="feature">
      ${featured[0] ? city(featured[0], "Eng mashhur") : ""}
      ${featured[1] ? city(featured[1], "Ko'p sotilgan") : ""}
      <section class="excl">
        ${I.plane.replace("<svg", '<svg class="bgplane"')}
        <h3>Maxsus takliflar</h3>
        ${state.subscribed
          ? `<p>Siz obuna bo'lgansiz. Kupon «Bonuslar» bo'limida turibdi.</p>
             <span class="big">${I.check.replace("<svg", '<svg style="width:40px;height:40px"')}</span>`
          : `<p>Obuna bo'ling va birinchi broningizga</p>
             <span class="big">20% chegirma</span>
             <form class="sub" id="subForm">
               <input name="email" type="email" placeholder="Email manzilingiz" value="${esc(state.user.email)}">
               <button>Olish</button>
             </form>`}
      </section>
    </div>

    <section class="block" id="popular">
      <div class="block-head">
        <div>
          <h2>Yo'nalishlar</h2>
          <span class="hand small">narxlar 1 kishi, 5 kecha uchun</span>
        </div>
        <button class="link" data-action="all"></button>
      </div>
      <div class="chips">
        ${chip("all", "Hammasi")}
        ${chip("popular", "Mashhur")}
        ${chip("near", "Yaqin")}
        ${chip("offer", "Chegirmada")}
      </div>
      <div class="grid" id="grid"></div>
    </section>

    <div class="two">
      <section class="block">
        <div class="block-head">
          <h2>Yaqin kunlardagi reyslar</h2>
          <span class="hand small">bir tomonga</span>
        </div>
        ${flights}
      </section>
      <section class="block">
        <div class="block-head">
          <h2>Maxsus takliflar</h2>
          <button class="link" data-action="offers">Hammasi →</button>
        </div>
        ${offers}
      </section>
    </div>

    ${agency.airlines.length ? `
      <section class="airlines">
        <span class="hand small">qaysi aviakompaniyalar bilan uchasiz:</span>
        ${agency.airlines.map((a) => `<b>${esc(a)}</b>`).join("")}
      </section>` : ""}`;
}

function pageResults(q) {
  const m = q.get("mode") || "flight";
  const to = (q.get("to") || "").trim();
  const from = (q.get("from") || "Toshkent").trim();
  if (!to) return pageHome();
  const d1 = q.get("d1") || plusDays(7);
  const d2 = q.get("d2") || plusDays(12, d1);
  const people = Number(q.get("p")) || 1;
  const nights = Math.max(1, daysBetween(d1, d2));

  const d = DESTS.find((x) => x.name.toLowerCase() === to.toLowerCase()) ||
            DESTS.find((x) => x.name.toLowerCase().includes(to.toLowerCase()));
  const place = d ? d.name : to.charAt(0).toUpperCase() + to.slice(1);
  const base = d ? finalPrice(d) : 350;
  const air = (i, fallback) => agency.airlines[i] || fallback;

  let options, icon, title, typeName;
  const oneWay = m === "flight" && q.get("trip") === "one";

  if (m === "flight") {
    typeName = "Aviabilet";
    icon = I.plane;
    title = `${esc(from)} → ${esc(place)}`;
    options = [
      { title: air(0, "To'g'ridan-to'g'ri reys"), sub: "07:40 · to'g'ridan-to'g'ri · 23 kg bagaj", k: 0.45 },
      { title: air(1, "Kunduzgi reys"), sub: "13:25 · to'g'ridan-to'g'ri · 20 kg bagaj", k: 0.38 },
      { title: air(2, "Arzon reys"), sub: "21:10 · 1 ta o'tish · faqat qo'l yuki", k: 0.31 },
    ].map((o) => ({
      ...o,
      total: Math.round(base * o.k * (oneWay ? 0.55 : 1)) * people,
      note: `${people} kishi, ${oneWay ? "bir tomonga" : "borish-qaytish"}`,
    }));
  } else if (m === "hotel") {
    typeName = "Mehmonxona";
    icon = I.bed;
    title = `${esc(place)} mehmonxonalari`;
    const rooms = Math.ceil(people / 2);
    options = [
      { title: `${place} Grand Hotel`, sub: "★★★★★ · nonushta bilan · basseyn", k: 0.22 },
      { title: "City Inn", sub: "★★★★ · shahar markazida", k: 0.14 },
      { title: "Kichik mehmon uyi", sub: "★★★ · arzon va shinam", k: 0.08 },
    ].map((o) => ({ ...o, total: Math.round(base * o.k) * nights * rooms, note: `${nights} kecha, ${rooms} xona` }));
  } else {
    typeName = "Tur paket";
    icon = I.map;
    title = `${esc(place)} turlari`;
    options = [
      { title: "Ekonom", sub: "3★ mehmonxona · nonushta · transfer", k: 0.8 },
      { title: "Standart", sub: "4★ mehmonxona · nonushta · transfer · sug'urta", k: 1 },
      { title: "Premium", sub: "5★ mehmonxona · hammasi kiritilgan · ekskursiya", k: 1.5 },
    ].map((o) => ({ ...o, total: Math.round(((base * o.k * nights) / 5) * people), note: `${nights} kecha, ${people} kishi` }));
  }

  options.forEach((o) => { o.total = Math.max(1, o.total); });
  const cheapest = Math.min(...options.map((o) => o.total));

  lastResults = options.map((o) => ({
    dest: d ? d.id : null,
    place,
    type: typeName,
    title: o.title + (m === "flight" ? "" : ` — ${o.note}`),
    from: d1,
    nights: m === "flight" ? 0 : nights,
    people,
    total: o.total,
  }));

  const rows = options.map((o, i) => `
    <div class="res ${o.total === cheapest ? "best" : ""}" style="animation-delay:${i * 70}ms">
      ${o.total === cheapest ? '<span class="hand">eng arzoni!</span>' : ""}
      <div class="res-ico">${icon}</div>
      <div>
        <h3>${esc(o.title)}</h3>
        <p>${o.sub}</p>
      </div>
      <div class="res-price">
        <b>${money(o.total)}</b>
        <small>${o.note}</small>
      </div>
      <button class="btn primary" data-action="pick" data-i="${i}">Tanlash</button>
    </div>`).join("");

  return `
    <div class="page-head">
      <button class="back" data-go="home">← Qidiruvga qaytish</button>
      <h1>${title}</h1>
      <p>${oneWay ? niceDate(d1) : `${niceDate(d1)} — ${niceDate(d2)}`} · ${people} kishi · ${options.length} ta variant topildi</p>
    </div>
    ${rows}
    ${d ? `
      <section class="block">
        <div class="row-between">
          <div>
            <h2 style="font-size:19px">${esc(d.name)} haqida</h2>
            <p class="muted" style="margin-top:4px">${esc(d.text)}</p>
          </div>
          <button class="btn" data-action="open" data-id="${d.id}">Batafsil</button>
        </div>
      </section>` : ""}`;
}

function pageFind(q) {
  const text = (q.get("q") || "").trim().toLowerCase();
  const list = DESTS.filter((d) => (d.name + " " + d.country).toLowerCase().includes(text));
  return `
    <div class="page-head">
      <button class="back" data-go="home">← Bosh sahifa</button>
      <h1>«${esc(q.get("q") || "")}» bo'yicha qidiruv</h1>
      <p>${list.length} ta yo'nalish topildi</p>
    </div>
    ${list.length
      ? `<div class="grid">${list.map(destCard).join("")}</div>`
      : `<div class="empty">
           <span class="hand">hmm, bunaqa joy topilmadi</span>
           <p>${DESTS.length ? `Bizda ${DESTS.map((d) => esc(d.name)).slice(0, 5).join(", ")} va boshqa yo'nalishlar bor.` : "Yo'nalishlar tez orada qo'shiladi."}</p>
           <button class="btn primary" data-go="home">Bosh sahifa</button>
         </div>`}`;
}

function ticket(b) {
  const labels = { pending: "To'lov kutilmoqda", paid: "Tasdiqlangan", cancelled: "Bekor qilingan" };
  let btns = "";
  if (b.status === "pending") {
    btns = `<button class="btn primary" data-action="pay" data-id="${b.id}">To'lash</button>
            <button class="btn danger" data-action="cancel" data-id="${b.id}">Bekor qilish</button>`;
  } else if (b.status === "paid") {
    btns = `<button class="btn danger" data-action="cancel" data-id="${b.id}">Bekor qilish</button>`;
  } else {
    btns = `<button class="btn ghost" data-action="remove" data-id="${b.id}">${I.trash} O'chirish</button>`;
  }
  return `
    <div class="ticket st-${b.status}">
      <div class="t-main">
        <span class="t-type">${esc(b.type)}</span>
        <h3>Toshkent → ${esc(b.place)}</h3>
        <p>${esc(b.title)}</p>
        <div class="t-meta">
          <span>Sana<b>${niceDate(b.from)}</b></span>
          ${b.nights ? `<span>Kecha<b>${b.nights}</b></span>` : ""}
          <span>Kishi<b>${b.people}</b></span>
        </div>
      </div>
      <div class="t-side">
        <small>B-${b.id}</small>
        <span class="t-price">${money(b.total)}</span>
        <span class="status">${labels[b.status]}</span>
        <div class="t-btns">${btns}</div>
      </div>
    </div>`;
}

function pageBookings() {
  const tabs = [["all", "Hammasi"], ["pending", "To'lanmagan"], ["paid", "To'langan"], ["cancelled", "Bekor qilingan"]];
  const list = state.bookings.filter((b) => bFilter === "all" || b.status === bFilter).slice().reverse();

  return `
    <div class="page-head">
      <h1>Bronlarim</h1>
      <p>Hamma safarlaringiz shu yerda. To'lanmaganlarini 24 soat ichida to'lashni unutmang.</p>
    </div>
    <div class="chips">
      ${tabs.map(([f, l]) => `<button class="chip ${bFilter === f ? "on" : ""}" data-action="bfilter" data-f="${f}">${l}</button>`).join("")}
    </div>
    ${list.length
      ? `<div class="tickets">${list.map(ticket).join("")}</div>`
      : `<div class="empty">
           <span class="hand">bu yer hozircha bo'm-bo'sh</span>
           <p>Yangi safar rejalashtiramizmi?</p>
           <button class="btn primary" data-go="home">Yo'nalish tanlash</button>
         </div>`}`;
}

function pageFavorites() {
  const list = state.favs.map(byId).filter(Boolean);
  return `
    <div class="page-head">
      <h1>Saqlanganlar</h1>
      <p>Yurakchani bosib saqlagan joylaringiz.</p>
    </div>
    ${list.length
      ? `<div class="grid">${list.map(destCard).join("")}</div>`
      : `<div class="empty">
           <span class="hand">hali hech narsa saqlanmagan</span>
           <p>Yoqqan joyingizdagi ♡ belgisini bosing — shu yerda paydo bo'ladi.</p>
           <button class="btn primary" data-go="home">Yo'nalishlarni ko'rish</button>
         </div>`}`;
}

function pagePayments() {
  const cards = state.cards.map((c) => `
    <div class="bank ${c.color}">
      <div class="row-between">
        <b>${esc(c.brand)}</b>
        <button class="mini" data-action="del-card" data-id="${c.id}" title="O'chirish">${I.trash}</button>
      </div>
      <p class="num">${esc(c.num)}</p>
      <div class="row-between">
        <small>${esc(state.user.name.toUpperCase())}</small>
        <small>${esc(c.exp)}</small>
      </div>
    </div>`).join("");

  const rows = state.payments.map((p) => `
    <tr>
      <td>${niceDate(p.date)}</td>
      <td>${esc(p.text)}</td>
      <td class="amt ${p.amount < 0 ? "refund" : ""}">${p.amount < 0 ? "+" + money(-p.amount) + " qaytarildi" : "−" + money(p.amount)}</td>
    </tr>`).join("");

  return `
    <div class="page-head">
      <h1>To'lovlar</h1>
      <p>Kartalaringiz va to'lovlar tarixi. Karta raqami to'liq saqlanmaydi.</p>
    </div>
    <div class="cards-row">
      ${cards}
      <button class="add-card" data-action="add-card">${I.plus} Karta qo'shish</button>
    </div>
    <section class="block">
      <div class="block-head"><h2>To'lovlar tarixi</h2></div>
      ${rows
        ? `<div class="tbl-wrap"><table><thead><tr><th>Sana</th><th>Nima uchun</th><th style="text-align:right">Summa</th></tr></thead><tbody>${rows}</tbody></table></div>`
        : `<p class="muted">Hali to'lov qilinmagan.</p>`}
    </section>`;
}

function pageHelp() {
  const faq = Array.isArray(agency.faq) ? agency.faq : [];
  const contacts = [
    agency.phone && `<li>${I.phone} ${esc(agency.phone)}</li>`,
    agency.telegram && `<li>${I.send} Telegram: ${esc(agency.telegram)}</li>`,
    agency.address && `<li>${I.pin} ${esc(agency.address)}</li>`,
  ].filter(Boolean).join("");

  return `
    <div class="page-head">
      <h1>Yordam markazi</h1>
      <p>Savolingiz bormi? Avval shu yerdan qarab ko'ring, topilmasa — yozing.</p>
    </div>
    <div class="help-grid">
      <section class="block">
        <div class="block-head"><h2>Ko'p beriladigan savollar</h2></div>
        ${faq.length
          ? faq.map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join("")
          : `<p class="muted">Savol-javoblar hali qo'shilmagan. Menejerga yozing — tez javob beramiz.</p>`}
      </section>
      <section class="block">
        <div class="block-head">
          <h2>Bizga yozing</h2>
          <span class="hand small">15 daqiqada javob</span>
        </div>
        <form id="contactForm" class="form">
          <label class="input">Mavzu
            <select name="topic">
              <option>Bron bo'yicha</option>
              <option>To'lov bo'yicha</option>
              <option>Viza bo'yicha</option>
              <option>Boshqa</option>
            </select>
          </label>
          <label class="input">Xabar<textarea name="text" placeholder="Savolingizni yozing..." maxlength="1900"></textarea></label>
          <button class="btn primary wide">${I.send} Yuborish</button>
          <button type="button" class="btn ghost wide" data-action="chat">Avvalgi suhbatni ochish</button>
        </form>
        ${contacts ? `<ul class="contacts">${contacts}</ul>` : ""}
      </section>
    </div>`;
}

function pageRewards() {
  const pts = state.points;
  let cur = TIERS[0];
  let next = null;
  TIERS.forEach((t, i) => {
    if (pts >= t[1]) { cur = t; next = TIERS[i + 1] || null; }
  });
  const pct = next ? Math.round(((pts - cur[1]) / (next[1] - cur[1])) * 100) : 100;

  return `
    <div class="page-head">
      <h1>Bonuslar</h1>
      <p>Har bir to'langan $1 uchun 1 ball. Ballarni sovg'alarga almashtiring.</p>
    </div>
    <div class="two">
      <div>
        <div class="points">
          <span class="tier">${cur[0]} daraja</span>
          <big>${pts.toLocaleString("en-US")}</big>
          <span>bonus ball</span>
          <div class="bar"><i style="width:${pct}%"></i></div>
          <p>${next ? `${next[0]} darajaga yana <b>${next[1] - pts}</b> ball qoldi` : "Siz eng yuqori darajadasiz!"}</p>
        </div>
        ${state.coupons.length ? `
          <section class="block">
            <div class="block-head"><h2>Kuponlarim</h2><span class="hand small">bosing — nusxalanadi</span></div>
            ${state.coupons.map((c) => `<button class="coupon" data-action="copy" data-code="${esc(c.code)}">${esc(c.code)} · ${esc(c.name)}</button>`).join("")}
          </section>` : ""}
      </div>
      <section class="block" style="margin-top:0">
        <div class="block-head"><h2>Sovg'alar</h2></div>
        ${state.rewards.length
          ? state.rewards.map((r) => `
            <div class="reward">
              <span class="ri">${I[r.icon] || I.gift}</span>
              <div><b>${esc(r.name)}</b><br><small>${r.cost} ball</small></div>
              <button class="btn" data-action="redeem" data-id="${r.id}" ${pts < r.cost ? "disabled" : ""}>Olish</button>
            </div>`).join("")
          : `<p class="muted">Sovg'alar tez orada qo'shiladi.</p>`}
      </section>
    </div>`;
}

function pageSettings() {
  const u = state.user;
  return `
    <div class="page-head">
      <h1>Sozlamalar</h1>
      <p>Profil ma'lumotlari va sayt sozlamalari.</p>
    </div>
    <div class="set-grid">
      <section class="block">
        <div class="block-head"><h2>Profil</h2></div>
        <form id="settingsForm" class="form">
          <label class="input">Ism familiya<input name="name" value="${esc(u.name)}"></label>
          <div class="form-row">
            <label class="input">Email<input value="${esc(u.email)}" disabled title="Email o'zgartirilmaydi"></label>
            <label class="input">Telefon<input name="phone" value="${esc(u.phone)}" placeholder="+998 __ ___ __ __"></label>
          </div>
          <div><button class="btn primary">Saqlash</button></div>
        </form>
      </section>
      <section class="block">
        <div class="block-head"><h2>Sayt</h2></div>
        <div class="toggle">
          <div><b>Valyuta</b><p>Narxlar qaysi valyutada ko'rinsin</p></div>
          <select id="currencySel">
            <option value="USD" ${state.currency === "USD" ? "selected" : ""}>Dollar ($)</option>
            <option value="UZS" ${state.currency === "UZS" ? "selected" : ""}>So'm</option>
          </select>
        </div>
        <div class="toggle">
          <div><b>Bildirishnomalar</b><p>Chegirmalar va yangiliklar haqida</p></div>
          <label class="sw"><input type="checkbox" id="notifySw" ${state.notify ? "checked" : ""}><span></span></label>
        </div>
      </section>
    </div>`;
}

function pageLogin() {
  const signup = authMode === "signup";
  return `
    <div class="login">
      <form class="login-box form" id="loginForm">
        <div class="brand">${brandHtml()}</div>
        <span class="hand">${signup ? "keling, tanishamiz!" : "qaytganingizdan xursandmiz!"}</span>
        <div class="chips" style="margin:0">
          <button type="button" class="chip ${signup ? "" : "on"}" data-action="auth-mode" data-m="login">Kirish</button>
          <button type="button" class="chip ${signup ? "on" : ""}" data-action="auth-mode" data-m="signup">Ro'yxatdan o'tish</button>
        </div>
        ${signup ? `<label class="input">Ism familiya<input name="name" autocomplete="name" placeholder="Ali Valiyev"></label>` : ""}
        <label class="input">Email<input name="email" type="email" autocomplete="email" placeholder="siz@mail.uz"></label>
        <label class="input">Parol<input name="pass" type="password" autocomplete="${signup ? "new-password" : "current-password"}" placeholder="kamida 6 ta belgi"></label>
        <button class="btn primary wide">${signup ? "Ro'yxatdan o'tish" : "Kirish"}</button>
      </form>
    </div>`;
}

const loadingHtml = () => `<div class="login"><span class="hand" style="font-size:32px">yuklanmoqda...</span></div>`;

function notFoundHtml() {
  return `
    <div class="login">
      <div class="login-box">
        <h2>Sayt topilmadi</h2>
        <p class="muted" style="margin:8px 0 16px">«${esc(AGENCY_SLUG)}» manzilli sayt yo'q yoki vaqtincha to'xtatilgan.</p>
        <button class="btn primary" onclick="location.href=location.href.split(/[?#]/)[0]">Asosiy saytga o'tish</button>
      </div>
    </div>`;
}

function setupErrorHtml(e) {
  const needSql = /does not exist|Could not find the (table|function)|schema cache|PGRST20|42P01|42883|column .* does not exist/i.test(e?.message || "");
  return `
    <div class="login">
      <div class="login-box">
        <h2>Bazaga ulanib bo'lmadi</h2>
        <p class="muted" style="margin:8px 0 14px">
          ${needSql
            ? "Baza yangilanmagan. <b>supabase/02_multi_agency.sql</b> faylini Supabase → SQL Editor'da ishga tushiring, keyin sahifani yangilang."
            : esc(errText(e))}
        </p>
        <div class="modal-actions" style="justify-content:flex-start">
          <button class="btn primary" onclick="location.reload()">Qayta urinish</button>
          <button class="btn ghost" data-action="logout-yes">Chiqish</button>
        </div>
      </div>
    </div>`;
}

// =====================================================
//  SAHIFA ALMASHISH (#hash orqali — orqaga tugmasi ham ishlaydi)
// =====================================================
const PAGES = {
  home: pageHome,
  results: pageResults,
  find: pageFind,
  bookings: pageBookings,
  favorites: pageFavorites,
  payments: pagePayments,
  help: pageHelp,
  rewards: pageRewards,
  settings: pageSettings,
};
let currentPage = "home";

function go(page, query) {
  const hash = "#" + page + (query ? "?" + query : "");
  if (location.hash === hash) render();
  else location.hash = hash;
}

function render() {
  if (!agency) return;
  if (state.loggedOut) {
    document.body.classList.add("out");
    $("#view").innerHTML = pageLogin();
    return;
  }
  document.body.classList.remove("out");

  const [name, query] = location.hash.slice(1).split("?");
  const params = new URLSearchParams(query || "");
  currentPage = PAGES[name] ? name : "home";
  $("#view").innerHTML = PAGES[currentPage](params);

  refreshGrid(); // grid bo'lmasa o'zi hech narsa qilmaydi

  const navKey = ["results", "find"].includes(currentPage) ? "home" : currentPage;
  $$(".nav a").forEach((a) => a.classList.toggle("active", a.dataset.go === navKey));

  updateChrome();
  toggleSide(false);
  window.scrollTo(0, 0);

  if (PAGE_HOOKS[currentPage]) PAGE_HOOKS[currentPage](params);
}

function updateChrome() {
  const h = new Date().getHours();
  $("#greet").textContent = h < 5 ? "Xayrli tun" : h < 12 ? "Xayrli tong" : h < 18 ? "Xayrli kun" : "Xayrli kech";
  $("#helloName").textContent = firstName();
  $("#avatar").textContent = initials();
  $("#curBtn").textContent = state.currency === "USD" ? "$ USD" : "so'm";
  $("#bookCount").textContent = state.bookings.filter((b) => b.status === "pending").length || "";
  $("#favCount").textContent = state.favs.length || "";
  $("#bellDot").hidden = !bellUnread();
  $("#mailDot").hidden = !mailUnread();
  $("#navAdminTitle").hidden = !isAdmin();
  $("#navAdmin").hidden = !isAdmin();
  $("#navSuper").hidden = !isSuperHere();
  // mijoz saytida turgan super admin uchun — asosiy saytga qaytish
  $("#navHome").hidden = !(state.role === "super" && agency.slug !== HOME_SLUG);
  $("#navHome").href = homeLink();
}

function toggleSide(open) {
  $("#side").classList.toggle("open", open);
  $("#shade").classList.toggle("show", open);
}

// ---------- dropdownlar ----------
function closeDrops() {
  $$(".drop.open").forEach((d) => d.classList.remove("open"));
}

function fillDrop(box) {
  const menu = $(".drop-menu", box);
  const k = box.dataset.k;

  if (k === "bell") {
    let body;
    if (!state.notify) body = `<p class="muted" style="padding:10px">Bildirishnomalar o'chirilgan. Sozlamalardan yoqishingiz mumkin.</p>`;
    else if (!state.notes.length) body = `<p class="muted" style="padding:10px">Hozircha yangilik yo'q.</p>`;
    else {
      body = state.notes.slice(0, 6).map((n, i) => `
        <button class="drop-item" data-action="note" data-i="${i}">${I.bell}
          <div><b>${esc(n.title)}</b><span>${esc(n.text)}</span></div>
        </button>`).join("");
    }
    menu.innerHTML = `
      <div class="drop-head">Bildirishnomalar ${state.notes.length ? `<button data-action="read-all">o'qildi deb belgilash</button>` : ""}</div>
      ${body}`;
  }
  if (k === "mail") {
    const last = state.messages.slice(-3).reverse();
    menu.innerHTML = `
      <div class="drop-head">Menejer bilan suhbat</div>
      ${last.length
        ? last.map((m) => `<button class="drop-item" data-action="chat">${I.user}<div><b>${m.from_admin ? "Menejer" : "Siz"}</b><span>${esc(m.text.slice(0, 70))}</span></div></button>`).join("")
        : `<p class="muted" style="padding:6px 10px">Hali xabar yo'q.</p>`}
      <div style="padding:6px"><button class="btn primary wide" data-action="chat">Suhbatni ochish</button></div>`;
  }
  if (k === "me") {
    menu.innerHTML = `
      <div class="drop-head" style="flex-direction:column;align-items:flex-start;gap:0">
        ${esc(state.user.name)}
        <span class="muted" style="font-weight:500;font-size:12.5px">${esc(state.user.email)}</span>
      </div>
      ${isAdmin() ? `<button class="drop-item" data-go="admin">${I.panel}<div><b>Boshqaruv paneli</b></div></button>` : ""}
      ${isSuperHere() ? `<button class="drop-item" data-go="super">${I.crown}<div><b>Super admin</b></div></button>` : ""}
      ${state.role === "super" && agency.slug !== HOME_SLUG
        ? `<a class="drop-item" href="${esc(homeLink())}">${I.crown}<div><b>← Asosiy saytim</b><span>Super admin paneliga qaytish</span></div></a>`
        : ""}
      <button class="drop-item" data-go="settings">${I.user}<div><b>Profil va sozlamalar</b></div></button>
      <button class="drop-item" data-go="bookings">${I.ticket}<div><b>Bronlarim</b></div></button>
      <button class="drop-item" data-go="rewards">${I.gift}<div><b>Bonuslar</b><span>${state.points} ball</span></div></button>
      <button class="drop-item red" data-action="logout">${I.logout}<div><b>Chiqish</b></div></button>`;
  }
}

// ---------- yo'nalish oynasi ----------
function openDest(id) {
  if (!byId(id)) return;
  detail = { id, nights: 5, people: 2 };
  drawDetail();
}

function drawDetail() {
  const d = byId(detail.id);
  const total = Math.max(1, Math.round((finalPrice(d) * detail.people * detail.nights) / 5));
  const fav = state.favs.includes(d.id);
  const stepper = (k, label) => `
    <div class="stepper">
      <span>${label}</span>
      <div>
        <button data-action="step" data-k="${k}" data-d="-1">−</button>
        <b>${detail[k]}</b>
        <button data-action="step" data-k="${k}" data-d="1">+</button>
      </div>
    </div>`;

  openModal(`
    <div class="pic detail-pic" data-name="${esc(d.name)}">
      ${imgTag(d.img, d.name)}
      <button class="x" data-action="close" title="Yopish">${I.x}</button>
    </div>
    <div class="detail-body">
      <div class="row-between">
        <div>
          <h2>${esc(d.name)}</h2>
          <p class="muted">${I.pin} ${esc(d.country)}${d.flight ? ` · ${I.plane} ${esc(d.flight)}` : ""}</p>
        </div>
        <span class="rate">★ ${d.rating}</span>
      </div>
      ${d.text ? `<p>${esc(d.text)}</p>` : ""}
      <ul class="incl">
        <li>${I.check} Aviabilet (borish-qaytish)</li>
        <li>${I.check} Mehmonxona, nonushta</li>
        <li>${I.check} Aeroport transferi</li>
        <li>${I.check} Tibbiy sug'urta</li>
      </ul>
      <div class="steppers">
        ${stepper("nights", "Kecha")}
        ${stepper("people", "Kishi")}
      </div>
      <div class="detail-foot">
        <div>
          <small>Jami narx ${d.off ? `(−${d.off}% chegirma bilan)` : ""}</small>
          <b>${money(total)}</b>
        </div>
        <button class="fav-btn ${fav ? "on" : ""}" data-action="fav" data-id="${d.id}" title="Saqlash">${I.heart}</button>
        <button class="btn primary" data-action="book">Bron qilish</button>
      </div>
    </div>`, true);
}

// =====================================================
//  SUPABASE BILAN ISHLASH
// =====================================================

async function loadAgency() {
  const { data, error } = await db.from("agencies").select(AGENCY_COLS).eq("slug", AGENCY_SLUG).maybeSingle();
  if (error) throw error;
  agency = data;
  if (agency) {
    agency.airlines = agency.airlines || [];
    agency.faq = Array.isArray(agency.faq) ? agency.faq : [];
    applyBrand();
  }
}

async function loadDests() {
  const { data, error } = await db.from("destinations").select("*").eq("agency_id", agency.id).order("sort").order("name");
  if (error) throw error;
  DESTS.splice(0, DESTS.length, ...data.map(fromDest));
}

async function loadAll(user) {
  const a = agency.id;
  const pre = await Promise.all([db.rpc("ensure_customer", { a }), db.rpc("claim_agencies")]);
  for (const r of pre) if (r.error) throw r.error;

  const [prof, cust, role, books, favs, pays, coups, cards, notes, rewards, msgs] = await Promise.all([
    db.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    db.from("customers").select("*").eq("agency_id", a).eq("user_id", user.id).maybeSingle(),
    db.rpc("my_role", { a }),
    db.from("bookings").select("*").eq("agency_id", a).eq("user_id", user.id).order("created_at"),
    db.from("favorites").select("dest_id").eq("agency_id", a),
    db.from("payments").select("*").eq("agency_id", a).eq("user_id", user.id).order("created_at", { ascending: false }),
    db.from("coupons").select("*").eq("agency_id", a).eq("user_id", user.id).order("created_at"),
    db.from("cards").select("*").order("created_at"),
    db.from("notifications").select("*").eq("agency_id", a).order("created_at", { ascending: false }),
    db.from("rewards").select("*").eq("agency_id", a).order("cost"),
    db.from("messages").select("*").eq("agency_id", a).eq("user_id", user.id).order("created_at"),
    loadDests(),
  ]);
  for (const r of [prof, cust, role, books, favs, pays, coups, cards, notes, rewards, msgs]) {
    if (r.error) throw r.error;
  }

  const p = prof.data || {};
  const c = cust.data || {};
  state = blankState();
  state.user = {
    id: user.id,
    email: user.email,
    name: p.name || user.user_metadata?.name || user.email.split("@")[0],
    phone: p.phone || "",
  };
  state.role = role.data || "customer";
  state.currency = p.currency || "USD";
  state.notify = p.notify ?? true;
  state.points = c.points || 0;
  state.subscribed = !!c.subscribed;
  state.notesSeen = c.notes_seen_at || state.notesSeen;
  state.msgsSeen = c.msgs_seen_at || state.msgsSeen;
  state.bookings = books.data.map(fromBooking);
  state.favs = favs.data.map((f) => f.dest_id);
  state.payments = pays.data.map(fromPayment);
  state.coupons = coups.data.map((x) => ({ name: x.name, code: x.code }));
  state.cards = cards.data.map(fromCard);
  state.notes = notes.data;
  state.rewards = rewards.data;
  state.messages = msgs.data;
  state.loggedOut = false;
}

async function reloadPayments() {
  const { data, error } = await db.from("payments").select("*")
    .eq("agency_id", agency.id).eq("user_id", state.user.id).order("created_at", { ascending: false });
  if (error) throw error;
  state.payments = data.map(fromPayment);
}

async function setPref(patch) {
  const { error } = await db.from("profiles").update(patch).eq("id", state.user.id);
  if (error) throw error;
}

async function markSeen(kind) {
  const col = kind === "bell" ? "notes_seen_at" : "msgs_seen_at";
  const now = new Date().toISOString();
  const { error } = await db.from("customers").update({ [col]: now }).eq("agency_id", agency.id).eq("user_id", state.user.id);
  if (error) throw error;
  if (kind === "bell") state.notesSeen = now;
  else state.msgsSeen = now;
  updateChrome();
}

async function boot(user) {
  document.body.classList.add("out");
  $("#view").innerHTML = loadingHtml();
  try {
    await loadAgency();
    if (!agency) {
      $("#view").innerHTML = notFoundHtml();
      return;
    }
    if (!user) {
      state = blankState();
      closeModal();
      render();
      return;
    }
    await loadAll(user);
    render();
  } catch (e) {
    console.error(e);
    state.loggedOut = true;
    $("#view").innerHTML = setupErrorHtml(e);
  }
}

// bir vaqtda ikki marta bosilib ketmasligi uchun
let busy = false;
async function guarded(fn) {
  if (busy) return;
  busy = true;
  document.body.classList.add("busy");
  try {
    await fn();
  } catch (e) {
    console.error(e);
    toast(errText(e));
  } finally {
    busy = false;
    document.body.classList.remove("busy");
  }
}

// ---------- amallar ----------
async function addBooking(b) {
  const { data, error } = await db.from("bookings").insert({
    agency_id: agency.id, dest_id: b.dest, place: b.place, type: b.type, title: b.title,
    start_date: b.from, nights: b.nights, people: b.people, total: b.total,
  }).select().single();
  if (error) throw error;

  state.bookings.push(fromBooking(data));
  closeModal();
  bFilter = "all";
  go("bookings");
  toast(`${b.place} bron qilindi! Endi to'lovni qiling.`);
}

async function toggleFav(id) {
  const on = !state.favs.includes(id);
  const { error } = on
    ? await db.from("favorites").insert({ dest_id: id, agency_id: agency.id })
    : await db.from("favorites").delete().eq("dest_id", id);
  if (error) throw error;

  state.favs = on ? [...state.favs, id] : state.favs.filter((x) => x !== id);
  $$(`.fav[data-id="${id}"], .fav-btn[data-id="${id}"]`).forEach((b) => b.classList.toggle("on", on));
  updateChrome();
  if (currentPage === "favorites") $("#view").innerHTML = pageFavorites();
  toast(on ? `${byId(id).name} saqlanganlarga qo'shildi` : `${byId(id).name} saqlanganlardan olindi`);
}

function openPay(id) {
  const b = findBooking(id);
  if (!state.cards.length) {
    toast("Avval karta qo'shing");
    go("payments");
    return;
  }
  openModal(`
    <h2>To'lov</h2>
    <p class="muted">${esc(b.place)} · ${esc(b.title)}</p>
    <form id="payForm" class="form" data-id="${b.id}" style="margin-top:16px">
      ${state.cards.map((c, i) => `
        <label class="radio-card">
          <input type="radio" name="card" value="${c.id}" ${i === 0 ? "checked" : ""}>
          ${esc(c.brand)} · ${esc(c.num)}
        </label>`).join("")}
      <div class="sum"><span>To'lanadi:</span><b>${money(b.total)}</b></div>
      <div class="sum muted" style="padding-top:0"><span>Bonus:</span><span>+${Math.round(b.total)} ball</span></div>
      <button class="btn primary wide">To'lash</button>
      <button type="button" class="btn ghost wide" data-action="close">Keyinroq</button>
    </form>`);
}

function openCardForm() {
  openModal(`
    <h2>Yangi karta</h2>
    <p class="muted">Uzcard, Humo, Visa yoki Mastercard</p>
    <form id="cardForm" class="form" style="margin-top:16px">
      <label class="input">Karta raqami<input name="cardnum" inputmode="numeric" placeholder="8600 0000 0000 0000" maxlength="19"></label>
      <label class="input">Amal qilish muddati<input name="exp" inputmode="numeric" placeholder="OO/YY" maxlength="5"></label>
      <div class="modal-actions" style="margin-top:6px">
        <button type="button" class="btn ghost" data-action="close">Bekor qilish</button>
        <button class="btn primary">Qo'shish</button>
      </div>
    </form>`);
  setTimeout(() => $('#cardForm [name="cardnum"]').focus(), 50);
}

async function openChat() {
  closeDrops();
  const { data, error } = await db.from("messages").select("*")
    .eq("agency_id", agency.id).eq("user_id", state.user.id).order("created_at");
  if (error) throw error;
  state.messages = data;
  await markSeen("mail");
  drawChat();
}

function drawChat() {
  openModal(`
    <div class="row-between">
      <div><h2>Menejer bilan suhbat</h2><p class="muted">${esc(agency.name)} · odatda 15 daqiqada javob beramiz</p></div>
      <button class="x static" data-action="close">${I.x}</button>
    </div>
    ${chatHtml(state.messages, false)}
    <form id="chatForm" class="form">
      <label class="input">Xabaringiz<textarea name="text" rows="3" maxlength="2000" placeholder="Yozing..."></textarea></label>
      <button class="btn primary wide">${I.send} Yuborish</button>
    </form>`);
  scrollChat();
}

async function sendMessage(text) {
  const { data, error } = await db.from("messages")
    .insert({ agency_id: agency.id, user_id: state.user.id, text })
    .select().single();
  if (error) throw error;
  state.messages.push(data);
}

async function act(a, el) {
  const id = el.dataset.id;

  switch (a) {
    case "menu":
      toggleSide(true);
      break;

    case "auth-mode":
      authMode = el.dataset.m;
      render();
      break;

    case "drop": {
      const box = el.closest(".drop");
      const wasOpen = box.classList.contains("open");
      closeDrops();
      if (!wasOpen) {
        fillDrop(box);
        box.classList.add("open");
      }
      break;
    }
    case "note": {
      const n = state.notes[+el.dataset.i];
      closeDrops();
      await markSeen("bell");
      if (n.dest_id && byId(n.dest_id)) openDest(n.dest_id);
      break;
    }
    case "read-all":
      closeDrops();
      await markSeen("bell");
      toast("Hammasi o'qilgan deb belgilandi");
      break;
    case "chat":
      await openChat();
      break;

    case "currency": {
      const next = state.currency === "USD" ? "UZS" : "USD";
      await setPref({ currency: next });
      state.currency = next;
      render();
      toast(next === "USD" ? "Narxlar endi dollarda" : "Narxlar endi so'mda");
      break;
    }

    case "fav":
      await toggleFav(id);
      break;
    case "open":
      openDest(id);
      break;
    case "filter":
      homeFilter = el.dataset.f;
      refreshGrid();
      break;
    case "all":
      showAll = !showAll;
      refreshGrid();
      break;
    case "offers":
      homeFilter = "offer";
      showAll = true;
      go("home");
      setTimeout(() => $("#popular")?.scrollIntoView({ behavior: "smooth" }), 80);
      break;

    case "mode":
      mode = el.dataset.m;
      $("#searchForm").innerHTML = formFields();
      $$(".mode").forEach((b) => b.classList.toggle("on", b.dataset.m === mode));
      $("#tripSel").classList.toggle("hidden", mode !== "flight");
      break;
    case "swap": {
      const f = $("#searchForm");
      [f.from.value, f.to.value] = [f.to.value, f.from.value];
      break;
    }

    case "quick": {
      const fl = nearFlights()[+el.dataset.i];
      await addBooking({
        dest: fl.d.id, place: fl.d.name, type: "Aviabilet",
        title: `${fl.air}, ${fl.time} (bir tomonga)`,
        from: plusDays(fl.inDays), nights: 0, people: 1,
        total: Math.max(1, fl.price),
      });
      break;
    }
    case "step": {
      const k = el.dataset.k;
      const [min, max] = k === "nights" ? [3, 14] : [1, 8];
      detail[k] = Math.min(max, Math.max(min, detail[k] + Number(el.dataset.d)));
      drawDetail();
      break;
    }
    case "book": {
      const d = byId(detail.id);
      await addBooking({
        dest: d.id, place: d.name, type: "Tur paket",
        title: `${detail.nights} kecha, nonushta bilan`,
        from: plusDays(14), nights: detail.nights, people: detail.people,
        total: Math.max(1, Math.round((finalPrice(d) * detail.people * detail.nights) / 5)),
      });
      break;
    }
    case "pick":
      await addBooking(lastResults[+el.dataset.i]);
      break;

    case "bfilter":
      bFilter = el.dataset.f;
      render();
      break;
    case "pay":
      openPay(id);
      break;
    case "cancel": {
      const b = findBooking(id);
      confirmBox("Bronni bekor qilasizmi?",
        b.status === "paid" ? `${money(b.total)} 3–5 ish kunida kartangizga qaytariladi.` : "Bu bronni keyin tiklab bo'lmaydi.",
        "cancel-yes", id, "Ha, bekor qilish");
      break;
    }
    case "cancel-yes": {
      const b = findBooking(id);
      const { error } = await db.rpc("cancel_booking", { b_id: b.id });
      if (error) throw error;
      if (b.status === "paid") {
        state.points = Math.max(0, state.points - b.total);
        await reloadPayments();
      }
      b.status = "cancelled";
      closeModal();
      render();
      toast("Bron bekor qilindi");
      break;
    }
    case "remove": {
      const { error } = await db.from("bookings").delete().eq("id", id);
      if (error) throw error;
      state.bookings = state.bookings.filter((b) => String(b.id) !== id);
      render();
      toast("Bron ro'yxatdan o'chirildi");
      break;
    }

    case "add-card":
      openCardForm();
      break;
    case "del-card":
      confirmBox("Kartani o'chirasizmi?", "Keyin uni qaytadan qo'shishingiz mumkin.", "del-card-yes", id, "O'chirish");
      break;
    case "del-card-yes": {
      const { error } = await db.from("cards").delete().eq("id", id);
      if (error) throw error;
      state.cards = state.cards.filter((c) => String(c.id) !== id);
      closeModal();
      render();
      toast("Karta o'chirildi");
      break;
    }

    case "redeem": {
      const r = state.rewards.find((x) => String(x.id) === id);
      if (!r || state.points < r.cost) return;
      const { data: code, error } = await db.rpc("redeem_reward", { r_id: r.id });
      if (error) throw error;
      state.points -= r.cost;
      state.coupons.push({ name: r.name, code });
      render();
      toast(`Tabriklaymiz! Kupon: ${code}`);
      break;
    }
    case "copy":
      navigator.clipboard?.writeText(el.dataset.code);
      toast("Nusxalandi: " + el.dataset.code);
      break;

    case "logout":
      closeDrops();
      toggleSide(false);
      confirmBox("Chiqmoqchimisiz?", "Bronlaringiz va bonuslaringiz hisobingizda saqlanib qoladi.", "logout-yes", "", "Chiqish");
      break;
    case "logout-yes":
      closeModal();
      await db.auth.signOut();
      boot(null);
      break;

    case "resend": {
      const opts = location.protocol.startsWith("http") ? { emailRedirectTo: location.href.split("#")[0] } : {};
      const { error } = await db.auth.resend({ type: "signup", email: id, options: opts });
      if (error) throw error;
      closeModal();
      toast("Tasdiqlash xati qayta yuborildi");
      break;
    }

    case "close":
      closeModal();
      break;

    default:
      if (EXTRA_ACTIONS[a]) await EXTRA_ACTIONS[a](el);
  }
}

async function onSubmit(f) {
  const data = Object.fromEntries(new FormData(f));

  switch (f.id) {
    case "loginForm": {
      const email = (data.email || "").trim();
      const password = data.pass || "";
      if (!email) return toast("Emailni kiriting");
      if (password.length < 6) return toast("Parol kamida 6 ta belgidan iborat bo'lsin");

      if (authMode === "signup") {
        const name = (data.name || "").trim();
        if (name.length < 2) return toast("Ismingizni yozing");
        const opts = { data: { name } };
        if (location.protocol.startsWith("http")) opts.emailRedirectTo = location.href.split("#")[0];
        const { data: res, error } = await db.auth.signUp({ email, password, options: opts });
        if (error) throw error;
        if (!res.session) {
          authMode = "login";
          render();
          openModal(`
            <h2>Emailingizni tasdiqlang</h2>
            <p class="muted"><b>${esc(email)}</b> manziliga xat yubordik (Spam papkasini ham tekshiring). Undagi havolani bosing, keyin «Kirish» orqali kiring.</p>
            <div class="modal-actions">
              <button class="btn ghost" data-action="resend" data-id="${esc(email)}">Qayta yuborish</button>
              <button class="btn primary" data-action="close">Tushunarli</button>
            </div>`);
        }
      } else {
        const { error } = await db.auth.signInWithPassword({ email, password });
        if (error && /Email not confirmed/i.test(error.message)) {
          openModal(`
            <h2>Email hali tasdiqlanmagan</h2>
            <p class="muted"><b>${esc(email)}</b> pochtangizga kelgan xatdagi havolani bosing (Spam papkasini ham tekshiring). Keyin shu yerdan qayta kiring.</p>
            <div class="modal-actions">
              <button class="btn ghost" data-action="resend" data-id="${esc(email)}">Xatni qayta yuborish</button>
              <button class="btn primary" data-action="close">Tushunarli</button>
            </div>`);
          return;
        }
        if (error) throw error;
      }
      if (location.hash) history.replaceState(null, "", location.pathname + location.search);
      break;
    }

    case "searchForm": {
      const to = (data.to || "").trim();
      if (!to) {
        toast("Qayerga borishingizni yozing");
        f.to.focus();
        return;
      }
      const d1 = data.d1;
      const oneWay = mode === "flight" && trip === "one";
      const d2 = mode === "tour" || oneWay ? plusDays(Number(data.n) || 1, d1) : data.d2;
      if (!d1 || !d2) return toast("Sanani tanlang");
      if (d1 < plusDays(0)) return toast("O'tib ketgan sanani tanlab bo'lmaydi");
      if (d2 <= d1) return toast("Qaytish sanasi ketish sanasidan keyin bo'lishi kerak");
      if (mode === "flight" && (data.from || "").trim().toLowerCase() === to.toLowerCase()) {
        return toast("Qayerdan va qayerga bir xil bo'lmasin");
      }
      go("results", new URLSearchParams({ mode, to, from: data.from || "Toshkent", d1, d2, p: data.p, trip: oneWay ? "one" : "round" }).toString());
      break;
    }

    case "subForm": {
      const email = (data.email || "").trim();
      if (!/^\S+@\S+\.\S+$/.test(email)) return toast("Email manzilni to'g'ri yozing");
      const { data: code, error } = await db.rpc("subscribe", { a: agency.id, p_email: email });
      if (error) throw error;
      state.subscribed = true;
      state.coupons.push({ name: "Birinchi bronga 20% chegirma", code });
      render();
      toast(`Obuna bo'ldingiz! Kupon: ${code}`);
      break;
    }

    case "topSearch": {
      const q = (data.q || "").trim();
      if (!q) return toast("Shahar yoki davlat nomini yozing");
      go("find", "q=" + encodeURIComponent(q));
      f.reset();
      break;
    }

    case "payForm": {
      const b = findBooking(f.dataset.id);
      const card = state.cards.find((c) => String(c.id) === data.card);
      const { data: pts, error } = await db.rpc("pay_booking", {
        b_id: b.id,
        card_label: `${card.brand} •${card.num.slice(-4)}`,
      });
      if (error) throw error;
      b.status = "paid";
      state.points += pts;
      await reloadPayments();
      closeModal();
      render();
      toast(`To'lov qabul qilindi. +${pts} bonus ball`);
      break;
    }

    case "cardForm": {
      const digits = (data.cardnum || "").replace(/\D/g, "");
      if (digits.length !== 16) return toast("Karta raqami 16 ta raqamdan iborat bo'lishi kerak");
      if (!/^(0[1-9]|1[0-2])\/\d\d$/.test(data.exp)) return toast("Muddatni OO/YY ko'rinishida yozing, masalan 08/27");
      const [mm, yy] = data.exp.split("/").map(Number);
      const now = new Date();
      if (2000 + yy < now.getFullYear() || (2000 + yy === now.getFullYear() && mm < now.getMonth() + 1)) {
        return toast("Bu kartaning muddati o'tib ketgan");
      }
      let brand = "Visa", color = "ink";
      if (digits.startsWith("8600")) { brand = "Uzcard"; color = "teal"; }
      else if (digits.startsWith("9860")) { brand = "Humo"; color = "orange"; }
      else if (digits.startsWith("5")) { brand = "Mastercard"; color = "sun"; }
      else if (!digits.startsWith("4")) { brand = "Karta"; }
      // to'liq raqam hech qayerga yuborilmaydi — faqat birinchi va oxirgi 4 ta raqam
      const { data: row, error } = await db.from("cards").insert({
        brand, masked: `${digits.slice(0, 4)} •••• •••• ${digits.slice(-4)}`, exp: data.exp, color,
      }).select().single();
      if (error) throw error;
      state.cards.push(fromCard(row));
      closeModal();
      render();
      toast(`${brand} karta qo'shildi`);
      break;
    }

    case "contactForm": {
      const text = (data.text || "").trim();
      if (text.length < 5) return toast("Xabarni biroz batafsilroq yozing");
      await sendMessage(`${data.topic}: ${text}`);
      f.text.value = "";
      toast("Rahmat! Xabaringiz menejerga yuborildi.");
      break;
    }

    case "chatForm": {
      const text = (data.text || "").trim();
      if (!text) return toast("Xabar bo'sh bo'lmasin");
      await sendMessage(text);
      drawChat();
      break;
    }

    case "settingsForm": {
      const name = (data.name || "").trim();
      const phone = (data.phone || "").trim();
      if (name.length < 2) return toast("Ismni to'g'ri kiriting");
      await setPref({ name, phone });
      state.user.name = name;
      state.user.phone = phone;
      updateChrome();
      toast("Saqlandi");
      break;
    }

    default:
      if (EXTRA_SUBMITS[f.id]) await EXTRA_SUBMITS[f.id](f, data);
  }
}

// ---------- hodisalar ----------
document.addEventListener("click", (e) => {
  if (e.target === $("#modal")) return closeModal();
  if (e.target === $("#shade")) return toggleSide(false);

  const actionEl = e.target.closest("[data-action]");
  const goEl = e.target.closest("[data-go]");

  if (!e.target.closest(".drop") || (goEl && goEl.closest(".drop-menu"))) closeDrops();

  if (actionEl) {
    e.preventDefault();
    guarded(() => act(actionEl.dataset.action, actionEl));
  } else if (goEl) {
    e.preventDefault();
    closeModal();
    go(goEl.dataset.go);
  }
});

document.addEventListener("submit", (e) => {
  e.preventDefault();
  guarded(() => onSubmit(e.target));
});

document.addEventListener("change", (e) => {
  if (e.target.id === "currencySel") {
    const value = e.target.value;
    guarded(async () => {
      await setPref({ currency: value });
      state.currency = value;
      updateChrome();
      toast(value === "USD" ? "Narxlar endi dollarda" : "Narxlar endi so'mda");
    });
  }
  if (e.target.id === "tripSel") {
    trip = e.target.value;
    $("#searchForm").innerHTML = formFields();
  }
  if (e.target.id === "notifySw") {
    const on = e.target.checked;
    guarded(async () => {
      await setPref({ notify: on });
      state.notify = on;
      updateChrome();
      toast(on ? "Bildirishnomalar yoqildi" : "Bildirishnomalar o'chirildi");
    });
  }
});

// karta raqamini 4 tadan ajratib yozish
document.addEventListener("input", (e) => {
  const el = e.target;
  if (el.name === "cardnum") {
    el.value = el.value.replace(/\D/g, "").slice(0, 16).replace(/(\d{4})(?=\d)/g, "$1 ");
  }
  if (el.name === "exp") {
    let v = el.value.replace(/\D/g, "").slice(0, 4);
    if (v.length > 2) v = v.slice(0, 2) + "/" + v.slice(2);
    el.value = v;
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeModal();
    closeDrops();
    toggleSide(false);
  }
});

window.addEventListener("hashchange", () => {
  if (agency && !state.loggedOut) render();
});

// ---------- ishga tushirish (index.html oxirida chaqiriladi) ----------
function start() {
  $$("[data-icon]").forEach((el) => el.insertAdjacentHTML("afterbegin", I[el.dataset.icon]));
  $("#view").innerHTML = loadingHtml();

  db.auth.onAuthStateChange((event, session) => {
    if (event === "TOKEN_REFRESHED" || event === "USER_UPDATED") return;
    const user = session?.user || null;
    if (user && user.id === state.user.id && !state.loggedOut) return; // allaqachon yuklangan
    // Supabase callback ichida boshqa so'rovni kutmaslikni tavsiya qiladi — shuning uchun setTimeout
    setTimeout(() => boot(user), 0);
  });
}

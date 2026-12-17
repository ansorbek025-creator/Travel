// Boshqaruv paneli (sayt egasi uchun) va Super admin (barcha saytlar)
// script.js'dan keyin yuklanadi va unga o'z sahifalarini qo'shadi.

const ADMIN_TABS = [
  ["settings", "Sayt sozlamalari"],
  ["dests", "Yo'nalishlar"],
  ["bookings", "Bronlar"],
  ["messages", "Xabarlar"],
  ["notes", "Bildirishnomalar"],
  ["rewards", "Sovg'alar"],
  ["subs", "Obunachilar"],
];
const REWARD_ICONS = { gift: "Sovg'a", ticket: "Chipta", plane: "Samolyot", bed: "Mehmonxona" };

let adminTab = "settings";
const adminData = { bookings: [], people: {}, messages: [], subs: [], agencies: [] };
let slugTouched = false;

const inlineLoading = () => `<p class="muted" style="padding:20px 0">yuklanmoqda...</p>`;

function noAccess() {
  return `
    <div class="empty">
      <span class="hand">bu sahifa faqat adminlar uchun</span>
      <p>Sizda bu bo'limga kirish huquqi yo'q.</p>
      <button class="btn primary" data-go="home">Bosh sahifa</button>
    </div>`;
}

function slugify(s) {
  const map = { "ʻ": "", "'": "", "’": "", "ʼ": "" };
  return s.toLowerCase()
    .replace(/[ʻ'’ʼ]/g, (c) => map[c])
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 30);
}

async function loadPeople(ids) {
  const uniq = [...new Set(ids)].filter(Boolean);
  if (!uniq.length) return {};
  const { data, error } = await db.from("profiles").select("id,name,phone").in("id", uniq);
  if (error) throw error;
  return Object.fromEntries(data.map((p) => [p.id, p]));
}
const personName = (id) => adminData.people[id]?.name || "Mijoz";

// =====================================================
//  BOSHQARUV PANELI
// =====================================================

PAGES.admin = (q) => {
  if (!isAdmin()) return noAccess();
  adminTab = q.get("t") || adminTab;
  const link = siteLink(agency.slug);
  return `
    <div class="page-head">
      <h1>Boshqaruv paneli</h1>
      <p>«${esc(agency.name)}» saytini shu yerdan boshqarasiz. Sayt manzili:
        <a class="link" href="${esc(link)}" target="_blank">${esc(link)}</a>
        <button class="link" data-action="copy" data-code="${esc(link)}">nusxalash</button>
      </p>
    </div>
    <div class="chips">
      ${ADMIN_TABS.map(([t, l]) => `<button class="chip ${adminTab === t ? "on" : ""}" data-action="admin-tab" data-t="${t}">${l}</button>`).join("")}
    </div>
    <div id="adminBody">${inlineLoading()}</div>`;
};

PAGE_HOOKS.admin = () => {
  if (isAdmin()) drawAdminTab();
};

async function drawAdminTab() {
  const box = $("#adminBody");
  if (!box) return;
  try {
    const html = await ({
      settings: adminSettings,
      dests: adminDests,
      bookings: adminBookings,
      messages: adminMessages,
      notes: adminNotes,
      rewards: adminRewards,
      subs: adminSubs,
    }[adminTab] || adminSettings)();
    if ($("#adminBody") === box) box.innerHTML = html;
  } catch (e) {
    console.error(e);
    box.innerHTML = `<p class="muted">Xato: ${esc(errText(e))}</p>`;
  }
}

// ---------- sayt sozlamalari ----------
function adminSettings() {
  const a = agency;
  return `
    <section class="block" style="margin-top:0">
      <form id="agencyForm" class="form">
        <div class="form-row">
          <label class="input">Sayt nomi (brend)<input name="name" value="${esc(a.name)}" maxlength="40"></label>
          <label class="input">Asosiy rang<input name="accent" type="color" value="${esc(a.accent)}"></label>
        </div>
        <label class="input">Bosh sahifadagi kichik yozuv<input name="tagline" value="${esc(a.tagline)}" maxlength="80"></label>
        <label class="input">Bosh sahifa matni<input name="hero_text" value="${esc(a.hero_text)}" maxlength="140"></label>
        <label class="input">Bosh sahifa rasmi (internetdagi rasm havolasi)<input name="hero_img" value="${esc(a.hero_img)}"></label>
        <label class="input">Chap menyudagi e'lon (bo'sh qoldirsangiz ko'rinmaydi)<input name="note" value="${esc(a.note)}" maxlength="60"></label>
        <div class="form-row">
          <label class="input">Telefon<input name="phone" value="${esc(a.phone)}" placeholder="+998 __ ___ __ __"></label>
          <label class="input">Telegram<input name="telegram" value="${esc(a.telegram)}" placeholder="@kanal_nomi"></label>
        </div>
        <div class="form-row">
          <label class="input">Manzil<input name="address" value="${esc(a.address)}"></label>
          <label class="input">1 dollar necha so'm<input name="usd_rate" type="number" min="1" value="${a.usd_rate}"></label>
        </div>
        <label class="input">Aviakompaniyalar (vergul bilan ajrating)<input name="airlines" value="${esc(a.airlines.join(", "))}"></label>
        <label class="input">Ko'p beriladigan savollar — har bir qatorga: Savol | Javob
          <textarea name="faq" rows="6" placeholder="Viza kerakmi? | Turkiyaga viza kerak emas.">${esc(a.faq.map((f) => `${f.q} | ${f.a}`).join("\n"))}</textarea>
        </label>
        <div><button class="btn primary">Saqlash</button></div>
      </form>
    </section>`;
}

EXTRA_SUBMITS.agencyForm = async (f, d) => {
  const name = d.name.trim();
  const rate = parseInt(d.usd_rate, 10);
  if (name.length < 2) return toast("Sayt nomini yozing");
  if (!(rate > 0)) return toast("Dollar kursini to'g'ri yozing");
  const patch = {
    name,
    accent: d.accent,
    tagline: d.tagline.trim(),
    hero_text: d.hero_text.trim(),
    hero_img: d.hero_img.trim() || agency.hero_img,
    note: d.note.trim(),
    phone: d.phone.trim(),
    telegram: d.telegram.trim(),
    address: d.address.trim(),
    usd_rate: rate,
    airlines: d.airlines.split(",").map((s) => s.trim()).filter(Boolean),
    faq: d.faq.split("\n")
      .map((line) => line.split("|"))
      .filter((p) => p.length >= 2 && p[0].trim())
      .map(([q, ...rest]) => ({ q: q.trim(), a: rest.join("|").trim() })),
  };
  const { error } = await db.from("agencies").update(patch).eq("id", agency.id);
  if (error) throw error;
  Object.assign(agency, patch);
  applyBrand();
  toast("Saqlandi — saytda darhol ko'rinadi");
};

// ---------- yo'nalishlar ----------
function adminDests() {
  if (!DESTS.length) {
    return `
      <div class="empty">
        <span class="hand">hali yo'nalish yo'q</span>
        <p>Birinchi yo'nalishni qo'shing — u darhol saytda narxi bilan paydo bo'ladi.</p>
        <button class="btn primary" data-action="dest-new">${I.plus} Yo'nalish qo'shish</button>
      </div>`;
  }
  return `
    <div class="row-between" style="margin-bottom:14px;align-items:center">
      <p class="muted">${DESTS.length} ta yo'nalish. Narx — 1 kishi, 5 kecha uchun, dollarda.</p>
      <button class="btn primary" data-action="dest-new">${I.plus} Yangi yo'nalish</button>
    </div>
    <section class="block" style="margin-top:0;padding:8px 16px">
      <div class="tbl-wrap">
        <table class="atable">
          <thead><tr><th></th><th>Nomi</th><th>Narx</th><th>Chegirma</th><th>Belgilar</th><th></th></tr></thead>
          <tbody>
            ${DESTS.map((d) => `
              <tr>
                <td><div class="pic thumb" data-name="${esc(d.name[0] || "?")}">${imgTag(d.img, d.name)}</div></td>
                <td><b>${esc(d.name)}</b><br><small class="muted">${esc(d.country)}</small></td>
                <td>$${d.price}</td>
                <td>${d.off ? d.off + "%" : "—"}</td>
                <td>${d.tags.map((t) => TAG_LABELS[t] || t).join(", ") || "—"}</td>
                <td class="acts">
                  <button class="btn ghost" data-action="dest-edit" data-id="${d.id}">Tahrirlash</button>
                  <button class="btn danger" data-action="dest-del" data-id="${d.id}" title="O'chirish">${I.trash}</button>
                </td>
              </tr>`).join("")}
          </tbody>
        </table>
      </div>
    </section>`;
}

function destFormHtml(d = {}) {
  const tags = d.tags || [];
  return `
    <h2>${d.id ? "Yo'nalishni tahrirlash" : "Yangi yo'nalish"}</h2>
    <form id="destForm" class="form" data-id="${d.id || ""}" style="margin-top:14px">
      <div class="form-row">
        <label class="input">Shahar yoki joy nomi<input name="name" value="${esc(d.name || "")}" maxlength="40"></label>
        <label class="input">Davlat<input name="country" value="${esc(d.country || "")}" maxlength="40"></label>
      </div>
      <div class="form-row">
        <label class="input">Narx, $ (1 kishi, 5 kecha)<input name="price" type="number" min="1" value="${d.price || ""}"></label>
        <label class="input">Chegirma, %<input name="off" type="number" min="0" max="90" value="${d.off || 0}"></label>
      </div>
      <div class="form-row">
        <label class="input">Aeroport kodi<input name="code" maxlength="4" value="${esc(d.code || "")}" placeholder="IST"></label>
        <label class="input">Reyting (1–5)<input name="rating" type="number" step="0.1" min="1" max="5" value="${d.rating || 4.5}"></label>
      </div>
      <label class="input">Parvoz vaqti<input name="flight" value="${esc(d.flight || "")}" placeholder="3 s 50 daq"></label>
      <label class="input">Rasm havolasi<input name="img" value="${esc(d.img || "")}" placeholder="https://..."></label>
      <label class="input">Tavsif<textarea name="description" rows="3" maxlength="400">${esc(d.text || "")}</textarea></label>
      <div class="checks">
        <label><input type="checkbox" name="tag_popular" ${tags.includes("popular") ? "checked" : ""}> Mashhur</label>
        <label><input type="checkbox" name="tag_near" ${tags.includes("near") ? "checked" : ""}> Yaqin</label>
        <span class="muted" style="font-size:12.5px">«Chegirmada» belgisi chegirma qo'yilsa o'zi qo'shiladi</span>
      </div>
      <div class="modal-actions">
        <button type="button" class="btn ghost" data-action="close">Bekor qilish</button>
        <button class="btn primary">Saqlash</button>
      </div>
    </form>`;
}

EXTRA_ACTIONS["admin-tab"] = (el) => go("admin", "t=" + el.dataset.t);
EXTRA_ACTIONS["dest-new"] = () => openModal(destFormHtml());
EXTRA_ACTIONS["dest-edit"] = (el) => openModal(destFormHtml(byId(el.dataset.id)));
EXTRA_ACTIONS["dest-del"] = (el) => {
  const d = byId(el.dataset.id);
  confirmBox(`«${esc(d.name)}» o'chirilsinmi?`, "Saytdan darhol yo'qoladi. Unga qilingan bronlar saqlanib qoladi.", "dest-del-yes", d.id, "O'chirish");
};
EXTRA_ACTIONS["dest-del-yes"] = async (el) => {
  const { error } = await db.from("destinations").delete().eq("id", el.dataset.id);
  if (error) throw error;
  DESTS.splice(DESTS.findIndex((d) => d.id === el.dataset.id), 1);
  state.favs = state.favs.filter((x) => x !== el.dataset.id);
  closeModal();
  drawAdminTab();
  toast("Yo'nalish o'chirildi");
};

EXTRA_SUBMITS.destForm = async (f, d) => {
  const name = d.name.trim();
  const price = parseInt(d.price, 10);
  const off = parseInt(d.off || "0", 10);
  const rating = parseFloat(d.rating || "4.5");
  if (name.length < 2) return toast("Nomini yozing");
  if (!(price > 0)) return toast("Narxni yozing");
  if (!(off >= 0 && off <= 90)) return toast("Chegirma 0 dan 90 gacha bo'lsin");
  if (!(rating >= 1 && rating <= 5)) return toast("Reyting 1 dan 5 gacha bo'lsin");

  const tags = [];
  if (d.tag_popular) tags.push("popular");
  if (d.tag_near) tags.push("near");
  if (off > 0) tags.push("offer");

  const row = {
    name,
    country: d.country.trim(),
    price,
    off,
    rating,
    code: d.code.trim().toUpperCase() || null,
    flight: d.flight.trim(),
    img: d.img.trim(),
    description: d.description.trim(),
    tags,
  };

  const id = f.dataset.id;
  const query = id
    ? db.from("destinations").update(row).eq("id", id)
    : db.from("destinations").insert({ ...row, agency_id: agency.id, sort: DESTS.length + 1 });
  const { data, error } = await query.select().single();
  if (error) throw error;

  const item = fromDest(data);
  const i = DESTS.findIndex((x) => x.id === item.id);
  if (i >= 0) DESTS[i] = item;
  else DESTS.push(item);

  closeModal();
  drawAdminTab();
  toast(id ? "Saqlandi" : `${name} saytga qo'shildi`);
};

// ---------- bronlar ----------
async function adminBookings() {
  const { data, error } = await db.from("bookings").select("*").eq("agency_id", agency.id).order("created_at", { ascending: false });
  if (error) throw error;
  adminData.people = await loadPeople(data.map((b) => b.user_id));
  adminData.bookings = data.map(fromBooking);

  const list = adminData.bookings;
  const paid = list.filter((b) => b.status === "paid");
  const revenue = paid.reduce((s, b) => s + b.total, 0);
  const labels = { pending: "To'lanmagan", paid: "To'langan", cancelled: "Bekor qilingan" };

  return `
    <div class="stats">
      <div class="stat"><b>${list.length}</b><span>jami bron</span></div>
      <div class="stat"><b>${list.filter((b) => b.status === "pending").length}</b><span>to'lov kutilmoqda</span></div>
      <div class="stat"><b>${money(revenue)}</b><span>tushum</span></div>
      <div class="stat"><b>${new Set(list.map((b) => b.user)).size}</b><span>mijoz</span></div>
    </div>
    ${list.length ? `
      <section class="block" style="margin-top:0;padding:8px 16px">
        <div class="tbl-wrap">
          <table class="atable">
            <thead><tr><th>Bron</th><th>Mijoz</th><th>Yo'nalish</th><th>Sana</th><th>Summa</th><th>Holat</th><th></th></tr></thead>
            <tbody>
              ${list.map((b) => `
                <tr class="st-${b.status}">
                  <td><b>B-${b.id}</b><br><small class="muted">${esc(b.type)}</small></td>
                  <td>${esc(personName(b.user))}<br><small class="muted">${esc(adminData.people[b.user]?.phone || "")}</small></td>
                  <td>${esc(b.place)}<br><small class="muted">${esc(b.title)}</small></td>
                  <td>${niceDate(b.from)}<br><small class="muted">${b.people} kishi</small></td>
                  <td><b>${money(b.total)}</b></td>
                  <td><span class="status">${labels[b.status]}</span></td>
                  <td class="acts">
                    ${b.status === "pending" ? `<button class="btn ghost" data-action="adm-paid" data-id="${b.id}">To'landi</button>` : ""}
                    ${b.status !== "cancelled" ? `<button class="btn danger" data-action="adm-cancel" data-id="${b.id}">Bekor</button>` : ""}
                  </td>
                </tr>`).join("")}
            </tbody>
          </table>
        </div>
      </section>`
    : `<div class="empty"><span class="hand">hali bron yo'q</span><p>Mijozlar bron qilganda shu yerda ko'rinadi.</p></div>`}`;
}

EXTRA_ACTIONS["adm-paid"] = (el) =>
  confirmBox("To'langan deb belgilaysizmi?", "Masalan, mijoz ofisda naqd to'lagan bo'lsa. Mijozga bonus ball qo'shiladi.", "adm-paid-yes", el.dataset.id, "Ha, to'landi");
EXTRA_ACTIONS["adm-paid-yes"] = async (el) => {
  const { error } = await db.rpc("pay_booking", { b_id: Number(el.dataset.id), card_label: "Ofisda to'langan" });
  if (error) throw error;
  syncOwnBooking(el.dataset.id, "paid");
  closeModal();
  drawAdminTab();
  toast("Bron to'langan deb belgilandi");
};
EXTRA_ACTIONS["adm-cancel"] = (el) =>
  confirmBox("Bronni bekor qilasizmi?", "To'langan bo'lsa, mijozga qaytarish yoziladi va ballari ayiriladi.", "adm-cancel-yes", el.dataset.id, "Ha, bekor qilish");
EXTRA_ACTIONS["adm-cancel-yes"] = async (el) => {
  const { error } = await db.rpc("cancel_booking", { b_id: Number(el.dataset.id) });
  if (error) throw error;
  syncOwnBooking(el.dataset.id, "cancelled");
  closeModal();
  drawAdminTab();
  toast("Bron bekor qilindi");
};
// admin o'zining broniga tegsa — "Bronlarim"da ham yangilansin
function syncOwnBooking(id, status) {
  const own = findBooking(id);
  if (own) own.status = status;
  updateChrome();
}

// ---------- xabarlar ----------
async function adminMessages() {
  const { data, error } = await db.from("messages").select("*").eq("agency_id", agency.id).order("created_at");
  if (error) throw error;
  adminData.messages = data;
  adminData.people = await loadPeople(data.map((m) => m.user_id));

  const threads = {};
  data.forEach((m) => { (threads[m.user_id] = threads[m.user_id] || []).push(m); });
  const list = Object.entries(threads).sort((a, b) => new Date(b[1].at(-1).created_at) - new Date(a[1].at(-1).created_at));

  if (!list.length) {
    return `<div class="empty"><span class="hand">hali xabar yo'q</span><p>Mijozlar yozganda shu yerda ko'rinadi.</p></div>`;
  }
  return `
    <section class="block" style="margin-top:0;padding:8px 16px">
      ${list.map(([uid, msgs]) => {
        const last = msgs.at(-1);
        const waiting = !last.from_admin;
        return `
          <button class="thread" data-action="adm-thread" data-user="${uid}">
            <span class="avatar sm">${esc(personName(uid)[0] || "?")}</span>
            <div>
              <b>${esc(personName(uid))}</b>
              <span>${last.from_admin ? "Siz: " : ""}${esc(last.text.slice(0, 90))}</span>
            </div>
            <small>${timeStr(last.created_at)}</small>
            ${waiting ? `<span class="status wait">javob kutyapti</span>` : ""}
          </button>`;
      }).join("")}
    </section>`;
}

function drawAdminThread(uid) {
  const msgs = adminData.messages.filter((m) => m.user_id === uid);
  const p = adminData.people[uid] || {};
  openModal(`
    <div class="row-between">
      <div><h2>${esc(p.name || "Mijoz")}</h2><p class="muted">${esc(p.phone || "telefon ko'rsatilmagan")}</p></div>
      <button class="x static" data-action="close">${I.x}</button>
    </div>
    ${chatHtml(msgs, true)}
    <form id="adminReplyForm" class="form" data-user="${uid}">
      <label class="input">Javobingiz<textarea name="text" rows="3" maxlength="2000" placeholder="Yozing..."></textarea></label>
      <button class="btn primary wide">${I.send} Javob yuborish</button>
    </form>`);
  scrollChat();
}

EXTRA_ACTIONS["adm-thread"] = (el) => drawAdminThread(el.dataset.user);

EXTRA_SUBMITS.adminReplyForm = async (f, d) => {
  const text = (d.text || "").trim();
  if (!text) return toast("Javob bo'sh bo'lmasin");
  const uid = f.dataset.user;
  const { data, error } = await db.from("messages")
    .insert({ agency_id: agency.id, user_id: uid, from_admin: true, text })
    .select().single();
  if (error) throw error;
  adminData.messages.push(data);
  if (uid === state.user.id) state.messages.push(data);
  drawAdminThread(uid);
  drawAdminTab();
};

// ---------- bildirishnomalar ----------
function adminNotes() {
  return `
    <div class="two" style="grid-template-columns:1fr 1fr">
      <section class="block" style="margin-top:0">
        <div class="block-head"><h2>Yangi bildirishnoma</h2></div>
        <form id="noteForm" class="form">
          <label class="input">Sarlavha<input name="title" maxlength="120" placeholder="Masalan: Dubay — 20% chegirma"></label>
          <label class="input">Matn<input name="text" maxlength="200" placeholder="Taklif 31-dekabrgacha"></label>
          <label class="input">Bosilganda qaysi yo'nalish ochilsin
            <select name="dest_id">
              <option value="">— hech qaysi —</option>
              ${DESTS.map((d) => `<option value="${d.id}">${esc(d.name)}</option>`).join("")}
            </select>
          </label>
          <button class="btn primary">Yuborish</button>
          <p class="muted" style="font-size:12.5px">Hamma mijozlarda qo'ng'iroqcha belgisida qizil nuqta paydo bo'ladi.</p>
        </form>
      </section>
      <section class="block" style="margin-top:0">
        <div class="block-head"><h2>Yuborilganlar</h2></div>
        ${state.notes.length
          ? state.notes.map((n) => `
            <div class="reward">
              <span class="ri">${I.bell}</span>
              <div><b>${esc(n.title)}</b><br><small>${esc(n.text)} · ${timeStr(n.created_at)}</small></div>
              <button class="btn danger" data-action="note-del" data-id="${n.id}" title="O'chirish">${I.trash}</button>
            </div>`).join("")
          : `<p class="muted">Hali bildirishnoma yo'q.</p>`}
      </section>
    </div>`;
}

EXTRA_SUBMITS.noteForm = async (f, d) => {
  const title = d.title.trim();
  if (!title) return toast("Sarlavhani yozing");
  const { data, error } = await db.from("notifications")
    .insert({ agency_id: agency.id, title, text: d.text.trim(), dest_id: d.dest_id || null })
    .select().single();
  if (error) throw error;
  state.notes.unshift(data);
  drawAdminTab();
  toast("Bildirishnoma yuborildi");
};
EXTRA_ACTIONS["note-del"] = async (el) => {
  const { error } = await db.from("notifications").delete().eq("id", el.dataset.id);
  if (error) throw error;
  state.notes = state.notes.filter((n) => String(n.id) !== el.dataset.id);
  updateChrome();
  drawAdminTab();
  toast("O'chirildi");
};

// ---------- sovg'alar ----------
function adminRewards() {
  return `
    <div class="two" style="grid-template-columns:1fr 1fr">
      <section class="block" style="margin-top:0">
        <div class="block-head"><h2>Yangi sovg'a</h2></div>
        <form id="rewardForm" class="form">
          <label class="input">Nomi<input name="name" maxlength="80" placeholder="Masalan: Aeroportda biznes-zal"></label>
          <div class="form-row">
            <label class="input">Narxi (ball)<input name="cost" type="number" min="1" placeholder="1500"></label>
            <label class="input">Belgi
              <select name="icon">${Object.entries(REWARD_ICONS).map(([k, l]) => `<option value="${k}">${l}</option>`).join("")}</select>
            </label>
          </div>
          <button class="btn primary">Qo'shish</button>
          <p class="muted" style="font-size:12.5px">Mijozlar har $1 uchun 1 ball oladi.</p>
        </form>
      </section>
      <section class="block" style="margin-top:0">
        <div class="block-head"><h2>Sovg'alar ro'yxati</h2></div>
        ${state.rewards.length
          ? state.rewards.map((r) => `
            <div class="reward">
              <span class="ri">${I[r.icon] || I.gift}</span>
              <div><b>${esc(r.name)}</b><br><small>${r.cost} ball</small></div>
              <button class="btn danger" data-action="reward-del" data-id="${r.id}" title="O'chirish">${I.trash}</button>
            </div>`).join("")
          : `<p class="muted">Hali sovg'a yo'q.</p>`}
      </section>
    </div>`;
}

EXTRA_SUBMITS.rewardForm = async (f, d) => {
  const name = d.name.trim();
  const cost = parseInt(d.cost, 10);
  if (!name) return toast("Nomini yozing");
  if (!(cost > 0)) return toast("Ball narxini yozing");
  const { data, error } = await db.from("rewards").insert({ agency_id: agency.id, name, cost, icon: d.icon }).select().single();
  if (error) throw error;
  state.rewards.push(data);
  state.rewards.sort((a, b) => a.cost - b.cost);
  drawAdminTab();
  toast("Sovg'a qo'shildi");
};
EXTRA_ACTIONS["reward-del"] = async (el) => {
  const { error } = await db.from("rewards").delete().eq("id", el.dataset.id);
  if (error) throw error;
  state.rewards = state.rewards.filter((r) => String(r.id) !== el.dataset.id);
  drawAdminTab();
  toast("O'chirildi");
};

// ---------- obunachilar ----------
async function adminSubs() {
  const { data, error } = await db.from("subscribers").select("email,created_at").eq("agency_id", agency.id).order("created_at", { ascending: false });
  if (error) throw error;
  adminData.subs = data;
  if (!data.length) {
    return `<div class="empty"><span class="hand">hali obunachi yo'q</span><p>Bosh sahifadagi «Maxsus takliflar» orqali obuna bo'lganlar shu yerda chiqadi.</p></div>`;
  }
  return `
    <section class="block" style="margin-top:0">
      <div class="block-head">
        <h2>${data.length} ta obunachi</h2>
        <button class="btn ghost" data-action="copy" data-code="${esc(data.map((s) => s.email).join(", "))}">${I.copy} Hammasini nusxalash</button>
      </div>
      <div class="tbl-wrap">
        <table class="atable">
          <thead><tr><th>Email</th><th>Sana</th></tr></thead>
          <tbody>${data.map((s) => `<tr><td>${esc(s.email)}</td><td>${niceDate(s.created_at)}</td></tr>`).join("")}</tbody>
        </table>
      </div>
    </section>`;
}

// =====================================================
//  SUPER ADMIN — yangi saytlar yaratish
// =====================================================

PAGES.super = () => {
  if (!isSuperHere()) return noAccess();
  slugTouched = false;
  return `
    <div class="page-head">
      <h1>Super admin</h1>
      <p>Mijozlaringiz uchun alohida travel saytlar yarating. Har bir sayt bo'sh holatda ochiladi — egasi uni o'ziga moslab oladi.</p>
    </div>
    <div class="set-grid">
      <section class="block" style="margin-top:0">
        <div class="block-head"><h2>Saytlar</h2></div>
        <div id="superList">${inlineLoading()}</div>
      </section>
      <section class="block" style="margin-top:0">
        <div class="block-head"><h2>Yangi sayt yaratish</h2></div>
        <form id="agencyCreateForm" class="form" autocomplete="off">
          <label class="input">Kompaniya nomi<input name="name" maxlength="40" placeholder="Masalan: Samarqand Tour"></label>
          <label class="input">Sayt manzili (lotin harf, raqam, chiziqcha)<input name="slug" maxlength="30" placeholder="samarqand-tour"></label>
          <label class="input">Egasining ismi<input name="owner_name" maxlength="60" placeholder="Masalan: Jasur Karimov"></label>
          <label class="input">Egasining emaili (login)<input name="owner_email" type="email" placeholder="egasi@mail.uz" autocomplete="off"></label>
          <label class="input">Egasining paroli
            <div class="pass-row">
              <input name="owner_password" type="text" minlength="6" placeholder="kamida 6 ta belgi" autocomplete="new-password">
              <button type="button" class="btn ghost" data-action="gen-pass">Yaratish</button>
            </div>
          </label>
          <button class="btn primary wide">${I.plus} Sayt va hisob yaratish</button>
          <p class="muted" style="font-size:12.5px">
            Hisob darhol ochiladi — email tasdiqlash kerak emas. Egasiga sayt havolasi, email va parolni bering, u kirishi bilan
            «Boshqaruv paneli» chiqadi. Agar bu email bilan hisob avval ochilgan bo'lsa, parolni bo'sh qoldiring.
          </p>
        </form>
      </section>
    </div>`;
};

PAGE_HOOKS.super = () => {
  if (isSuperHere()) drawSuperList();
};

async function drawSuperList() {
  const box = $("#superList");
  if (!box) return;
  try {
    const { data, error } = await db.rpc("admin_agencies");
    if (error) throw error;
    adminData.agencies = data;
    box.innerHTML = data.map((a) => `
      <div class="agency-row">
        <div class="ag-main">
          <b>${esc(a.name)}</b>
          ${a.active ? "" : `<span class="status off">to'xtatilgan</span>`}
          ${a.id === agency.id ? `<span class="status here">shu sayt</span>` : ""}
          <br>
          <small class="muted">?a=${esc(a.slug)} · ${a.owner_email
            ? `${a.owner_name ? esc(a.owner_name) + ", " : ""}${esc(a.owner_email)}${a.has_owner ? " ✓" : " (hisob ulanmagan)"}`
            : "egasi yo'q"}</small>
          <div class="ag-stats">
            <span>${a.customers} mijoz</span>
            <span>${a.bookings} bron</span>
            <span>${money(Number(a.revenue))} tushum</span>
          </div>
        </div>
        <div class="ag-acts">
          <a class="btn ghost" href="${esc(siteLink(a.slug))}" target="_blank">Ochish</a>
          <button class="btn ghost" data-action="copy" data-code="${esc(siteLink(a.slug))}" title="Havolani nusxalash">${I.copy}</button>
          <button class="btn ghost" data-action="ag-edit" data-id="${a.id}">Tahrirlash</button>
          <button class="btn ghost" data-action="ag-toggle" data-id="${a.id}">${a.active ? "To'xtatish" : "Yoqish"}</button>
          <button class="btn danger" data-action="ag-del" data-id="${a.id}" title="O'chirish">${I.trash}</button>
        </div>
      </div>`).join("");
  } catch (e) {
    console.error(e);
    box.innerHTML = `<p class="muted">Xato: ${esc(errText(e))}</p>`;
  }
}

// nom yozilganda manzil o'zi to'ldiriladi
document.addEventListener("input", (e) => {
  const f = e.target.form;
  if (!f || f.id !== "agencyCreateForm") return;
  if (e.target.name === "slug") slugTouched = true;
  if (e.target.name === "name" && !slugTouched) f.slug.value = slugify(e.target.value);
});

function randomPassword() {
  const chars = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const buf = new Uint32Array(10);
  crypto.getRandomValues(buf);
  return [...buf].map((n) => chars[n % chars.length]).join("");
}

EXTRA_ACTIONS["gen-pass"] = (el) => {
  const input = el.closest("form").querySelector('[name$="password"]');
  input.value = randomPassword();
  input.focus();
};

EXTRA_SUBMITS.agencyCreateForm = async (f, d) => {
  const name = d.name.trim();
  const slug = d.slug.trim().toLowerCase();
  const ownerName = d.owner_name.trim();
  const email = d.owner_email.trim().toLowerCase();
  const password = d.owner_password.trim();
  if (name.length < 2) return toast("Kompaniya nomini yozing");
  if (!/^[a-z0-9-]{3,30}$/.test(slug)) return toast("Manzil 3–30 ta lotin harf, raqam yoki chiziqchadan iborat bo'lsin");
  if (ownerName.length < 2) return toast("Egasining ismini yozing");
  if (!/^\S+@\S+\.\S+$/.test(email)) return toast("Egasining emailini to'g'ri yozing");
  if (password && password.length < 6) return toast("Parol kamida 6 ta belgidan iborat bo'lsin");

  const { data, error } = await db.rpc("create_agency", {
    p_name: name, p_slug: slug, p_owner_name: ownerName, p_email: email, p_password: password,
  });
  if (error) throw error;

  f.reset();
  slugTouched = false;
  drawSuperList();

  const link = siteLink(data.slug);
  const passLine = data.new_user ? password : "(o'zining avvalgi paroli)";
  const copyText = `${name} — sayt tayyor!\nSayt: ${link}\nLogin (email): ${email}\nParol: ${passLine}\nKirgach, chap menyudagi «Boshqaruv paneli» orqali saytni sozlaysiz.`;

  openModal(`
    <h2>Sayt tayyor!</h2>
    <p class="muted">«${esc(name)}» sayti bo'sh holatda yaratildi. Quyidagilarni ${esc(ownerName)}ga bering:</p>
    <div class="msg creds">
      <span>Sayt</span><a class="link" href="${esc(link)}" target="_blank">${esc(link)}</a>
      <span>Login</span><b>${esc(email)}</b>
      <span>Parol</span><b>${esc(passLine)}</b>
    </div>
    <p class="muted" style="font-size:12.5px">${data.new_user
      ? "Parolni hozir saqlab oling — keyin uni ko'rib bo'lmaydi (faqat yangisini qo'yish mumkin)."
      : "Bu email bilan hisob avval ochilgan edi — egasi o'zining eski paroli bilan kiradi."}</p>
    <div class="modal-actions">
      <button class="btn ghost" data-action="copy" data-code="${esc(copyText)}">${I.copy} Hammasini nusxalash</button>
      <button class="btn primary" data-action="close">Tushunarli</button>
    </div>`);
};

EXTRA_ACTIONS["ag-edit"] = (el) => {
  const a = adminData.agencies.find((x) => x.id === el.dataset.id);
  openModal(`
    <h2>Saytni tahrirlash</h2>
    <form id="agencyEditForm" class="form" data-id="${a.id}" style="margin-top:14px">
      <label class="input">Agentlik nomi<input name="name" value="${esc(a.name)}" maxlength="40"></label>
      <label class="input">Sayt manzili<input name="slug" value="${esc(a.slug)}" maxlength="30"></label>
      <label class="input">Egasining ismi<input name="owner_name" value="${esc(a.owner_name || "")}" maxlength="60"></label>
      <label class="input">Egasining emaili<input name="owner_email" type="email" value="${esc(a.owner_email || "")}"></label>
      ${a.has_owner ? `
        <label class="input">Egasiga yangi parol (unutgan bo'lsa; bo'sh qoldirsangiz o'zgarmaydi)
          <div class="pass-row">
            <input name="new_password" type="text" autocomplete="new-password" placeholder="kamida 6 ta belgi">
            <button type="button" class="btn ghost" data-action="gen-pass">Yaratish</button>
          </div>
        </label>` : ""}
      <p class="muted" style="font-size:12.5px">Manzilni o'zgartirsangiz, eski havola ishlamay qoladi. Emailni o'zgartirsangiz, saytni shu emaildagi hisob boshqaradi.</p>
      <div class="modal-actions">
        <button type="button" class="btn ghost" data-action="close">Bekor qilish</button>
        <button class="btn primary">Saqlash</button>
      </div>
    </form>`);
};

EXTRA_SUBMITS.agencyEditForm = async (f, d) => {
  const name = d.name.trim();
  const slug = d.slug.trim().toLowerCase();
  const email = d.owner_email.trim().toLowerCase();
  if (name.length < 2) return toast("Nomini yozing");
  if (!/^[a-z0-9-]{3,30}$/.test(slug)) return toast("Manzil 3–30 ta lotin harf, raqam yoki chiziqchadan iborat bo'lsin");
  if (email && !/^\S+@\S+\.\S+$/.test(email)) return toast("Emailni to'g'ri yozing");
  const newPass = (d.new_password || "").trim();
  if (newPass && newPass.length < 6) return toast("Parol kamida 6 ta belgidan iborat bo'lsin");

  const { error } = await db.from("agencies")
    .update({ name, slug, owner_email: email || null, owner_name: (d.owner_name || "").trim() })
    .eq("id", f.dataset.id);
  if (error) throw error;

  if (newPass) {
    const { error: pErr } = await db.rpc("set_owner_password", { a: f.dataset.id, p_password: newPass });
    if (pErr) throw pErr;
    closeModal();
    drawSuperList();
    openModal(`
      <h2>Yangi parol qo'yildi</h2>
      <div class="msg creds">
        <span>Login</span><b>${esc(email)}</b>
        <span>Parol</span><b>${esc(newPass)}</b>
      </div>
      <div class="modal-actions">
        <button class="btn ghost" data-action="copy" data-code="${esc(`Login: ${email}\nParol: ${newPass}`)}">${I.copy} Nusxalash</button>
        <button class="btn primary" data-action="close">Tushunarli</button>
      </div>`);
    return;
  }
  closeModal();
  if (f.dataset.id === agency.id && slug !== agency.slug) {
    location.href = siteLink(slug) + "#super";
    return;
  }
  if (f.dataset.id === agency.id) {
    agency.name = name;
    applyBrand();
  }
  drawSuperList();
  toast("Saqlandi");
};

EXTRA_ACTIONS["ag-toggle"] = async (el) => {
  const a = adminData.agencies.find((x) => x.id === el.dataset.id);
  const { error } = await db.from("agencies").update({ active: !a.active }).eq("id", a.id);
  if (error) throw error;
  drawSuperList();
  toast(a.active ? `«${a.name}» to'xtatildi — mijozlar uni ocha olmaydi` : `«${a.name}» qayta yoqildi`);
};

EXTRA_ACTIONS["ag-del"] = (el) => {
  const a = adminData.agencies.find((x) => x.id === el.dataset.id);
  if (a.id === agency.id) return toast("Hozir ochiq turgan saytni o'chirib bo'lmaydi — avval boshqa saytga o'ting");
  confirmBox(
    `«${esc(a.name)}» o'chirilsinmi?`,
    "Saytning hamma ma'lumoti — yo'nalishlar, bronlar, to'lovlar, xabarlar — butunlay o'chadi. Buni qaytarib bo'lmaydi.",
    "ag-del-yes", a.id, "Ha, o'chirish"
  );
};

EXTRA_ACTIONS["ag-del-yes"] = async (el) => {
  const a = adminData.agencies.find((x) => x.id === el.dataset.id);
  const { error } = await db.from("agencies").delete().eq("id", el.dataset.id);
  if (error) throw error;
  closeModal();
  drawSuperList();
  toast(`«${a?.name || "Sayt"}» o'chirildi`);
};

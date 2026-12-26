const $ = (id) => document.getElementById(id);
$("mobileMenu").addEventListener("click",()=>$("nav").classList.toggle("open"));
document.querySelectorAll(".nav-link").forEach(link=>link.addEventListener("click",()=>{$("nav").classList.remove("open");document.querySelectorAll(".nav-link").forEach(a=>a.classList.remove("active"));link.classList.add("active");}));
$("year").textContent = new Date().getFullYear();

const STORAGE_KEY = "myInfoCollectionsV1";
let collections = [];
let activeListId = null;
let pendingImage = "";
try {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  collections = Array.isArray(saved) ? saved.filter(x => x && typeof x.id === "string" && typeof x.name === "string").map(x => ({...x, items:Array.isArray(x.items) ? x.items : []})) : [];
} catch { collections = []; }
const makeId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const faNumber = n => new Intl.NumberFormat("fa-IR").format(n);
function persistCollections() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(collections)); return true; }
  catch { alert("فضای ذخیره‌سازی مرورگر پر شده است. لطفاً عکس کوچک‌تری انتخاب کن."); return false; }
}
function refreshListSelect() {
  const select = $("itemList"), previous = select.value || activeListId;
  select.innerHTML = "";
  if (!collections.length) { select.innerHTML = '<option value="">اول یک فهرست بساز</option>'; select.disabled = true; return; }
  select.disabled = false;
  collections.forEach(list => { const option = document.createElement("option"); option.value = list.id; option.textContent = list.name; select.appendChild(option); });
  if (collections.some(list => list.id === previous)) select.value = previous;
}
function renderCollections() {
  const tabs = $("listTabs"), content = $("collectionContent");
  $("collectionCount").textContent = `${faNumber(collections.length)} فهرست`;
  tabs.innerHTML = ""; content.innerHTML = "";
  if (!collections.length) { tabs.innerHTML = '<p class="empty-state">هنوز فهرستی نساخته‌ای. از کادر بالا اولین فهرستت را بساز.</p>'; refreshListSelect(); return; }
  if (!collections.some(list => list.id === activeListId)) activeListId = collections[0].id;
  collections.forEach(list => {
    const button = document.createElement("button"); button.className = "list-tab" + (list.id === activeListId ? " active" : ""); button.type = "button";
    button.innerHTML = `<span>▤ ${escapeHTML(list.name)}</span><small>${faNumber(list.items.length)}</small>`;
    button.addEventListener("click", () => { activeListId = list.id; renderCollections(); }); tabs.appendChild(button);
  });
  const list = collections.find(x => x.id === activeListId), header = document.createElement("div"); header.className = "collection-header";
  const info = document.createElement("div"); info.innerHTML = `<h3>${escapeHTML(list.name)}</h3><p>${escapeHTML(list.description || "اطلاعات این فهرست")}</p>`;
  const actions = document.createElement("div"); actions.className = "collection-actions";
  actions.innerHTML = '<button class="small-action" data-action="rename">ویرایش اسم</button><button class="small-action danger" data-action="delete">حذف فهرست</button>';
  actions.querySelector('[data-action="rename"]').addEventListener("click", () => { const name = prompt("اسم جدید فهرست:", list.name); if (name && name.trim()) { list.name = name.trim().slice(0,45); persistCollections(); renderCollections(); } });
  actions.querySelector('[data-action="delete"]').addEventListener("click", () => { if (confirm(`فهرست «${list.name}» و تمام اطلاعات داخل آن حذف شود؟`)) { collections = collections.filter(x => x.id !== list.id); activeListId = collections[0]?.id || null; persistCollections(); renderCollections(); } });
  header.append(info, actions); content.appendChild(header);
  if (!list.items.length) { const empty = document.createElement("p"); empty.className = "empty-state"; empty.textContent = "این فهرست هنوز اطلاعاتی ندارد. از فرم «اضافه کردن اطلاعات» یک مورد بساز."; content.appendChild(empty); }
  else {
    const grid = document.createElement("div"); grid.className = "saved-items";
    list.items.forEach(item => {
      const card = document.createElement("article"); card.className = "saved-item" + (item.image ? "" : " no-image");
      if (item.image) { const img = document.createElement("img"); img.src = item.image; img.alt = item.title; card.appendChild(img); }
      else { const placeholder = document.createElement("div"); placeholder.className = "item-placeholder"; placeholder.textContent = "✦"; card.appendChild(placeholder); }
      const body = document.createElement("div"); body.className = "saved-item-body";
      const title = document.createElement("h4"); title.textContent = item.title;
      const details = document.createElement("p"); details.className = "item-details-preview"; details.textContent = item.details.length > 150 ? item.details.slice(0,150) + "…" : item.details;
      const itemActions = document.createElement("div"); itemActions.className = "item-actions";
      const view = document.createElement("button"); view.className = "small-action"; view.textContent = "مشاهده کامل"; view.addEventListener("click", () => showFullItem(item));
      const edit = document.createElement("button"); edit.className = "small-action"; edit.textContent = "ویرایش"; edit.addEventListener("click", () => editCollectionItem(list, item));
      const remove = document.createElement("button"); remove.className = "small-action danger"; remove.textContent = "حذف";
      remove.addEventListener("click", () => { if (confirm(`«${item.title}» حذف شود؟`)) { list.items = list.items.filter(x => x.id !== item.id); persistCollections(); renderCollections(); } });
      itemActions.append(view, edit, remove); body.append(title, details, itemActions); card.appendChild(body); grid.appendChild(card);
    });
    content.appendChild(grid);
  }
  refreshListSelect();
}
function showFullItem(item) {
  $("detailTitle").textContent = item.title; $("detailText").textContent = item.details;
  const image = $("detailImage");
  if (item.image) { image.src = item.image; image.hidden = false; image.alt = item.title; } else { image.removeAttribute("src"); image.hidden = true; }
  $("detailModal").classList.add("show"); $("detailModal").setAttribute("aria-hidden","false");
}
function closeFullItem() { $("detailModal").classList.remove("show"); $("detailModal").setAttribute("aria-hidden","true"); }
$("detailClose").addEventListener("click", closeFullItem);
$("detailModal").addEventListener("click", event => { if (event.target === $("detailModal")) closeFullItem(); });
document.addEventListener("keydown", event => { if (event.key === "Escape") closeFullItem(); });
function escapeHTML(value) { return String(value).replace(/[&<>"']/g, ch => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[ch])); }
function editCollectionItem(list, item) {
  const title = prompt("عنوان اطلاعات:", item.title); if (title === null || !title.trim()) return;
  const details = prompt("توضیحات یا اطلاعات:", item.details); if (details === null) return;
  item.title = title.trim().slice(0,70); item.details = details.trim().slice(0,10000); persistCollections(); renderCollections();
}
$("listForm").addEventListener("submit", event => {
  event.preventDefault(); const name = $("listName").value.trim(); if (!name) return;
  const list = {id:makeId(), name:name.slice(0,45), description:$("listDescription").value.trim().slice(0,100), items:[]};
  collections.push(list); activeListId = list.id;
  if (persistCollections()) { $("listForm").reset(); renderCollections(); }
});
$("itemImage").addEventListener("change", event => {
  const file = event.target.files?.[0]; pendingImage = ""; $("imagePreview").textContent = "پیش‌نمایش عکس"; if (!file) return;
  if (!file.type.startsWith("image/")) { alert("لطفاً یک فایل تصویری انتخاب کن."); event.target.value=""; return; }
  if (file.size > 1.5 * 1024 * 1024) { alert("حجم عکس باید حداکثر ۱٫۵ مگابایت باشد."); event.target.value=""; return; }
  const reader = new FileReader(); reader.onload = () => { pendingImage = String(reader.result); $("imagePreview").innerHTML = ""; const img = document.createElement("img"); img.src = pendingImage; img.alt = "پیش‌نمایش عکس"; $("imagePreview").appendChild(img); }; reader.readAsDataURL(file);
});
$("itemForm").addEventListener("submit", event => {
  event.preventDefault(); const list = collections.find(x => x.id === $("itemList").value); if (!list) { alert("اول یک فهرست بساز."); return; }
  list.items.push({id:makeId(), title:$("itemTitle").value.trim(), image:pendingImage, details:$("itemDetails").value.trim()});
  if (persistCollections()) { activeListId = list.id; $("itemForm").reset(); pendingImage = ""; $("imagePreview").textContent = "پیش‌نمایش عکس"; renderCollections(); } else { list.items.pop(); }
});
renderCollections();
$("contactForm").addEventListener("submit", event => {
  event.preventDefault(); const name = $("contactName").value.trim(), message = $("contactMessage").value.trim(); if (!name || !message) return;
  const text = `نام: ${name}\\nپیام: ${message}`;
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).then(() => { $("contactStatus").textContent = "متن پیام کپی شد. برای ارسال، آن را در راه ارتباطی موردنظر قرار بده."; }).catch(() => { $("contactStatus").textContent = "پیامت آماده است؛ اما برای ارسال آنلاین باید ایمیل مقصد یا سرویس فرم تماس تنظیم شود."; });
  } else { $("contactStatus").textContent = "پیامت آماده است؛ برای ارسال آنلاین باید ایمیل مقصد یا سرویس فرم تماس تنظیم شود."; }
});
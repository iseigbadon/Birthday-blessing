const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const STATE_KEY = "birthday_site_state_v2";

function smoothScrollTo(selector) {
  const el = $(selector);
  if (!el) return;
  el.scrollIntoView({ behavior: "smooth", block: "start" });
}

function clampText(s, max = 60) {
  const t = (s ?? "").toString().trim().replace(/\s+/g, " ");
  if (!t) return "";
  return t.length > max ? `${t.slice(0, max)}…` : t;
}

function setVariant(variant) {
  const isCommitted = variant === "committed";
  $$("[data-variant]").forEach((p) => {
    const v = p.getAttribute("data-variant");
    p.hidden = (v === "committed") !== isCommitted;
  });

  $$("[data-choice]").forEach((btn) => {
    const active = btn.getAttribute("data-choice") === variant;
    btn.classList.toggle("chip--active", active);
    btn.setAttribute("aria-pressed", String(active));
  });

  const note = $("#status-note");
  if (note) {
    note.innerHTML = isCommitted
      ? "<strong>Quiet promise:</strong> Only I see this, and I’ll always meet it with respect."
      : "<strong>Quiet promise:</strong> Only I see this once, and it just tells me how to pray for you — no pressure.";
  }
}

function setName(name) {
  const safe = clampText(name, 32) || "Blessing Celine Madukwe";
  $$("[data-name]").forEach((n) => (n.textContent = safe));
}

function setFrom(from) {
  const safe = clampText(from, 26) || "Someone who still cares";
  $$("[data-from]").forEach((n) => (n.textContent = safe));
}

function formatDateLabel(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
}

function buildGallery() {
  const gallery = $("[data-gallery]");
  if (!gallery) return;

  const images = [
    { src: "./images/SnapInsta.to_605898572_18123490540534865_1607579478477554523_n.jpg", cap: "A moment I still smile about." },
    { src: "./images/SnapInsta.to_575980341_18119555404534865_6890161876501570881_n.jpg", cap: "Soft memories. No noise." },
    { src: "./images/SnapInsta.to_579501077_18119555386534865_5243697262522961305_n.jpg", cap: "You, being you — effortless." },
    { src: "./images/SnapInsta.to_607390274_18123490549534865_8914038968656300370_n.jpg", cap: "Grateful for what we shared." },
    { src: "./images/SnapInsta.to_621360849_18552764752023197_8738882851592940742_n.jpg", cap: "A quiet highlight." },
    { src: "./images/SnapInsta.to_621221567_18552764797023197_3403930170590409098_n.jpg", cap: "Still wishing you well." },
    { src: "./images/SnapInsta.to_606611888_18123490483534865_8216951151751197433_n.jpg", cap: "A memory worth keeping." },
    { src: "./images/SnapInsta.to_605834056_18123490537534865_1606732913871992140_n.jpg", cap: "Peace looks good on you." },
  ];

  gallery.innerHTML = images
    .map(
      (img, i) => `
        <button class="tile" type="button" data-img="${img.src}" data-cap="${encodeURIComponent(
          img.cap,
        )}" aria-label="Open photo ${i + 1}">
          <img loading="lazy" src="${img.src}" alt="" />
          <div class="tile__cap">${img.cap}</div>
        </button>
      `,
    )
    .join("");
}

function setupLightbox() {
  const dlg = $("[data-lightbox]");
  if (!dlg) return;

  const imgEl = $(".lightbox__img", dlg);
  const capEl = $(".lightbox__cap", dlg);

  function open(src, cap) {
    imgEl.src = src;
    imgEl.alt = cap || "Photo";
    capEl.textContent = cap || "";
    if (typeof dlg.showModal === "function") dlg.showModal();
    else dlg.setAttribute("open", "");
  }

  function close() {
    if (typeof dlg.close === "function") dlg.close();
    else dlg.removeAttribute("open");
  }

  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".tile");
    if (!btn) return;
    const src = btn.getAttribute("data-img");
    const cap = decodeURIComponent(btn.getAttribute("data-cap") || "");
    open(src, cap);
  });

  document.addEventListener("click", (e) => {
    const closeBtn = e.target.closest('[data-action="close-lightbox"]');
    if (!closeBtn) return;
    close();
  });

  dlg.addEventListener("click", (e) => {
    const rect = $(".lightbox__figure", dlg).getBoundingClientRect();
    const inside =
      e.clientX >= rect.left &&
      e.clientX <= rect.right &&
      e.clientY >= rect.top &&
      e.clientY <= rect.bottom;
    if (!inside) close();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && dlg.open) close();
  });
}

async function sendStatus(variant) {
  const id = variant === "committed" ? "status-form-committed" : "status-form-open";
  const form = document.getElementById(id);
  const confirm = $("#status-confirm");

  if (!form || !form.action || form.action.includes("YOUR_FORM_ID_HERE")) {
    if (confirm) {
      confirm.textContent =
        "Your choice stays on this page only. When it’s ready, it will send a single quiet note to me and no one else.";
    }
    return;
  }

  try {
    const data = new FormData(form);
    const res = await fetch(form.action, {
      method: "POST",
      body: data,
      headers: { Accept: "application/json" },
    });

    if (!res.ok) throw new Error("Request failed");

    if (confirm) {
      confirm.textContent =
        "Thank you for trusting me with that. It sent one quiet note to me, and I’ll keep your choice to myself.";
    }
  } catch (e) {
    if (confirm) {
      confirm.textContent =
        "I couldn’t send that quietly right now, but your choice still means a lot to me and stays here with us.";
    }
  }
}

function saveState(state) {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

function loadState() {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function init() {
  buildGallery();
  setupLightbox();

  const state = loadState() || {
    variant: "open",
    name: "Blessing Celine Madukwe",
    date: "1997-03-19",
  };
  setVariant(state.variant);
  setName(state.name);

  $$("[data-choice]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const v = btn.getAttribute("data-choice");
      setVariant(v);
      saveState({ ...state, variant: v });
      state.variant = v;
      sendStatus(v);
    });
  });

  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-action]");
    if (!a) return;
    const action = a.getAttribute("data-action");
    if (action === "open-letter") smoothScrollTo("#letter");
    if (action === "open-gallery") smoothScrollTo("#gallery");
  });
}

document.addEventListener("DOMContentLoaded", init);


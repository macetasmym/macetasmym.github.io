/* Macetas MYM — interactions (vanilla JS, no dependencies) */
(() => {
  "use strict";

  const WA_NUMBER = "5492646602704"; // +54 9 264 660-2704
  const waUrl = (text) => `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- WhatsApp links: prefill message from data-wa ---------- */
  const applyWa = (a) => { if (a.dataset.wa) a.href = waUrl(a.dataset.wa); };
  $$("a[data-wa]").forEach(applyWa);

  /* ---------- Year ---------- */
  const y = $("[data-year]");
  if (y) y.textContent = new Date().getFullYear();

  /* ---------- Header shadow on scroll ---------- */
  const header = $("[data-header]");
  const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 8);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* ---------- Active nav link ---------- */
  const navLinks = $$(".main-nav a");
  if ("IntersectionObserver" in window && navLinks.length) {
    const byId = new Map(navLinks.map((a) => [a.getAttribute("href").slice(1), a]));
    const navIO = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        navLinks.forEach((a) => a.classList.remove("is-active"));
        byId.get(e.target.id)?.classList.add("is-active");
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    byId.forEach((_, id) => { const s = document.getElementById(id); if (s) navIO.observe(s); });
  }

  /* ---------- Reveal on scroll (staggered within each parent) ---------- */
  const reveals = $$(".reveal");
  if (reduceMotion || !("IntersectionObserver" in window)) {
    reveals.forEach((el) => el.classList.add("is-in"));
  } else {
    const groups = new Map();
    reveals.forEach((el) => {
      const p = el.parentElement;
      const i = groups.get(p) ?? 0;
      el.style.setProperty("--d", `${Math.min(i, 6) * 70}ms`);
      groups.set(p, i + 1);
    });
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    reveals.forEach((el) => io.observe(el));
  }

  /* ---------- Color picker (ARIA radiogroup) ---------- */
  const swatchGroup = $("[data-swatches]");
  if (swatchGroup) {
    const swatches = $$(".swatch", swatchGroup);
    const img = $("[data-color-img]");
    const nameEl = $("[data-color-name]");
    const descEl = $("[data-color-desc]");
    const cta = $("[data-color-cta]");
    const ctaLabel = $("[data-color-cta-label]");
    const colorSelect = $("#q-color");
    const ctaText = { rojo: "Consultar por la roja", naranja: "Consultar por la naranja", amarillo: "Consultar por la amarilla", natural: "Consultar por la natural" };

    // Preload swatch images so switching feels instant
    swatches.forEach((s) => { const i = new Image(); i.src = s.dataset.img; });

    const select = (sw, focus = false) => {
      swatches.forEach((s) => {
        const on = s === sw;
        s.setAttribute("aria-checked", String(on));
        s.tabIndex = on ? 0 : -1;
      });
      if (focus) sw.focus();
      const d = sw.dataset;
      nameEl.textContent = d.name;
      descEl.textContent = d.desc;
      ctaLabel.textContent = ctaText[d.color] ?? "Consultar";
      cta.dataset.wa = `Hola! Quería consultar por la maceta de hormigón en color ${d.name}.`;
      applyWa(cta);
      if (colorSelect) { colorSelect.value = d.name; colorSelect.dispatchEvent(new Event("change")); }

      const swap = () => {
        img.src = d.img;
        img.srcset = d.img === d.img2x ? "" : `${d.img} 600w, ${d.img2x} 960w`;
        img.alt = d.alt;
      };
      if (reduceMotion) return swap();
      img.classList.add("is-swapping");
      setTimeout(() => {
        swap();
        const done = () => img.classList.remove("is-swapping");
        img.complete ? requestAnimationFrame(done) : img.addEventListener("load", done, { once: true });
      }, 180);
    };

    swatches.forEach((s, i) => {
      s.tabIndex = s.getAttribute("aria-checked") === "true" ? 0 : -1;
      s.addEventListener("click", () => select(s));
      s.addEventListener("keydown", (e) => {
        const dir = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (!dir) return;
        e.preventDefault();
        select(swatches[(i + dir + swatches.length) % swatches.length], true);
      });
    });
  }

  /* ---------- Quote builder → WhatsApp ---------- */
  const form = $("[data-quote]");
  if (form) {
    const qty = $("#q-qty", form);
    const preview = $("[data-preview]", form);
    const locField = $("[data-location-field]", form);

    const clampQty = () => {
      const n = Math.round(Number(qty.value));
      qty.value = Number.isFinite(n) ? Math.min(200, Math.max(1, n)) : 1;
    };

    const buildMessage = () => {
      const f = new FormData(form);
      const n = Math.max(1, Number(f.get("qty")) || 1);
      const name = String(f.get("name") || "").trim();
      const loc = String(f.get("location") || "").trim();
      const delivery = f.get("delivery");
      const color = f.get("color");

      const lines = [];
      lines.push(name ? `Hola! Soy ${name}.` : "Hola!");
      lines.push(`Quería consultar por ${n === 1 ? "1 maceta" : `${n} macetas`} de hormigón de 1,05 m.`);
      lines.push(`• Color: ${color}`);
      if (delivery === "envio") {
        lines.push(`• Entrega: con envío${loc ? ` a ${loc}` : ""}`);
      } else {
        lines.push("• Entrega: la retiro yo");
      }
      lines.push(delivery === "envio" ? "¿Cuál sería el precio puesto en el lugar?" : "¿Cuál sería el precio?");
      return lines.join("\n");
    };

    const update = () => {
      locField.hidden = form.elements.delivery.value !== "envio";
      preview.textContent = buildMessage();
    };

    $$("[data-step]", form).forEach((b) =>
      b.addEventListener("click", () => {
        qty.value = (Number(qty.value) || 1) + Number(b.dataset.step);
        clampQty();
        update();
      })
    );
    qty.addEventListener("change", () => { clampQty(); update(); });
    form.addEventListener("input", update);
    form.addEventListener("change", update);
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      clampQty();
      window.open(waUrl(buildMessage()), "_blank", "noopener");
    });
    update();
  }

  /* ---------- Gallery lightbox ---------- */
  const gallery = $("[data-gallery]");
  const lb = $("[data-lightbox]");
  if (gallery && lb && typeof lb.showModal === "function") {
    const items = $$(".g-item", gallery);
    const lbImg = $("[data-lightbox-img]", lb);
    const count = $("[data-lb-count]", lb);
    let idx = 0;
    let opener = null;

    const show = (i) => {
      idx = (i + items.length) % items.length;
      const it = items[idx];
      lbImg.src = it.dataset.full;
      lbImg.alt = $("img", it).alt;
      count.textContent = `${idx + 1} / ${items.length}`;
    };
    const open = (i) => {
      opener = items[i];
      show(i);
      lb.showModal();
      document.body.style.overflow = "hidden";
    };
    const close = () => lb.close();

    items.forEach((it, i) => it.addEventListener("click", () => open(i)));
    $("[data-lb-close]", lb).addEventListener("click", close);
    $("[data-lb-prev]", lb).addEventListener("click", () => show(idx - 1));
    $("[data-lb-next]", lb).addEventListener("click", () => show(idx + 1));
    lb.addEventListener("close", () => { document.body.style.overflow = ""; opener?.focus(); });
    lb.addEventListener("click", (e) => { if (e.target === lb) close(); });
    lb.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") show(idx + 1);
      if (e.key === "ArrowLeft") show(idx - 1);
    });

    // Swipe on touch devices
    let x0 = null;
    lb.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener("touchend", (e) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 45) show(idx + (dx < 0 ? 1 : -1));
      x0 = null;
    });
  }

  /* ---------- Floating WhatsApp greeting bubble ---------- */
  const bubble = $("[data-wa-bubble]");
  if (bubble) {
    const KEY = "mym-wa-bubble-dismissed";
    let dismissed = false;
    try { dismissed = sessionStorage.getItem(KEY) === "1"; } catch { /* storage unavailable */ }
    const dismiss = () => {
      bubble.hidden = true;
      try { sessionStorage.setItem(KEY, "1"); } catch { /* ignore */ }
    };
    // Show once per session, then tuck it away so it never covers content for long
    if (!dismissed) setTimeout(() => {
      bubble.hidden = false;
      setTimeout(dismiss, 10000);
    }, 7000);
    $("[data-wa-bubble-close]").addEventListener("click", dismiss);
    $(".wa-fab").addEventListener("click", dismiss);
  }
})();

// Mocka Pastelería — bar, reveals, folder previews, triceratops views, gallery (filters, more, lightbox), season strip and the name builder.
(() => {
  const WA = "573006080239";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const fine = matchMedia("(hover: hover) and (pointer: fine)");

  /* iOS only paints :active while a touch listener exists: press feedback on the finger going down. */
  addEventListener("touchstart", () => {}, { passive: true });

  /* Bar: appears once the hero's own top row has scrolled away; its dot marks the section on screen. */
  const bar = document.querySelector("[data-bar]");
  const top = document.querySelector(".top");
  if (bar && top) {
    new IntersectionObserver(([e]) => bar.classList.toggle("is-on", !e.isIntersecting && e.boundingClientRect.top < 0)).observe(top);
    const links = [...bar.querySelectorAll("[data-spy]")];
    const spy = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        links.forEach((a) => a.getAttribute("href") === "#" + e.target.id ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"));
      }
    }, { rootMargin: "-45% 0px -50% 0px" });
    document.querySelectorAll("main > section[id]").forEach((s) => spy.observe(s));
  }

  /* Thumb: one pill behind a row of choices that slides to the chosen one. A CSS transition
     retargets from wherever the pill is, so a quick second choice redirects it mid-flight. */
  const thumbFor = (list, active) => {
    const thumb = document.createElement(list.tagName === "UL" ? "li" : "span");
    thumb.className = "thumb";
    thumb.setAttribute("aria-hidden", "true");
    list.prepend(thumb);
    list.classList.add("has-thumb");
    const place = (instant) => {
      const b = active();
      if (!b) return;
      if (instant) thumb.classList.add("is-instant");
      thumb.style.width = b.offsetWidth + "px";
      thumb.style.height = b.offsetHeight + "px";
      thumb.style.transform = `translate(${b.offsetLeft}px, ${b.offsetTop}px)`;
      if (instant) { thumb.offsetWidth; thumb.classList.remove("is-instant"); }
    };
    new ResizeObserver(() => place(true)).observe(list);
    document.fonts && document.fonts.ready.then(() => place(true));
    return place;
  };

  /* Reveals: once, as each part enters. */
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
  }, { rootMargin: "0px 0px -10% 0px", threshold: 0.12 });
  document.querySelectorAll("[data-reveal], [data-grow], [data-draw]").forEach((el) => io.observe(el));

  /* Hero: each folder shows its cake on the front folder. */
  const stack = document.querySelector(".stack");
  if (stack) {
    const cakes = [...stack.querySelectorAll(".hero__cake img")];
    const show = (name) => cakes.forEach((img) => img.classList.toggle("is-on", img.dataset.cake === name));
    stack.querySelectorAll("[data-preview]").forEach((el) => {
      el.addEventListener("pointerenter", () => { if (fine.matches) show(el.dataset.preview); });
      el.addEventListener("focus", () => show(el.dataset.preview));
    });
    stack.addEventListener("pointerleave", () => show("triceratops"));
    stack.addEventListener("focusout", (e) => { if (!stack.contains(e.relatedTarget)) show("triceratops"); });
  }

  /* Showcase: four views of the triceratops, as tabs. */
  const tablist = document.querySelector("#triceratops .show__tabs");
  if (tablist) {
    const tabs = [...tablist.querySelectorAll("[role=tab]")];
    const views = [...document.querySelectorAll("#triceratops .show__plate img")];
    const placeTab = thumbFor(tablist, () => tablist.querySelector('[aria-selected="true"]'));
    const pick = (i, focus) => {
      tabs.forEach((t, j) => { t.setAttribute("aria-selected", String(i === j)); t.tabIndex = i === j ? 0 : -1; });
      views.forEach((v) => v.classList.toggle("is-on", v.dataset.view === String(i)));
      placeTab();
      if (focus) tabs[i].focus();
    };
    tabs.forEach((t, i) => {
      t.tabIndex = i === 0 ? 0 : -1;
      t.addEventListener("click", () => pick(i));
      t.addEventListener("keydown", (e) => {
        if (e.key === "ArrowRight") { e.preventDefault(); pick((i + 1) % tabs.length, true); }
        if (e.key === "ArrowLeft") { e.preventDefault(); pick((i - 1 + tabs.length) % tabs.length, true); }
      });
    });
    // the next views load as soon as the section is near, so a tab never waits on the network
    new IntersectionObserver(([e], o) => { if (e.isIntersecting) { views.forEach((v) => (v.loading = "eager")); o.disconnect(); } }, { rootMargin: "400px" }).observe(tablist);
  }

  /* Gallery: filters by kind, twelve at first (eight on a phone), "ver todas" for the rest. */
  const gal = document.querySelector(".gal");
  if (gal) {
    const tiles = [...gal.querySelectorAll(".tile")];
    const filters = [...gal.querySelectorAll("[data-cat]")].filter((b) => b.tagName === "BUTTON");
    const more = gal.querySelector("[data-more]");
    const phone = matchMedia("(max-width: 640px)");
    let cat = "todas", open = false;
    const inCat = (t) => cat === "todas" || t.dataset.cat === cat;
    filters.forEach((b) => {
      const c = b.dataset.cat;
      b.querySelector("span").textContent = tiles.filter((t) => c === "todas" || t.dataset.cat === c).length;
    });
    const render = (animate) => {
      const limit = open ? Infinity : phone.matches ? 8 : 12;
      let n = 0, k = 0;
      tiles.forEach((t) => {
        const was = !t.hidden;
        const show = inCat(t) && n++ < limit;
        t.hidden = !show;
        t.classList.remove("is-shown");
        if (show && animate && !was) { t.style.setProperty("--k", k++ % 12); t.offsetWidth; t.classList.add("is-shown"); }
      });
      const total = tiles.filter(inCat).length;
      more.hidden = total <= (phone.matches ? 8 : 12);
      more.textContent = open ? "Ver menos" : `Ver todas las tortas (${total})`;
      filters.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.cat === cat)));
    };
    const choose = (c) => { cat = c; open = false; render(true); };
    filters.forEach((b) => b.addEventListener("click", () => choose(b.dataset.cat)));
    more.addEventListener("click", () => {
      open = !open;
      render(true);
      if (!open) gal.scrollIntoView({ behavior: reduce.matches ? "auto" : "smooth" });
    });
    phone.addEventListener("change", () => render(false));
    // the five photo doors in Yos's panel open the gallery on their kind
    document.querySelectorAll("a[data-filter]").forEach((a) => a.addEventListener("click", () => choose(a.dataset.filter)));
    render(false);

    /* Lightbox: the big photo, its story and a WhatsApp link that names the cake. */
    const lb = document.querySelector("[data-lb]");
    if (lb && lb.showModal) {
      const img = lb.querySelector(".lb__img");
      const title = lb.querySelector(".lb__title");
      const line = lb.querySelector(".lb__line");
      const ask = lb.querySelector(".lb__ask");
      let list = [], at = 0, opener = null;
      const show = (i) => {
        at = (i + list.length) % list.length;
        const b = list[at].querySelector("button");
        img.src = b.dataset.full;
        img.width = +b.dataset.w; img.height = +b.dataset.h;
        img.alt = b.querySelector("img").alt;
        title.textContent = b.querySelector(".tile__name").textContent;
        line.textContent = b.querySelector(".tile__line").textContent;
        ask.href = `https://wa.me/${WA}?text=${encodeURIComponent(`Hola Mocka, vi la torta «${title.textContent}» en su página y quiero una así.`)}`;
        [list[at + 1], list[at - 1]].forEach((t) => { if (t) new Image().src = t.querySelector("button").dataset.full; });
      };
      tiles.forEach((t) => t.querySelector("button").addEventListener("click", (e) => {
        list = tiles.filter((x) => inCat(x));
        opener = e.currentTarget;
        show(list.indexOf(t));
        lb.showModal();
      }));
      lb.querySelector("[data-lb-prev]").addEventListener("click", () => show(at - 1));
      lb.querySelector("[data-lb-next]").addEventListener("click", () => show(at + 1));
      lb.querySelector("[data-lb-close]").addEventListener("click", () => lb.close());
      lb.addEventListener("keydown", (e) => {
        if (e.key === "ArrowRight") { e.preventDefault(); show(at + 1); }
        if (e.key === "ArrowLeft") { e.preventDefault(); show(at - 1); }
      });
      // a click on the dark around the photo closes it
      lb.addEventListener("click", (e) => { if (e.target === lb) lb.close(); });
      lb.addEventListener("close", () => { img.removeAttribute("src"); if (opener) opener.focus({ preventScroll: true }); });
      // swipe left or right on a phone
      let sx = null, sy = 0;
      img.addEventListener("pointerdown", (e) => { sx = e.clientX; sy = e.clientY; });
      img.addEventListener("pointerup", (e) => {
        if (sx === null) return;
        const dx = e.clientX - sx, dy = e.clientY - sy; sx = null;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) show(at + (dx < 0 ? 1 : -1));
      });
      img.addEventListener("pointercancel", () => { sx = null; });
    }
  }

  /* Season: the Christmas strip shows itself from 15 November to 31 December. */
  const season = document.querySelector("[data-season]");
  if (season) {
    const d = new Date(), m = d.getMonth();
    if ((m === 10 && d.getDate() >= 15) || m === 11) season.hidden = false;
  }

  /* The reel of named cakes plays only while on screen, and never under reduced motion. */
  const loop = document.querySelector("[data-loop]");
  const pause = document.querySelector("[data-pause]");
  if (loop) {
    let stopped = reduce.matches;
    const sync = (on) => { if (on && !stopped) loop.play().catch(() => {}); else loop.pause(); };
    const label = () => { pause.textContent = stopped ? "Reproducir" : "Pausar"; pause.setAttribute("aria-pressed", String(stopped)); };
    new IntersectionObserver(([e]) => sync(e.isIntersecting), { threshold: 0.25 }).observe(loop);
    pause.addEventListener("click", () => { stopped = !stopped; label(); sync(!stopped); });
    label();
  }

  /* Order: the name written in the five letters' colours, sent to WhatsApp. */
  const form = document.querySelector("[data-order]");
  if (form) {
    const out = document.querySelector("[data-name]");
    const input = form.querySelector("#nombre");
    const chips = form.querySelector(".chips");
    let last = "";
    const fit = () => {
      out.style.removeProperty("--fit");
      const max = parseFloat(getComputedStyle(out).fontSize);
      const inner = out.firstElementChild;
      if (inner && inner.scrollWidth > out.clientWidth) out.style.setProperty("--fit", Math.max(28, max * (out.clientWidth / inner.scrollWidth) * 0.98) + "px");
    };
    const render = () => {
      const name = input.value.trim();
      const text = name || "Tu nombre";
      const wrap = document.createElement("span");
      [...text].forEach((ch, i) => {
        const s = document.createElement("span");
        s.className = "ch" + (name && i >= last.length || name && last[i] !== ch ? " is-new" : "");
        s.textContent = ch;
        wrap.append(s);
      });
      out.replaceChildren(wrap);
      last = name;
      fit();
    };
    input.addEventListener("input", render);
    addEventListener("resize", fit);
    document.fonts && document.fonts.ready.then(fit);
    render();

    document.querySelectorAll("[data-pick]").forEach((a) => a.addEventListener("click", () => {
      const value = a.dataset.pick;
      let radio = [...chips.querySelectorAll("input")].find((r) => r.value === value);
      if (!radio) {
        const label = document.createElement("label");
        label.innerHTML = '<input type="radio" name="tipo"><span></span>';
        radio = label.querySelector("input");
        radio.value = value;
        label.querySelector("span").textContent = value;
        chips.append(label);
      }
      radio.checked = true;
      setTimeout(() => input.focus({ preventScroll: true }), 700);
    }));

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const data = new FormData(form);
      const name = (data.get("nombre") || "").toString().trim();
      const kind = (data.get("tipo") || "una torta").toString();
      const date = (data.get("fecha") || "").toString();
      const when = date ? new Date(date + "T12:00:00").toLocaleDateString("es-CO", { weekday: "long", day: "numeric", month: "long" }) : "";
      const lines = [
        `Hola Mocka, quiero cotizar: ${kind}${name ? ` para ${name}` : ""}.`,
        when ? `La fecha del evento es el ${when}.` : "",
        "Mi idea es: ",
      ].filter(Boolean);
      window.open(`https://wa.me/${WA}?text=${encodeURIComponent(lines.join("\n"))}`, "_blank", "noopener");
    });
  }
})();

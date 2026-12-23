(() => {
  const root = document.documentElement;
  const body = document.body;
  const list = document.getElementById("portfolioList");
  const items = Array.from(document.querySelectorAll(".portfolio-item"));

  const ghostNum = document.getElementById("ghostNum");
  const headerLiveIndex = document.getElementById("headerLiveIndex");
  const spectrumBar = document.getElementById("spectrumBar");

  const projection = document.getElementById("projection");
  const projImgA = document.getElementById("projImgA");
  const projImgB = document.getElementById("projImgB");
  const projIndex = document.getElementById("projIndex");
  const projPalette = document.getElementById("projPalette");
  const projCat = document.getElementById("projCat");

  if (!items.length) return;

  const canProject = () =>
    window.matchMedia("(hover: hover) and (pointer: fine) and (min-width: 1024px)").matches;
  const reducedMotion = () =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Preload all 16 SVG exhibition plates for instantaneous curtain wipes
  items.forEach((item) => {
    const src = item.dataset.preview;
    if (!src) return;
    const pre = new Image();
    pre.src = src;
  });

  // Build bottom 16-world color spectrum hairline
  const pips = items.map((item, i) => {
    const pip = document.createElement("button");
    pip.type = "button";
    pip.className = "spectrum-pip";
    const accent = item.style.getPropertyValue("--accent").trim() || "#f4f1ea";
    pip.style.backgroundColor = accent;
    pip.setAttribute("aria-label", `Highlight ${item.dataset.title || i + 1}`);
    pip.addEventListener("pointerenter", () => activate(i, null, false));
    pip.addEventListener("click", () => {
      items[i].scrollIntoView({ behavior: "smooth", block: "center" });
      activate(i, null, false);
    });
    spectrumBar.appendChild(pip);
    return pip;
  });

  // Crossfade + clip-path curtain wipe between preview layers
  let useLayerA = true;
  let activeSrc = items[0].dataset.preview || "";

  const swapPlate = (src, title) => {
    if (!src || src === activeSrc) return;
    activeSrc = src;

    const incoming = useLayerA ? projImgB : projImgA;
    const outgoing = useLayerA ? projImgA : projImgB;
    useLayerA = !useLayerA;

    outgoing.classList.remove("is-active");
    outgoing.classList.add("is-exiting");

    incoming.classList.remove("is-exiting");
    incoming.src = src;
    incoming.alt = `${title} preview`;
    void incoming.offsetWidth;
    incoming.classList.add("is-active");

    window.setTimeout(() => {
      outgoing.classList.remove("is-exiting");
    }, 620);
  };

  const renderPalette = (str) => {
    if (!str) return;
    projPalette.innerHTML = "";
    str.split(",").forEach((hex) => {
      const dot = document.createElement("i");
      dot.style.backgroundColor = hex.trim();
      projPalette.appendChild(dot);
    });
  };

  // Side-aware spring positioning — ALWAYS stays in open negative space opposite the title!
  let targetX = 0;
  let targetY = 0;
  let currentX = 0;
  let currentY = 0;
  let currentTilt = 0;
  let isVisible = false;
  let rafId = null;

  const computeAnchor = (item, pointerY) => {
    const pw = projection.offsetWidth || 380;
    const ph = projection.offsetHeight || 275;
    const padY = 28;
    const rightGutter = Math.max(120, window.innerWidth * 0.085);
    const x = Math.max(36, window.innerWidth - pw - rightGutter);

    const rect = item.getBoundingClientRect();
    const anchorY = typeof pointerY === "number" ? pointerY : rect.top + rect.height / 2;
    let y = anchorY - ph * 0.5;
    y = Math.max(padY, Math.min(y, window.innerHeight - ph - padY));

    return { x, y };
  };

  const tick = () => {
    const ease = reducedMotion() ? 1 : 0.13;
    const dx = targetX - currentX;
    const dy = targetY - currentY;

    currentX += dx * ease;
    currentY += dy * ease;

    // Delicate vertical-velocity tilt for physical projection weight
    const targetTilt = Math.max(-2.2, Math.min(2.2, dy * 0.028));
    currentTilt += (targetTilt - currentTilt) * 0.14;

    const scale = isVisible ? 1 : 0.94;
    projection.style.transform = `translate3d(${currentX.toFixed(1)}px, ${currentY.toFixed(1)}px, 0) scale(${scale}) rotate(${currentTilt.toFixed(2)}deg)`;

    if (isVisible || Math.abs(dy) > 0.3 || Math.abs(dx) > 0.3) {
      rafId = window.requestAnimationFrame(tick);
    } else {
      rafId = null;
    }
  };

  const startLoop = () => {
    if (rafId === null) rafId = window.requestAnimationFrame(tick);
  };

  let activeIdx = -1;

  const activate = (idx, pointerY, showProj = true) => {
    const item = items[idx];
    if (!item) return;

    items.forEach((el, i) => el.classList.toggle("is-active", i === idx));
    pips.forEach((p, i) => p.classList.toggle("is-active", i === idx));
    list.classList.add("has-active");
    body.classList.add("is-hovering");

    const accent = item.style.getPropertyValue("--accent").trim() || "#38ddf2";
    const amb1 = item.style.getPropertyValue("--ambient").trim() || "rgba(56,221,242,0.2)";
    const amb2 = item.style.getPropertyValue("--ambient-2").trim() || "rgba(7,89,133,0.26)";

    root.style.setProperty("--active-accent", accent);
    root.style.setProperty("--active-ambient", amb1);
    root.style.setProperty("--active-ambient-2", amb2);

    const num = item.dataset.index || String(idx + 1).padStart(2, "0");
    ghostNum.textContent = num;
    headerLiveIndex.textContent = num;

    if (showProj && canProject()) {
      if (idx !== activeIdx) {
        projIndex.textContent = `${num} / 16`;
        projCat.textContent = item.dataset.category || "";
        renderPalette(item.dataset.palette);
        swapPlate(item.dataset.preview || "", item.dataset.title || "");
      }

      const pos = computeAnchor(item, pointerY);
      targetX = pos.x;
      targetY = pos.y;
      if (!isVisible) {
        currentX = pos.x;
        currentY = pos.y + 18;
      }
      isVisible = true;
      projection.classList.add("is-visible");
      startLoop();
    }

    activeIdx = idx;
  };

  const clear = () => {
    items.forEach((el) => el.classList.remove("is-active"));
    pips.forEach((p) => p.classList.remove("is-active"));
    list.classList.remove("has-active");
    body.classList.remove("is-hovering");
    isVisible = false;
    projection.classList.remove("is-visible");
    startLoop();
  };

  items.forEach((item, i) => {
    item.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse") return;
      activate(i, e.clientY, true);
    });

    item.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse" || !canProject()) return;
      const pos = computeAnchor(item, e.clientY);
      targetX = pos.x;
      targetY = pos.y;
      startLoop();
    });

    const link = item.querySelector("a");
    if (link) {
      link.addEventListener("focus", () => {
        if (!link.matches(":focus-visible")) return;
        activate(i, null, true);
      });
      link.addEventListener("blur", clear);
    }
  });

  list.addEventListener("pointerleave", clear);
  spectrumBar.addEventListener("pointerleave", clear);

  // Subtle keyboard arrow exploration
  window.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "ArrowDown") {
      const next = (activeIdx + 1 + items.length) % items.length;
      activate(next, null, true);
      items[next].scrollIntoView({ behavior: "smooth", block: "nearest" });
    } else if (e.key === "ArrowUp") {
      const prev = activeIdx <= 0 ? items.length - 1 : activeIdx - 1;
      activate(prev, null, true);
      items[prev].scrollIntoView({ behavior: "smooth", block: "nearest" });
    } else if (e.key === "Escape") {
      clear();
    }
  });

  window.addEventListener("scroll", () => {
    if (isVisible && activeIdx >= 0) {
      const pos = computeAnchor(items[activeIdx], null);
      targetX = pos.x;
      targetY = pos.y;
      startLoop();
    }
  }, { passive: true });
})();

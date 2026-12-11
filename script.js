// ===== Bernard Gowa — portfolio scripts =====
(function () {
  "use strict";

  // ---------- Footer year ----------
  document.getElementById("year").textContent = new Date().getFullYear();

  // ---------- Header border on scroll ----------
  const header = document.querySelector(".site-header");
  const onScroll = () => header.classList.toggle("scrolled", window.scrollY > 8);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // ---------- Mobile menu ----------
  const toggle = document.querySelector(".nav-toggle");
  const links = document.getElementById("nav-links");
  toggle.addEventListener("click", () => {
    const open = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", String(!open));
    toggle.setAttribute("aria-label", open ? "Open menu" : "Close menu");
    links.classList.toggle("open", !open);
  });
  links.querySelectorAll("a").forEach((a) =>
    a.addEventListener("click", () => {
      toggle.setAttribute("aria-expanded", "false");
      links.classList.remove("open");
    })
  );

  // ---------- Highlight current section in nav ----------
  const navAnchors = [...links.querySelectorAll('a[href^="#"]')];
  const sections = navAnchors
    .map((a) => document.querySelector(a.getAttribute("href")))
    .filter(Boolean);
  if ("IntersectionObserver" in window) {
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            navAnchors.forEach((a) =>
              a.classList.toggle("active", a.getAttribute("href") === "#" + e.target.id)
            );
          }
        });
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );
    sections.forEach((s) => spy.observe(s));
  }

  // ---------- Reveal on scroll ----------
  const revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("visible");
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("visible"));
  }

  // ---------- Project filters ----------
  const filters = document.querySelectorAll(".filter");
  const cards = document.querySelectorAll(".card");
  filters.forEach((btn) =>
    btn.addEventListener("click", () => {
      const f = btn.dataset.filter;
      filters.forEach((b) => b.classList.toggle("is-active", b === btn));
      cards.forEach((card) => {
        const cats = card.dataset.cat.split(" ");
        card.classList.toggle("hidden", f !== "all" && !cats.includes(f));
      });
    })
  );

  // ---------- Sensor-data widget (thesis demo) ----------
  const svg = document.getElementById("sensor-chart");
  const imputeBtn = document.getElementById("impute-btn");
  const statusBadge = document.getElementById("widget-status");
  const NS = "http://www.w3.org/2000/svg";
  const W = 320, H = 140, PAD = 10, N = 48;

  // Smooth "sensor" signal (e.g. temperature over a day)
  const truth = Array.from({ length: N }, (_, i) =>
    50 + 22 * Math.sin(i / 6.5) + 8 * Math.sin(i / 2.3 + 1)
  );
  // Two gaps where the sensor "went offline"
  const gaps = [[12, 18], [31, 36]]; // inclusive index ranges
  const isMissing = (i) => gaps.some(([a, b]) => i >= a && i <= b);
  const missingCount = truth.filter((_, i) => isMissing(i)).length;
  statusBadge.textContent = missingCount + " values missing";

  const x = (i) => PAD + (i / (N - 1)) * (W - PAD * 2);
  const y = (v) => H - PAD - ((v - 10) / 90) * (H - PAD * 2);
  const el = (tag, attrs) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  };

  // Gridlines
  [0.25, 0.5, 0.75].forEach((t) => {
    const gy = PAD + t * (H - PAD * 2);
    svg.appendChild(el("line", { x1: PAD, x2: W - PAD, y1: gy, y2: gy, class: "grid" }));
  });

  // Highlighted gap zones
  const zones = gaps.map(([a, b]) => {
    const z = el("rect", {
      x: x(a - 1), y: PAD, width: x(b + 1) - x(a - 1), height: H - PAD * 2, rx: 4, class: "gap-zone",
    });
    svg.appendChild(z);
    return z;
  });

  // Observed series, broken at the gaps
  let d = "", penDown = false;
  truth.forEach((v, i) => {
    if (isMissing(i)) { penDown = false; return; }
    d += (penDown ? " L" : " M") + x(i).toFixed(1) + " " + y(v).toFixed(1);
    penDown = true;
  });
  svg.appendChild(el("path", { d: d.trim(), class: "series" }));

  // Imputed segments: cubic Hermite interpolation using the slopes on each side of the gap
  const imputedPaths = [];
  const imputedDots = [];
  gaps.forEach(([a, b]) => {
    const i0 = a - 1, i1 = b + 1;
    const y0 = truth[i0], y1 = truth[i1];
    const m0 = truth[i0] - truth[i0 - 1];
    const m1 = truth[i1 + 1] - truth[i1];
    const span = i1 - i0;
    let pd = "M" + x(i0).toFixed(1) + " " + y(y0).toFixed(1);
    for (let i = a; i <= i1; i++) {
      const t = (i - i0) / span, t2 = t * t, t3 = t2 * t;
      const v = (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * span * m0 +
                (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * span * m1;
      pd += " L" + x(i).toFixed(1) + " " + y(v).toFixed(1);
      if (i <= b) {
        const dot = el("circle", { cx: x(i), cy: y(v), r: 2.4, class: "imputed-dot", opacity: 0 });
        svg.appendChild(dot);
        imputedDots.push(dot);
      }
    }
    const p = el("path", { d: pd, class: "imputed" });
    svg.appendChild(p);
    const len = p.getTotalLength();
    p.style.strokeDasharray = len;
    p.style.strokeDashoffset = len;
    imputedPaths.push({ p, len });
  });

  let filled = false;
  imputeBtn.addEventListener("click", () => {
    filled = !filled;
    imputeBtn.setAttribute("aria-pressed", String(filled));
    imputeBtn.textContent = filled ? "Reset" : "Fill the gaps";
    imputedPaths.forEach(({ p, len }) => {
      p.style.strokeDasharray = filled ? "4 4" : len;
      p.style.strokeDashoffset = filled ? 0 : len;
    });
    imputedDots.forEach((dot) => dot.setAttribute("opacity", filled ? 1 : 0));
    zones.forEach((z) => (z.style.opacity = filled ? 0.35 : 1));
    statusBadge.classList.toggle("ok", filled);
    statusBadge.textContent = filled ? missingCount + " values estimated" : missingCount + " values missing";
  });
})();

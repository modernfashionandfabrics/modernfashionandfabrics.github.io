(() => {
  const TOTAL_FRAMES = 168;
  const FRAME_PREFIX = "frames/ezgif-frame-";
  const FRAME_EXT = ".webp";
  // Phones load every second frame: half the data and memory
  const LITE = window.matchMedia("(max-width: 700px)").matches || !!(navigator.connection && navigator.connection.saveData);
  // In the installed app, open quickly and keep loading behind the screen
  const APP = document.documentElement.classList.contains("app");
  const INITIAL_UNLOCK_COUNT = APP ? 12 : LITE ? 45 : 90;
  const PRELOAD_CONCURRENCY = 8;

  const canvas = document.getElementById("frame-canvas");
  const ctx = canvas.getContext("2d", { alpha: false });
  const scrollTrack = document.getElementById("scroll-track");
  const loader = document.getElementById("loader");
  const loaderBar = document.getElementById("loader-bar");
  const loaderText = document.getElementById("loader-text");
  const frameBadge = document.getElementById("frame-badge");
  const cleanToggle = document.getElementById("clean-toggle");
  const replayBtn = document.getElementById("replay-btn");
  const subheadline = document.getElementById("sequence-subheadline");
  const headline = document.querySelector(".sequence-headline");
  const sequenceSearch = document.getElementById("sequence-search");
  const searchForm = document.getElementById("sequence-search-form");
  const searchInput = document.getElementById("sequence-search-input");
  const searchClear = document.getElementById("sequence-search-clear");
  const searchResults = document.getElementById("sequence-search-results");
  const scrollCue = document.getElementById("scroll-cue");
  const menuToggle = document.getElementById("menu-toggle");
  const mobileNav = document.getElementById("mobile-nav");
  const navLinks = Array.from(document.querySelectorAll(".nav-link, .mobile-nav-link"));
  const navSections = ["scroll-track", "craft", "lookbook", "sizing", "reviews", "care", "profile"]
    .map((id) => document.getElementById(id))
    .filter(Boolean);
  const beats = Array.from(document.querySelectorAll(".beat"));

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const frames = new Array(TOTAL_FRAMES);
  const loaded = new Array(TOTAL_FRAMES).fill(false);
  let loadedCount = 0;
  let loadTotal = TOTAL_FRAMES;
  let needsRender = true; // redraw only when something changed
  let renderedProgress = -1;
  let renderedScroll = -1;
  let lastDrawnIndex = -1;

  let targetProgress = 0;
  let smoothProgress = 0;
  let isAutoPlaying = false;
  let autoPlayLastTime = 0;
  const AUTO_PLAY_DURATION_MS = 7200; // Calm ~23 fps cinematic glide

  let cssWidth = 0;
  let cssHeight = 0;
  let dpr = 1;

  function padFrame(n) {
    return String(n).padStart(3, "0");
  }

  function frameUrl(index) {
    return `${index < 84 ? "frames/1-frames/" : "frames/2-frames/"}ezgif-frame-${padFrame(index + 1)}${FRAME_EXT}`;
  }

  function resizeCanvas() {
    // The frames are 1280x720, so a higher pixel ratio only costs speed
    const nextDpr = Math.min(window.devicePixelRatio || 1, LITE ? 1.25 : 1.5);
    const nextWidth = canvas.clientWidth || window.innerWidth;
    const nextHeight = canvas.clientHeight || window.innerHeight;
    // Phones fire resize while the address bar slides; skip it so the shirt does not jump
    if (nextWidth === cssWidth && nextHeight === cssHeight && nextDpr === dpr) return;
    dpr = nextDpr;
    cssWidth = nextWidth;
    cssHeight = nextHeight;
    canvas.width = Math.max(1, Math.round(cssWidth * dpr));
    canvas.height = Math.max(1, Math.round(cssHeight * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = LITE ? "low" : "high";
    drawBestAvailable(Math.round(smoothProgress * (TOTAL_FRAMES - 1)), true);
  }

  function drawImageCover(img) {
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    if (!iw || !ih) return;

    const canvasRatio = cssWidth / cssHeight;
    const imageRatio = iw / ih;

    // Full-bleed cover on desktop/landscape/square windows; gentle contain blend only on portrait phones
    let drawW, drawH;
    if (canvasRatio < 1.0) {
      const containScale = Math.min(cssWidth / iw, cssHeight / ih);
      const coverScale = Math.max(cssWidth / iw, cssHeight / ih);
      const blendedScale = containScale + (coverScale - containScale) * 0.3;
      drawW = iw * blendedScale;
      drawH = ih * blendedScale;
    } else if (canvasRatio > imageRatio) {
      drawW = cssWidth;
      drawH = cssWidth / imageRatio;
    } else {
      drawH = cssHeight;
      drawW = cssHeight * imageRatio;
    }

    const offsetX = (cssWidth - drawW) * 0.5;
    const offsetY = (cssHeight - drawH) * 0.5;

    ctx.fillStyle = "#e0dad2";
    ctx.fillRect(0, 0, cssWidth, cssHeight);
    // Portrait phones: stretch the frame's top and bottom edges so the studio wall and floor fill the screen
    if (offsetY > 0) {
      ctx.drawImage(img, 0, 0, iw, 2, offsetX, 0, drawW, offsetY + 1);
      ctx.drawImage(img, 0, ih - 2, iw, 2, offsetX, offsetY + drawH - 1, drawW, cssHeight - offsetY - drawH + 1);
    }
    ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
  }

  function findNearestLoaded(index) {
    if (loaded[index]) return index;
    for (let dist = 1; dist < TOTAL_FRAMES; dist++) {
      if (index - dist >= 0 && loaded[index - dist]) return index - dist;
      if (index + dist < TOTAL_FRAMES && loaded[index + dist]) return index + dist;
    }
    return -1;
  }

  function drawBestAvailable(requestedIndex, force = false) {
    const clamped = Math.max(0, Math.min(TOTAL_FRAMES - 1, requestedIndex));
    const chosen = findNearestLoaded(clamped);
    if (chosen === -1) return;
    if (!force && chosen === lastDrawnIndex) return;
    drawImageCover(frames[chosen]);
    lastDrawnIndex = chosen;
  }

  function updatePreloadUI() {
    const ratio = loadedCount / loadTotal;
    const pct = Math.round(ratio * 100);
    loaderBar.style.width = `${pct}%`;
    loaderText.textContent = `${loadedCount} / ${loadTotal}`;

    if (loaded[0] && loadedCount >= INITIAL_UNLOCK_COUNT) {
      loader.classList.add("is-ready");
    }
  }

  // Phones drop decoded pictures and unpack them again mid-scroll; a small bitmap stays ready
  async function toBitmap(img) {
    if (!window.createImageBitmap) return img;
    try {
      const bmp = await createImageBitmap(img, { resizeWidth: 896, resizeHeight: 504, resizeQuality: "medium" });
      if (bmp.width === 896) return bmp;
      bmp.close(); // browser ignored the resize: full size would use too much memory
    } catch (e) {}
    return img;
  }

  function loadSingleFrame(index) {
    return new Promise((resolve) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = async () => {
        try { await img.decode(); } catch (e) {} // decode before first draw to avoid stutter
        frames[index] = LITE ? await toBitmap(img) : img;
        loaded[index] = true;
        loadedCount++;
        needsRender = true;
        updatePreloadUI();
        if (index === 0 || lastDrawnIndex === -1) {
          drawBestAvailable(Math.round(smoothProgress * (TOTAL_FRAMES - 1)), true);
        }
        resolve();
      };
      img.onerror = () => {
        loadedCount++;
        updatePreloadUI();
        resolve();
      };
      img.src = frameUrl(index);
    });
  }

  // Load key anchor frames first (0, every 12th, last) for instant smooth scrubbing everywhere
  function buildLoadOrder() {
    const seen = new Set();
    const order = [];
    const push = (i) => {
      if (i >= 0 && i < TOTAL_FRAMES && !seen.has(i)) {
        seen.add(i);
        order.push(i);
      }
    };
    push(0);
    for (let i = 0; i < TOTAL_FRAMES; i += 12) push(i);
    push(TOTAL_FRAMES - 1);
    for (let i = 0; i < TOTAL_FRAMES; i += 4) push(i);
    for (let i = 0; i < TOTAL_FRAMES; i += 2) push(i);
    if (!LITE) for (let i = 0; i < TOTAL_FRAMES; i++) push(i);
    return order;
  }

  function startPreloading() {
    const queue = buildLoadOrder();
    loadTotal = queue.length;
    let cursor = 0;

    async function worker() {
      while (cursor < queue.length) {
        const idx = queue[cursor++];
        await loadSingleFrame(idx);
      }
    }

    const workers = Array.from({ length: PRELOAD_CONCURRENCY }, () => worker());
    Promise.all(workers).then(() => {
      loader.classList.add("is-ready");
    });
  }

  function getMaxScroll() {
    return Math.max(1, scrollTrack.offsetHeight - (cssHeight || window.innerHeight));
  }

  function readScrollProgress() {
    const top = scrollTrack.getBoundingClientRect().top;
    const raw = -top / getMaxScroll();
    return Math.max(0, Math.min(1, raw));
  }

  function scrollToProgress(progress, behavior = "auto") {
    const clamped = Math.max(0, Math.min(1, progress));
    const targetY = scrollTrack.offsetTop + clamped * getMaxScroll();
    window.scrollTo({ top: targetY, behavior });
  }

  function updateBeats(p) {
    // Fade opening scroll cue once user begins scrolling
    if (scrollCue) {
      let cueAlpha = 1;
      if (p >= 0.12) {
        cueAlpha = 0;
      } else if (p > 0.03) {
        const t = (p - 0.03) / 0.09;
        cueAlpha = 1 - t * t * (3 - 2 * t);
      }
      scrollCue.style.opacity = cueAlpha.toFixed(3);
      scrollCue.style.transform = `translate(-50%, ${((1 - cueAlpha) * 8).toFixed(1)}px)`;
    }

    // Transparent search bar: visible before scroll starts, hidden during shirt animation, reappears after it ends
    if (sequenceSearch) {
      let searchAlpha = 0;
      if (p <= 0.02) {
        searchAlpha = 1;
      } else if (p < 0.07) {
        const t = (p - 0.02) / (0.07 - 0.02);
        searchAlpha = 1 - t * t * (3 - 2 * t);
      } else if (p >= 0.96) {
        searchAlpha = 1;
      } else if (p > 0.89) {
        const t = (p - 0.89) / (0.96 - 0.89);
        searchAlpha = t * t * (3 - 2 * t);
      }
      // Company name and tagline leave and return together with the search bar
      for (const el of [headline, subheadline]) {
        if (!el) continue;
        el.style.opacity = searchAlpha.toFixed(3);
        el.style.transform = `translateY(${((1 - searchAlpha) * -10).toFixed(1)}px)`;
      }
      sequenceSearch.style.opacity = searchAlpha.toFixed(3);
      sequenceSearch.style.transform = `translateY(${((1 - searchAlpha) * -8).toFixed(1)}px)`;
      const hidden = searchAlpha <= 0.05;
      sequenceSearch.classList.toggle("is-hidden", hidden);
      if (hidden && searchResults && !searchResults.hidden) {
        searchResults.hidden = true;
      }
    }

    for (const beat of beats) {
      const start = parseFloat(beat.dataset.start);
      const end = parseFloat(beat.dataset.end);
      const fadeIn = parseFloat(beat.dataset.fadeIn) || 0;
      const fadeOut = parseFloat(beat.dataset.fadeOut) || 0;

      let alpha = 0;
      if (p >= start && p <= end) {
        alpha = 1;
        if (fadeIn > 0 && p < start + fadeIn) {
          alpha = (p - start) / fadeIn;
        }
        if (fadeOut > 0 && p > end - fadeOut) {
          alpha = Math.min(alpha, (end - p) / fadeOut);
        }
      }
      alpha = Math.max(0, Math.min(1, alpha));
      // Smoothstep easing on opacity
      const eased = alpha * alpha * (3 - 2 * alpha);
      beat.style.opacity = eased.toFixed(3);
      beat.dataset.active = eased > 0.25 ? "true" : "false";

      if (beat.classList.contains("beat-hero")) {
        const lift = (1 - eased) * -18;
        beat.style.transform = `translateY(${lift.toFixed(1)}px)`;
      } else if (window.innerWidth > 1080) {
        const drift = (1 - eased) * 18;
        beat.style.transform = `translateY(calc(-50% + ${drift.toFixed(1)}px))`;
      } else {
        const drift = (1 - eased) * 14;
        beat.style.transform = `translate(-50%, ${drift.toFixed(1)}px)`;
      }
    }
  }

  function updateHUD(p, frameIndex) {
    const frameNumber = frameIndex + 1;
    if (frameBadge) {
      frameBadge.textContent = `${padFrame(frameNumber)} / ${TOTAL_FRAMES}`;
    }
  }

  function updateChromeVisibility() {
    const rect = scrollTrack.getBoundingClientRect();
    const pastSequence = rect.bottom <= window.innerHeight * 0.85;
    document.body.classList.toggle("past-sequence", pastSequence);
    updateActiveNavLink();
  }

  function updateActiveNavLink() {
    const probeOffset = Math.min(220, window.innerHeight * 0.32);
    let activeId = "scroll-track";
    for (const sec of navSections) {
      if (sec.getBoundingClientRect().top <= probeOffset) {
        activeId = sec.id;
      }
    }
    for (const link of navLinks) {
      link.classList.toggle("is-active", link.dataset.section === activeId);
    }
  }

  function setMobileMenu(open) {
    if (!menuToggle || !mobileNav) return;
    mobileNav.hidden = !open;
    menuToggle.setAttribute("aria-expanded", String(open));
  }

  function setAutoPlay(playing) {
    isAutoPlaying = playing;
    if (playing) {
      if (targetProgress >= 0.995) {
        targetProgress = 0;
        smoothProgress = 0;
        scrollToProgress(0, "auto");
      }
      autoPlayLastTime = performance.now();
    }
  }

  window.addEventListener("resize", () => { needsRender = true; }, { passive: true });

  function onScroll() {
    if (!isAutoPlaying) {
      targetProgress = readScrollProgress();
    }
  }

  // Event listeners
  window.addEventListener("resize", resizeCanvas, { passive: true });
  window.addEventListener("scroll", onScroll, { passive: true });

  // Cancel auto-play cleanly if the user takes over scrolling
  window.addEventListener(
    "wheel",
    () => {
      if (isAutoPlaying) setAutoPlay(false);
    },
    { passive: true }
  );
  window.addEventListener(
    "touchmove",
    () => {
      if (isAutoPlaying) setAutoPlay(false);
    },
    { passive: true }
  );

  // Keyboard support
  window.addEventListener("keydown", (e) => {
    const el = document.activeElement;
    const tag = el ? el.tagName : "";
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (el && el.isContentEditable)) {
      return;
    }
    if (e.code === "Space" && tag !== "BUTTON" && tag !== "SUMMARY" && tag !== "A") {
      e.preventDefault();
      setAutoPlay(!isAutoPlaying);
    } else if (e.code === "ArrowRight" && tag !== "BUTTON") {
      setAutoPlay(false);
      targetProgress = Math.min(1, targetProgress + 1 / (TOTAL_FRAMES - 1));
      scrollToProgress(targetProgress, "auto");
    } else if (e.code === "ArrowLeft" && tag !== "BUTTON") {
      setAutoPlay(false);
      targetProgress = Math.max(0, targetProgress - 1 / (TOTAL_FRAMES - 1));
      scrollToProgress(targetProgress, "auto");
    } else if (e.code === "Home") {
      setAutoPlay(false);
      targetProgress = 0;
      scrollToProgress(0, "smooth");
    } else if (e.code === "End") {
      setAutoPlay(false);
      targetProgress = 1;
      scrollToProgress(1, "smooth");
    }
  });

  cleanToggle.addEventListener("click", () => {
    const active = document.body.classList.toggle("clean-view");
    cleanToggle.setAttribute("aria-pressed", String(active));
    cleanToggle.textContent = active ? "Show Copy" : "Clean View";
  });

  replayBtn.addEventListener("click", () => {
    setAutoPlay(false);
    targetProgress = 0;
    scrollToProgress(0, "smooth");
  });

  // Main render loop
  function tick(now) {
    if (isAutoPlaying) {
      const dt = Math.min(64, now - autoPlayLastTime);
      autoPlayLastTime = now;
      targetProgress = Math.min(1, targetProgress + dt / AUTO_PLAY_DURATION_MS);
      scrollToProgress(targetProgress, "auto");
      if (targetProgress >= 1) {
        setAutoPlay(false);
      }
    }

    const lerpFactor = prefersReducedMotion || isAutoPlaying ? 1 : LITE ? 0.28 : 0.14;
    smoothProgress += (targetProgress - smoothProgress) * lerpFactor;
    if (Math.abs(targetProgress - smoothProgress) < 0.00015) {
      smoothProgress = targetProgress;
    }

    const frameIndex = Math.max(
      0,
      Math.min(TOTAL_FRAMES - 1, Math.round(smoothProgress * (TOTAL_FRAMES - 1)))
    );

    // Do nothing while the page is still, so the phone can rest
    if (needsRender || smoothProgress !== renderedProgress || window.scrollY !== renderedScroll) {
      // In the app, skip the animation work once it has scrolled out of sight
      const away = (APP || LITE) && !needsRender && window.scrollY > scrollTrack.offsetHeight + 200 && renderedScroll > scrollTrack.offsetHeight + 200;
      if (APP || LITE) canvas.style.visibility = away ? "hidden" : "";
      if (!away) {
        drawBestAvailable(frameIndex);
        updateHUD(smoothProgress, frameIndex);
        updateBeats(smoothProgress);
        updateChromeVisibility();
      }
      needsRender = false;
      renderedProgress = smoothProgress;
      renderedScroll = window.scrollY;
    }

    requestAnimationFrame(tick);
  }

  // Terra sections interactions (unit tabs + newsletter dispatch)
  if (menuToggle && mobileNav) {
    menuToggle.addEventListener("click", () => {
      setMobileMenu(mobileNav.hidden);
    });
    document.addEventListener("click", (e) => {
      if (!mobileNav.hidden && !mobileNav.contains(e.target) && !menuToggle.contains(e.target)) {
        setMobileMenu(false);
      }
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !mobileNav.hidden) {
        setMobileMenu(false);
      }
    });
  }

  document.querySelectorAll('.topbar a[href^="#"], #mobile-nav a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", (e) => {
      const targetId = anchor.getAttribute("href").slice(1);
      const targetEl = document.getElementById(targetId);
      if (!targetEl) return;
      e.preventDefault();
      setAutoPlay(false);
      setMobileMenu(false);
      targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  const unitTabs = document.querySelectorAll(".unit-tab");
  unitTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      unitTabs.forEach((t) => {
        const active = t === tab;
        t.setAttribute("aria-selected", active ? "true" : "false");
        t.setAttribute("tabindex", active ? "0" : "-1");
        t.className = active
          ? "unit-tab pb-gutter-md border-b-2 border-on-surface text-on-surface font-label text-label-lg uppercase tracking-wider cursor-pointer"
          : "unit-tab pb-gutter-md border-b-2 border-transparent text-on-surface-variant hover:text-on-surface font-label text-label-lg uppercase tracking-wider cursor-pointer transition-colors duration-state-change";
        const panel = document.getElementById(t.getAttribute("aria-controls"));
        if (panel) panel.hidden = !active;
      });
    });
  });

  const newsletterForm = document.getElementById("newsletter-form");
  const newsletterStatus = document.getElementById("newsletter-status");
  if (newsletterForm && newsletterStatus) {
    newsletterForm.addEventListener("submit", (e) => {
      e.preventDefault();
      newsletterStatus.hidden = false;
    });
  }

  // Search index & live section jump
  const SEARCH_ITEMS = [
    { label: "Scroll Sequence", tag: "Sequence", target: "scroll-track", keywords: "animation t-shirt scroll" },
    { label: "Our Service", tag: "Services", target: "craft", keywords: "garment factory fabric sewing cutting order buyer" },
    { label: "T-shirts and Pants", tag: "Products", target: "lookbook", keywords: "tshirt t-shirt pants trousers product sample" },
    { label: "How We Work", tag: "Process", target: "care", keywords: "order fabric purchase cutting sewing process" }
  ];

  function jumpToSection(targetId) {
    const el = document.getElementById(targetId);
    if (!el) return;
    setAutoPlay(false);
    if (searchResults) searchResults.hidden = true;
    if (searchInput) searchInput.blur();
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function renderSearchResults(query) {
    if (!searchResults) return;
    const q = query.trim().toLowerCase();
    const matches = q
      ? SEARCH_ITEMS.filter(
          (item) =>
            item.label.toLowerCase().includes(q) ||
            item.tag.toLowerCase().includes(q) ||
            item.keywords.toLowerCase().includes(q)
        )
      : SEARCH_ITEMS.slice(0, 5);

    searchResults.innerHTML = "";
    if (matches.length === 0) {
      const li = document.createElement("li");
      li.className = "search-empty";
      li.textContent = `No matches for "${query.trim()}"`;
      searchResults.appendChild(li);
    } else {
      matches.slice(0, 6).forEach((item) => {
        const li = document.createElement("li");
        li.setAttribute("role", "option");
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "search-result-btn";
        const textSpan = document.createElement("span");
        textSpan.textContent = item.label;
        const tagSpan = document.createElement("span");
        tagSpan.className = "search-result-tag";
        tagSpan.textContent = item.tag;
        btn.appendChild(textSpan);
        btn.appendChild(tagSpan);
        btn.addEventListener("click", () => jumpToSection(item.target));
        li.appendChild(btn);
        searchResults.appendChild(li);
      });
    }
    searchResults.hidden = false;
  }

  if (searchForm && searchInput && searchResults && searchClear) {
    searchInput.addEventListener("focus", () => {
      if (!sequenceSearch.classList.contains("is-hidden")) {
        renderSearchResults(searchInput.value);
      }
    });
    searchInput.addEventListener("input", () => {
      searchClear.hidden = searchInput.value.length === 0;
      renderSearchResults(searchInput.value);
    });
    searchClear.addEventListener("click", () => {
      searchInput.value = "";
      searchClear.hidden = true;
      searchInput.focus();
      renderSearchResults("");
    });
    searchForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const q = searchInput.value.trim().toLowerCase();
      if (!q) {
        renderSearchResults("");
        return;
      }
      const match = SEARCH_ITEMS.find(
        (item) =>
          item.label.toLowerCase().includes(q) ||
          item.tag.toLowerCase().includes(q) ||
          item.keywords.toLowerCase().includes(q)
      );
      if (match) {
        jumpToSection(match.target);
      } else {
        renderSearchResults(searchInput.value);
      }
    });
    document.addEventListener("click", (e) => {
      if (!searchResults.hidden && !sequenceSearch.contains(e.target)) {
        searchResults.hidden = true;
      }
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !searchResults.hidden) {
        searchResults.hidden = true;
        searchInput.blur();
      }
    });
  }

  // Boot
  resizeCanvas();
  targetProgress = readScrollProgress();
  smoothProgress = targetProgress;
  updateChromeVisibility();
  startPreloading();
  requestAnimationFrame(tick);
})();

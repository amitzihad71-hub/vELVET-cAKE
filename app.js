(() => {
  const TOTAL_FRAMES = 118;
  const FRAME_PATH = (index) =>
    `frames/ezgif-frame-${String(index + 1).padStart(3, "0")}.jpg`;

  const canvas = document.getElementById("frame-canvas");
  const ctx = canvas.getContext("2d", { alpha: false });
  const stage = document.getElementById("scroll-stage");

  const preloader = document.getElementById("preloader");
  const preloaderBar = document.getElementById("preloader-bar");
  const preloaderPercent = document.getElementById("preloader-percent");
  const preloaderCount = document.getElementById("preloader-count");

  const hudFrame = document.getElementById("hud-frame");
  const hudPercent = document.getElementById("hud-percent");
  const hudScrubber = document.getElementById("hud-scrubber");
  const hudFill = document.getElementById("hud-scrubber-fill");
  const hudThumb = document.getElementById("hud-scrubber-thumb");

  const autoplayBtn = document.getElementById("autoplay-btn");
  const autoplayIcon = document.getElementById("autoplay-icon");
  const autoplayLabel = document.getElementById("autoplay-label");

  const siteNav = document.getElementById("site-nav");
  const navBrand = document.getElementById("nav-brand");
  const navLinks = Array.from(document.querySelectorAll(".nav-link"));
  const mobileMenuBtn = document.getElementById("mobile-menu-btn");
  const mobileMenu = document.getElementById("mobile-menu");
  const allNavAnchors = Array.from(document.querySelectorAll("#site-nav a[href^='#']"));
  const navSections = ["ingredients", "menu", "our-story", "reviews"]
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  const beats = Array.from(document.querySelectorAll(".story-beat")).map((el) => ({
    el,
    start: parseFloat(el.dataset.start),
    end: parseFloat(el.dataset.end),
    isTop: el.classList.contains("story-beat--top"),
    isLeft: el.classList.contains("story-beat--left"),
    isRight: el.classList.contains("story-beat--right"),
  }));

  const frames = new Array(TOTAL_FRAMES);
  let loadedCount = 0;
  let preloaderDismissed = false;

  let targetProgress = 0;
  let currentProgress = 0;
  let lastDrawnIndex = -1;
  let isAutoPlaying = false;
  let isScrubbing = false;
  let canvasWidth = 0;
  let canvasHeight = 0;

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvasWidth = width;
    canvasHeight = height;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    lastDrawnIndex = -1;
    drawFrame(Math.round(currentProgress * (TOTAL_FRAMES - 1)));
  }

  function findNearestLoadedFrame(index) {
    if (frames[index] && frames[index].complete && frames[index].naturalWidth > 0) {
      return frames[index];
    }
    for (let offset = 1; offset < TOTAL_FRAMES; offset++) {
      const prev = index - offset;
      if (prev >= 0 && frames[prev] && frames[prev].complete && frames[prev].naturalWidth > 0) {
        return frames[prev];
      }
      const next = index + offset;
      if (next < TOTAL_FRAMES && frames[next] && frames[next].complete && frames[next].naturalWidth > 0) {
        return frames[next];
      }
    }
    return null;
  }

  function drawFrame(index) {
    const img = findNearestLoadedFrame(index);
    if (!img) return;

    const vw = canvasWidth;
    const vh = canvasHeight;
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;

    // Cover on landscape; gently blend toward showing full width on portrait screens
    const coverScale = Math.max(vw / iw, vh / ih);
    const containScale = Math.min(vw / iw, vh / ih);
    const isPortrait = vw < vh;
    const scale = isPortrait ? containScale * 0.45 + coverScale * 0.55 : coverScale;

    const drawW = iw * scale;
    const drawH = ih * scale;
    const dx = (vw - drawW) * 0.5;
    const dy = (vh - drawH) * 0.5;

    ctx.fillStyle = "#0e0705";
    ctx.fillRect(0, 0, vw, vh);
    ctx.drawImage(img, dx, dy, drawW, drawH);
  }

  function computeScrollProgress() {
    const rect = stage.getBoundingClientRect();
    const scrollable = stage.offsetHeight - window.innerHeight;
    if (scrollable <= 0) return 0;
    return clamp(-rect.top / scrollable, 0, 1);
  }

  function scrollToProgress(progress) {
    const scrollable = stage.offsetHeight - window.innerHeight;
    const stageTop = stage.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({
      top: stageTop + clamp(progress, 0, 1) * scrollable,
      behavior: "auto",
    });
  }

  function updateBeats(progress) {
    const mobile = window.innerWidth <= 768;

    for (const beat of beats) {
      const span = beat.end - beat.start;
      const fadeInEnd = beat.start + span * 0.25;
      const fadeOutStart = beat.start === 0 ? beat.end * 0.5 : beat.end - span * 0.25;

      let opacity = 0;
      if (progress >= beat.start && progress <= beat.end) {
        if (beat.start === 0) {
          opacity = progress <= fadeOutStart
            ? 1
            : (beat.end - progress) / (beat.end - fadeOutStart);
        } else if (progress < fadeInEnd) {
          opacity = (progress - beat.start) / (fadeInEnd - beat.start);
        } else if (progress > fadeOutStart && beat.end < 1) {
          opacity = (beat.end - progress) / (beat.end - fadeOutStart);
        } else {
          opacity = 1;
        }
      }

      opacity = clamp(opacity, 0, 1);
      const lift = (1 - opacity) * 18;
      beat.el.style.opacity = opacity.toFixed(3);

      if (beat.isTop || (mobile && (beat.isLeft || beat.isRight))) {
        beat.el.style.transform = `translate3d(-50%, ${lift.toFixed(1)}px, 0)`;
      } else if (beat.isLeft || beat.isRight) {
        beat.el.style.transform = `translate3d(0, calc(-50% + ${lift.toFixed(1)}px), 0)`;
      } else {
        beat.el.style.transform = `translate3d(0, ${lift.toFixed(1)}px, 0)`;
      }
    }
  }

  function updateHud(progress, frameIndex) {
    const pct = Math.round(progress * 100);
    const frameNumber = frameIndex + 1;
    hudFrame.textContent = `${String(frameNumber).padStart(3, "0")} / ${TOTAL_FRAMES}`;
    hudPercent.textContent = `${pct}%`;
    hudFill.style.width = `${progress * 100}%`;
    hudThumb.style.left = `${progress * 100}%`;
    hudScrubber.setAttribute("aria-valuenow", String(frameNumber));
  }

  function setAutoPlay(active) {
    isAutoPlaying = active;
    autoplayBtn.setAttribute("aria-pressed", String(active));
    autoplayIcon.textContent = active ? "❚❚" : "▶";
    autoplayLabel.textContent = active ? "Pause" : "Auto-Scroll";
  }

  function tick() {
    if (isAutoPlaying && !isScrubbing) {
      const next = targetProgress + 0.0022;
      if (next >= 1) {
        scrollToProgress(1);
        targetProgress = 1;
        setAutoPlay(false);
      } else {
        scrollToProgress(next);
        targetProgress = next;
      }
    } else if (!isScrubbing) {
      targetProgress = computeScrollProgress();
    }

    const smoothing = prefersReducedMotion ? 1 : 0.16;
    const diff = targetProgress - currentProgress;
    currentProgress = Math.abs(diff) < 0.0001 ? targetProgress : currentProgress + diff * smoothing;

    const frameIndex = clamp(
      Math.round(currentProgress * (TOTAL_FRAMES - 1)),
      0,
      TOTAL_FRAMES - 1
    );

    if (frameIndex !== lastDrawnIndex) {
      drawFrame(frameIndex);
      lastDrawnIndex = frameIndex;
    }

    updateBeats(currentProgress);
    updateHud(currentProgress, frameIndex);
    requestAnimationFrame(tick);
  }

  function preloadFrames() {
    // Prioritize frame 0 and evenly spaced keyframes first for fast interactive scrubbing
    const order = [];
    const seen = new Set();

    const add = (idx) => {
      if (!seen.has(idx)) {
        seen.add(idx);
        order.push(idx);
      }
    };

    add(0);
    for (let i = 0; i < TOTAL_FRAMES; i += 8) add(i);
    for (let i = 0; i < TOTAL_FRAMES; i++) add(i);

    let cursor = 0;
    const CONCURRENCY = 8;

    function updateProgressUI() {
      const pct = Math.round((loadedCount / TOTAL_FRAMES) * 100);
      preloaderBar.style.width = `${pct}%`;
      preloaderPercent.textContent = `${pct}%`;
      preloaderCount.textContent = `${loadedCount} / ${TOTAL_FRAMES} frames`;

      if ((loadedCount >= 24 || loadedCount === TOTAL_FRAMES) && !preloaderDismissed && frames[0]?.complete) {
        preloaderDismissed = true;
        setTimeout(() => {
          preloader.classList.add("is-hidden");
        }, 250);
      }
    }

    function loadNext() {
      if (cursor >= order.length) return;
      const frameIdx = order[cursor++];
      const img = new Image();
      img.decoding = "async";
      img.onload = img.onerror = () => {
        loadedCount++;
        if (frameIdx === 0) {
          drawFrame(0);
        }
        updateProgressUI();
        loadNext();
      };
      img.src = FRAME_PATH(frameIdx);
      frames[frameIdx] = img;
    }

    for (let i = 0; i < CONCURRENCY; i++) {
      loadNext();
    }
  }

  function scrubFromClientX(clientX) {
    const rect = hudScrubber.getBoundingClientRect();
    const ratio = clamp((clientX - rect.left) / rect.width, 0, 1);
    targetProgress = ratio;
    scrollToProgress(ratio);
  }

  hudScrubber.addEventListener("pointerdown", (e) => {
    setAutoPlay(false);
    isScrubbing = true;
    hudScrubber.setPointerCapture(e.pointerId);
    scrubFromClientX(e.clientX);
  });

  hudScrubber.addEventListener("pointermove", (e) => {
    if (isScrubbing) scrubFromClientX(e.clientX);
  });

  hudScrubber.addEventListener("pointerup", () => {
    isScrubbing = false;
  });

  hudScrubber.addEventListener("pointercancel", () => {
    isScrubbing = false;
  });

  hudScrubber.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      e.preventDefault();
      setAutoPlay(false);
      scrollToProgress(targetProgress + 1 / (TOTAL_FRAMES - 1));
    } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      e.preventDefault();
      setAutoPlay(false);
      scrollToProgress(targetProgress - 1 / (TOTAL_FRAMES - 1));
    }
  });

  autoplayBtn.addEventListener("click", () => {
    if (!isAutoPlaying && targetProgress >= 0.99) {
      scrollToProgress(0);
      targetProgress = 0;
      currentProgress = 0;
    }
    setAutoPlay(!isAutoPlaying);
  });

  function closeMobileMenu() {
    if (!mobileMenu || !mobileMenuBtn) return;
    mobileMenu.hidden = true;
    mobileMenuBtn.setAttribute("aria-expanded", "false");
  }

  function updateNavbarState() {
    if (!siteNav) return;
    const navHeight = siteNav.offsetHeight || 72;
    const stageRect = stage.getBoundingClientRect();
    const isPastStage = stageRect.bottom <= navHeight;

    siteNav.classList.toggle("site-nav--light", isPastStage);
    siteNav.classList.toggle("site-nav--scrolled", !isPastStage && window.scrollY > 24);

    let activeId = "";
    const probeY = navHeight + 120;
    for (const section of navSections) {
      const rect = section.getBoundingClientRect();
      if (rect.top <= probeY && rect.bottom > navHeight) {
        activeId = section.id;
      }
    }

    for (const link of navLinks) {
      const hrefId = link.getAttribute("href").slice(1);
      link.classList.toggle("is-active", hrefId === activeId);
    }
  }

  if (mobileMenuBtn && mobileMenu) {
    mobileMenuBtn.addEventListener("click", () => {
      const nextOpen = mobileMenu.hidden;
      mobileMenu.hidden = !nextOpen;
      mobileMenuBtn.setAttribute("aria-expanded", String(nextOpen));
    });
  }

  for (const anchor of allNavAnchors) {
    anchor.addEventListener("click", (e) => {
      const targetId = anchor.getAttribute("href").slice(1);
      const targetEl = document.getElementById(targetId);
      if (!targetEl) return;
      e.preventDefault();
      setAutoPlay(false);
      closeMobileMenu();
      const top = targetId === "scroll-stage"
        ? 0
        : targetEl.getBoundingClientRect().top + window.scrollY - 72;
      window.scrollTo({
        top: Math.max(0, top),
        behavior: prefersReducedMotion ? "auto" : "smooth",
      });
    });
  }

  if (navBrand) {
    navBrand.addEventListener("click", () => {
      closeMobileMenu();
    });
  }

  window.addEventListener("scroll", updateNavbarState, { passive: true });

  window.addEventListener("wheel", () => {
    if (isAutoPlaying) setAutoPlay(false);
  }, { passive: true });

  window.addEventListener("touchstart", () => {
    if (isAutoPlaying) setAutoPlay(false);
  }, { passive: true });

  window.addEventListener("resize", () => {
    resizeCanvas();
    updateNavbarState();
  });

  resizeCanvas();
  updateNavbarState();
  preloadFrames();
  requestAnimationFrame(tick);
})();

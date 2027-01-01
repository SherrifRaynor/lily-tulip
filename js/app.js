(() => {
  const $ = (id) => document.getElementById(id);
  const clamp = (v) => Math.max(0, Math.min(1, v));

  /* =========================================================
     1. Continuous Background Soundtrack (Coming Up Roses.mp3)
     No pause/stop/mute UI exposed anywhere on the site.
     ========================================================= */

  const audio = $("soundtrack");

  const startMusic = async () => {
    try {
      audio.volume = 0.85;
      audio.muted = false;
      await audio.play();
    } catch {
      // Browser autoplay policy blocked unmuted playback before first interaction.
      // Silent listeners below unlock playback on the first tap, scroll, or key press.
    }
  };

  // Start immediately on load, and retry as soon as media buffers / window loads / pageshow
  startMusic();
  audio.addEventListener("canplay", () => {
    if (audio.paused) startMusic();
  }, { once: true });
  window.addEventListener("load", () => {
    if (audio.paused) startMusic();
  }, { once: true });
  window.addEventListener("pageshow", () => {
    if (audio.paused) startMusic();
  });

  // First gesture fallback on mobile & desktop
  const unlockAudio = () => {
    if (audio.paused) startMusic();
  };
  ["pointerdown", "touchstart", "touchend", "click", "keydown", "scroll"].forEach((evt) => {
    window.addEventListener(evt, unlockAudio, { once: true, passive: true });
  });

  // If audio ever pauses unexpectedly while visible, keep it flowing
  audio.addEventListener("ended", () => {
    audio.currentTime = 0;
    startMusic();
  });

  /* =========================================================
     2. Direct opening_garden.html Embed (single source of truth)
     Crossfades into the main page during the final 5 seconds.
     ========================================================= */

  const introOverlay = $("intro-overlay");
  const introFrame = $("intro-frame");
  const replayIntroBtn = $("replay-intro-btn");
  const footerReplayBtn = $("footer-replay-btn");

  const INTRO_DURATION_MS = 30000;
  const CROSSFADE_START_MS = 25000; // 5s before the 30s animation finishes
  let revealTimer = null;
  let fadeRaf = null;
  let fadeStart = null;
  let finishTimer = null;

  const clearIntroTimers = () => {
    if (revealTimer !== null) {
      clearTimeout(revealTimer);
      revealTimer = null;
    }
    if (finishTimer !== null) {
      clearTimeout(finishTimer);
      finishTimer = null;
    }
    if (fadeRaf !== null) {
      cancelAnimationFrame(fadeRaf);
      fadeRaf = null;
    }
    fadeStart = null;
  };

  const closeIntro = () => {
    clearIntroTimers();
    introOverlay.style.opacity = "0";
    introOverlay.classList.add("is-hidden");
    introOverlay.classList.remove("is-crossfading");
    document.body.classList.remove("intro-active");
    introOverlay.setAttribute("aria-hidden", "true");
    window.dispatchEvent(new Event("introfinished"));
  };

  const startCrossfade = () => {
    if (fadeRaf !== null) return;
    introOverlay.classList.add("is-crossfading");
    document.body.classList.remove("intro-active");
    fadeStart = null;

    const step = (now) => {
      if (fadeStart === null) fadeStart = now;
      const p = clamp((now - fadeStart) / 5000);
      const eased = p * p * (3 - 2 * p);
      introOverlay.style.opacity = String(1 - eased);
      if (p < 1) {
        fadeRaf = requestAnimationFrame(step);
      } else {
        closeIntro();
      }
    };
    fadeRaf = requestAnimationFrame(step);
  };

  const hideFrameReplayButton = () => {
    try {
      const doc = introFrame.contentDocument;
      if (!doc) return;
      const style = doc.createElement("style");
      style.textContent = "#replay{display:none!important}";
      doc.head.appendChild(style);
      // Forward first interaction inside the iframe to unlock audio in the parent page
      ["pointerdown", "touchstart", "touchend", "click"].forEach((evt) => {
        doc.addEventListener(evt, () => {
          if (audio.paused) startMusic();
        }, { once: true, passive: true });
      });
      introFrame.contentWindow.addEventListener("introfinished", () => {
        closeIntro();
      }, { once: true });
    } catch {
      // Ignore cross-origin errors if served differently
    }
  };

  const scheduleIntroTransition = () => {
    clearIntroTimers();
    introOverlay.style.opacity = "1";
    introOverlay.classList.remove("is-hidden", "is-crossfading");
    introOverlay.removeAttribute("aria-hidden");
    document.body.classList.add("intro-active");

    revealTimer = window.setTimeout(startCrossfade, CROSSFADE_START_MS);
    finishTimer = window.setTimeout(closeIntro, INTRO_DURATION_MS + 500);
  };

  introFrame.addEventListener("load", () => {
    hideFrameReplayButton();
    scheduleIntroTransition();
  });

  const replayGarden = () => {
    window.scrollTo({ top: 0, behavior: "instant" });
    introOverlay.removeAttribute("aria-hidden");
    introOverlay.classList.remove("is-hidden", "is-crossfading");
    introOverlay.style.opacity = "1";
    document.body.classList.add("intro-active");
    introFrame.src = `opening_garden.html?r=${Date.now()}`;
    if (audio.paused) startMusic();
  };

  document.body.classList.add("intro-active");

  replayIntroBtn.addEventListener("click", replayGarden);
  footerReplayBtn.addEventListener("click", replayGarden);

  /* =========================================================
     3. Photo & Video Gallery + Fullscreen Lightbox
     ========================================================= */

  const galleryGrid = $("gallery-grid");
  const galleryCount = $("gallery-count");
  const lightbox = $("lightbox-dialog");
  const lightboxStage = $("lightbox-stage");
  const lightboxCounter = $("lightbox-counter");
  const lightboxCloseBtn = $("lightbox-close-btn");
  const lightboxPrevBtn = $("lightbox-prev-btn");
  const lightboxNextBtn = $("lightbox-next-btn");

  const items = Array.isArray(window.GALLERY) ? window.GALLERY : [];
  let activeIndex = 0;
  let lastTrigger = null;

  const photoTotal = items.filter((i) => i.type === "image").length;
  const videoTotal = items.filter((i) => i.type === "video").length;
  galleryCount.textContent = `${photoTotal} photos and ${videoTotal} videos. Tap any item to view it full screen.`;

  const showLightboxItem = (index) => {
    if (!items.length) return;
    activeIndex = (index + items.length) % items.length;
    const item = items[activeIndex];
    lightboxStage.textContent = "";
    lightboxCounter.textContent = `${activeIndex + 1} / ${items.length}`;

    if (item.type === "video") {
      const vid = document.createElement("video");
      vid.src = encodeURI(item.src);
      vid.autoplay = true;
      vid.loop = true;
      vid.muted = true;
      vid.playsInline = true;
      vid.setAttribute("aria-label", item.alt || "Gallery video");
      lightboxStage.appendChild(vid);
    } else {
      const img = document.createElement("img");
      img.src = encodeURI(item.src);
      img.alt = item.alt || "Gallery photo";
      if (item.width && item.height) {
        img.width = item.width;
        img.height = item.height;
      }
      lightboxStage.appendChild(img);
    }
  };

  const openLightbox = (index, trigger) => {
    lastTrigger = trigger;
    showLightboxItem(index);
    if (typeof lightbox.showModal === "function") {
      lightbox.showModal();
    } else {
      lightbox.setAttribute("open", "");
    }
  };

  const closeLightbox = () => {
    lightboxStage.textContent = "";
    if (typeof lightbox.close === "function") {
      lightbox.close();
    } else {
      lightbox.removeAttribute("open");
    }
    if (lastTrigger) lastTrigger.focus();
  };

  lightboxCloseBtn.addEventListener("click", closeLightbox);
  lightboxPrevBtn.addEventListener("click", () => showLightboxItem(activeIndex - 1));
  lightboxNextBtn.addEventListener("click", () => showLightboxItem(activeIndex + 1));

  lightbox.addEventListener("cancel", () => {
    lightboxStage.textContent = "";
    if (lastTrigger) requestAnimationFrame(() => lastTrigger.focus());
  });

  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox || e.target === lightboxStage) {
      closeLightbox();
    }
  });

  lightbox.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") showLightboxItem(activeIndex - 1);
    if (e.key === "ArrowRight") showLightboxItem(activeIndex + 1);
  });

  // Render all gallery items with intrinsic aspect ratios to prevent CLS
  const renderedCards = items.map((item, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "gallery-item";
    btn.setAttribute(
      "aria-label",
      `Open ${item.type === "video" ? "video" : "photo"} ${idx + 1} of ${items.length}`
    );

    if (item.type === "video") {
      const vid = document.createElement("video");
      vid.className = "gallery-media";
      vid.src = encodeURI(item.src);
      vid.autoplay = true;
      vid.loop = true;
      vid.muted = true;
      vid.playsInline = true;
      vid.preload = "metadata";
      if (item.width && item.height) {
        vid.width = item.width;
        vid.height = item.height;
        vid.style.aspectRatio = `${item.width} / ${item.height}`;
      }
      const badge = document.createElement("span");
      badge.className = "gallery-video-badge";
      badge.textContent = "Video";
      btn.append(vid, badge);
    } else {
      const img = document.createElement("img");
      img.className = "gallery-media";
      img.src = encodeURI(item.src);
      img.alt = item.alt || `Gallery photo ${idx + 1}`;
      img.loading = "lazy";
      img.decoding = "async";
      if (item.width && item.height) {
        img.width = item.width;
        img.height = item.height;
        img.style.aspectRatio = `${item.width} / ${item.height}`;
      }
      btn.appendChild(img);
    }

    btn.addEventListener("click", () => openLightbox(idx, btn));
    galleryGrid.appendChild(btn);
    return btn;
  });

  // Gentle scroll reveal while scrolling the gallery on mobile & desktop
  if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.remove("reveal-pending");
            entry.target.classList.add("reveal-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px 80px 0px", threshold: 0.05 }
    );

    renderedCards.forEach((card) => {
      card.classList.add("reveal-pending");
      observer.observe(card);
    });
  }
})();

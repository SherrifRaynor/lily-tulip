(() => {
  const $ = (id) => document.getElementById(id);
  const SVG_NS = "http://www.w3.org/2000/svg";

  const addSvg = (parent, tag, attrs) => {
    const el = document.createElementNS(SVG_NS, tag);
    for (const key in attrs) {
      el.setAttribute(key, attrs[key]);
    }
    parent.appendChild(el);
    return el;
  };

  const rnd = (a, b) => a + Math.random() * (b - a);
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

  // Start immediately on load, and retry as soon as media buffers / window loads
  startMusic();
  audio.addEventListener("canplay", () => {
    if (audio.paused) startMusic();
  }, { once: true });
  window.addEventListener("load", () => {
    if (audio.paused) startMusic();
  }, { once: true });

  // First gesture fallback
  const unlockAudio = () => {
    if (audio.paused) startMusic();
  };
  ["pointerdown", "touchstart", "keydown", "scroll"].forEach((evt) => {
    window.addEventListener(evt, unlockAudio, { once: true, passive: true });
  });

  // If audio ever pauses unexpectedly while visible, keep it flowing
  audio.addEventListener("ended", () => {
    audio.currentTime = 0;
    startMusic();
  });

  /* =========================================================
     2. Responsive Opening Garden SVG (9:16 portrait + 16:9)
     Crossfades directly into the actual page during final 5s
     ========================================================= */

  const introOverlay = $("intro-overlay");
  const introCover = $("intro-cover");
  const introCoverImg = $("intro-cover-img");
  const replayIntroBtn = $("replay-intro-btn");
  const footerReplayBtn = $("footer-replay-btn");
  const svg = $("garden-svg");

  const starsLayer = $("stars");
  const flowersLayer = $("flowers");
  const fireworksLayer = $("fireworks");
  const b1 = $("b1");
  const b2 = $("b2");
  const t1 = $("t1");
  const t2 = $("t2");
  const boy = $("boy");
  const girl = $("girl");
  const heart = $("heart");
  const titleGroup = $("intro-title");
  const titleMain = $("intro-title-main");
  const titleSub = $("intro-title-sub");
  const lampLeft = $("lamp-left");
  const lampRight = $("lamp-right");

  const DURATION = 28;
  const REVEAL_START = DURATION - 5; // 23s -> 28s crossfade into the actual page
  let isPortrait = window.innerHeight > window.innerWidth;
  let rafId = null;
  let elapsed = 0;
  let lastStamp = null;
  let revealStarted = false;

  for (let i = 0; i < 120; i += 1) {
    addSvg(starsLayer, "circle", {
      cx: rnd(-180, 1780),
      cy: rnd(-380, 320),
      r: rnd(1.2, 3.2),
      opacity: rnd(0.35, 1)
    });
  }

  const edge = [
    [-250, 535],
    [0, 525],
    [300, 510],
    [600, 505],
    [750, 470],
    [900, 385],
    [1100, 270],
    [1200, 185],
    [1280, 75],
    [1850, 75]
  ];

  const edgeY = (x) => {
    const i = edge.findIndex((p) => p[0] >= x);
    if (i <= 0) return edge[0][1];
    const [x1, y1] = edge[i - 1];
    const [x2, y2] = edge[i];
    return y1 + ((y2 - y1) * (x - x1)) / (x2 - x1);
  };

  const spots = [];
  while (spots.length < 280) {
    const x = rnd(-180, 1780);
    const y = rnd(110, 1180);
    if (y > edgeY(x) + 52) {
      spots.push([x, y]);
    }
  }

  const flowers = spots
    .sort((a, b) => a[1] - b[1])
    .map(([x, y], i) => {
      const g = addSvg(flowersLayer, "g", {});
      const s = 0.5 + y / 1150;
      addSvg(g, "path", {
        d: "M0 0V-45M0-8Q18-18 18-34",
        stroke: "#63a36b",
        "stroke-width": 5,
        fill: "none"
      });
      if (i % 2) {
        addSvg(g, "path", {
          d: "M-17-68L-8-56L0-72L8-56L17-68Q22-40 0-40T-17-68Z",
          fill: ["#ff6b7d", "#ffb347", "#c68cff"][i % 3]
        });
      } else {
        for (let a = 0; a < 360; a += 60) {
          addSvg(g, "ellipse", {
            cy: -62,
            rx: 7,
            ry: 17,
            fill: "#fff3ec",
            transform: `rotate(${a} 0 -46)`
          });
        }
        addSvg(g, "circle", { cy: -46, r: 6, fill: "#f5a623" });
      }
      g.setAttribute("transform", `translate(${x} ${y}) scale(${s})`);
      return { g, x, y, s };
    });

  const landscapeBursts = [
    [250, 170, 19.5],
    [1350, 230, 20.3],
    [800, 110, 21.2],
    [450, 90, 22.4],
    [1150, 140, 23.5],
    [650, 200, 24.6],
    [1450, 100, 25.8],
    [200, 110, 26.8]
  ];

  const portraitBursts = [
    [350, -140, 19.5],
    [840, -120, 20.3],
    [600, -210, 21.2],
    [430, -25, 22.4],
    [770, -10, 23.5],
    [600, -90, 24.6],
    [330, 20, 25.8],
    [860, -210, 26.8]
  ];

  const palette = ["#ffd166", "#ff7b9c", "#7ee8fa", "#c9a0ff"];
  const bursts = landscapeBursts.map(([, , start], i) => ({
    start,
    x: 0,
    y: 0,
    lines: Array.from({ length: 16 }, () =>
      addSvg(fireworksLayer, "line", { stroke: palette[i % 4], opacity: 0 })
    )
  }));

  const applyLayout = () => {
    isPortrait = window.innerHeight > window.innerWidth;
    if (isPortrait) {
      svg.setAttribute("viewBox", "240 -290 720 1280");
      lampLeft.setAttribute("x", "305");
      lampLeft.setAttribute("y", "395");
      lampRight.setAttribute("x", "905");
      lampRight.setAttribute("y", "275");

      b1.setAttribute("transform", "translate(85 -150) scale(0.95)");
      b2.setAttribute("transform", "translate(-105 -45) scale(0.95)");

      titleMain.setAttribute("x", "600");
      titleMain.setAttribute("y", "650");
      titleMain.setAttribute("font-size", "72");
      titleMain.setAttribute("stroke-width", "12");
      titleSub.setAttribute("x", "600");
      titleSub.setAttribute("y", "712");
      titleSub.setAttribute("font-size", "38");
      titleSub.setAttribute("stroke-width", "8");

      bursts.forEach((b, idx) => {
        b.x = portraitBursts[idx][0];
        b.y = portraitBursts[idx][1];
      });
    } else {
      svg.setAttribute("viewBox", "0 0 1600 900");
      lampLeft.setAttribute("x", "230");
      lampLeft.setAttribute("y", "390");
      lampRight.setAttribute("x", "950");
      lampRight.setAttribute("y", "270");

      b1.removeAttribute("transform");
      b2.removeAttribute("transform");

      titleMain.setAttribute("x", "800");
      titleMain.setAttribute("y", "690");
      titleMain.setAttribute("font-size", "112");
      titleMain.setAttribute("stroke-width", "14");
      titleSub.setAttribute("x", "800");
      titleSub.setAttribute("y", "765");
      titleSub.setAttribute("font-size", "48");
      titleSub.setAttribute("stroke-width", "10");

      bursts.forEach((b, idx) => {
        b.x = landscapeBursts[idx][0];
        b.y = landscapeBursts[idx][1];
      });
    }
  };

  applyLayout();
  window.addEventListener("resize", applyLayout);

  const renderFrame = (t) => {
    introCoverImg.style.opacity = String(clamp(t / 1.5));
    const coverOpacity = 1 - clamp((t - 3.0) / 1.5);
    introCover.style.opacity = String(coverOpacity);
    introCover.style.visibility = coverOpacity <= 0 ? "hidden" : "visible";

    [
      [b1, t1, 5.5, "I think I like you"],
      [b2, t2, 11.2, "I like you too"]
    ].forEach(([group, textEl, start, msg]) => {
      const opacity = clamp((t - start) * 3) * (1 - clamp(t - 18));
      group.setAttribute("opacity", opacity);
      textEl.textContent =
        t < start + 1.5
          ? ".".repeat(1 + (Math.floor(t * 3) % 3))
          : msg.slice(0, Math.floor((t - start - 1.5) * 12));
    });

    const lean = clamp((t - 18) / 2);
    boy.setAttribute("transform", `rotate(${lean * 5} 545 375)`);
    girl.setAttribute("transform", `rotate(${-lean * 5} 655 375)`);
    heart.setAttribute("opacity", lean);
    heart.setAttribute("y", 190 - lean * 32 + Math.sin(t * 3) * 6);

    flowers.forEach((f) => {
      const angle = Math.sin(t * 1.4 + f.x / 90) * 3.5;
      f.g.setAttribute("transform", `translate(${f.x} ${f.y}) rotate(${angle}) scale(${f.s})`);
    });

    bursts.forEach((b) => {
      const p = t < b.start ? 0 : ((t - b.start) % 3.5) / 1.5;
      const r = (isPortrait ? 95 : 130) * Math.sqrt(p);
      b.lines.forEach((line, i) => {
        const a = (i * Math.PI) / 8;
        const c = Math.cos(a);
        const s = Math.sin(a);
        line.setAttribute("x1", b.x + c * r * 0.65);
        line.setAttribute("y1", b.y + s * r * 0.65);
        line.setAttribute("x2", b.x + c * r);
        line.setAttribute("y2", b.y + s * r);
        line.setAttribute("opacity", p > 0 && p < 1 ? 1 - p : 0);
      });
    });

    titleGroup.setAttribute("opacity", clamp((t - 21.5) / 2));

    if (t >= REVEAL_START) {
      if (!revealStarted) {
        revealStarted = true;
        introOverlay.classList.add("is-crossfading");
        document.body.classList.remove("intro-active");
      }
      const p = clamp((t - REVEAL_START) / 5);
      const eased = p * p * (3 - 2 * p);
      introOverlay.style.opacity = String(1 - eased);
    } else {
      introOverlay.style.opacity = "1";
    }
  };

  const stopRaf = () => {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    lastStamp = null;
  };

  const closeIntro = () => {
    stopRaf();
    introOverlay.style.opacity = "0";
    introOverlay.classList.add("is-hidden");
    introOverlay.classList.remove("is-crossfading");
    document.body.classList.remove("intro-active");
    introOverlay.setAttribute("aria-hidden", "true");
    window.dispatchEvent(new Event("introfinished"));
  };

  const tick = (now) => {
    if (lastStamp === null) lastStamp = now;
    elapsed = Math.min(elapsed + (now - lastStamp) / 1000, DURATION);
    lastStamp = now;
    renderFrame(elapsed);

    if (elapsed < DURATION) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = null;
      closeIntro();
    }
  };

  const startGardenAnimation = () => {
    elapsed = 0;
    revealStarted = false;
    introOverlay.style.opacity = "1";
    introOverlay.classList.remove("is-crossfading");
    renderFrame(0);
    stopRaf();
    rafId = requestAnimationFrame(tick);
  };

  const replayGarden = () => {
    window.scrollTo({ top: 0, behavior: "instant" });
    introOverlay.removeAttribute("aria-hidden");
    introOverlay.classList.remove("is-hidden");
    document.body.classList.add("intro-active");
    startGardenAnimation();
    if (audio.paused) startMusic();
  };

  document.body.classList.add("intro-active");
  startGardenAnimation();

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

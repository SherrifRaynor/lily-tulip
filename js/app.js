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
     1. Soundtrack Audio Controller (Movie Star.mp3)
     ========================================================= */

  const audio = $("soundtrack");
  const headerMusicBtn = $("header-music-btn");
  const headerMusicLabel = $("header-music-label");
  const introAudioBtn = $("intro-audio-btn");
  const introAudioLabel = $("intro-audio-label");
  const playerToggleBtn = $("player-toggle-btn");
  const playerMuteBtn = $("player-mute-btn");
  const audioSeek = $("audio-seek");
  const audioCurrent = $("audio-current");
  const audioDuration = $("audio-duration");
  const audioStatus = $("audio-status");

  const formatTime = (sec) => {
    if (!Number.isFinite(sec) || sec < 0) return "--:--";
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${String(s).padStart(2, "0")}`;
  };

  const syncAudioUI = () => {
    const playing = !audio.paused && !audio.ended;
    const muted = audio.muted;

    headerMusicBtn.setAttribute("aria-pressed", String(playing));
    headerMusicBtn.setAttribute("aria-label", playing ? "Pause Movie Star soundtrack" : "Play Movie Star soundtrack");
    headerMusicLabel.textContent = playing ? "Pause song" : "Play song";

    introAudioBtn.setAttribute("aria-pressed", String(playing));
    introAudioBtn.setAttribute("aria-label", playing ? "Pause soundtrack" : "Play soundtrack");
    introAudioLabel.textContent = playing ? "Pause music" : "Play music";

    playerToggleBtn.setAttribute("aria-pressed", String(playing));
    playerToggleBtn.setAttribute("aria-label", playing ? "Pause Movie Star" : "Play Movie Star");
    playerToggleBtn.textContent = playing ? "Pause" : "Play";

    playerMuteBtn.setAttribute("aria-pressed", String(muted));
    playerMuteBtn.setAttribute("aria-label", muted ? "Unmute soundtrack" : "Mute soundtrack");
    playerMuteBtn.textContent = muted ? "Unmute" : "Mute";
  };

  const startMusic = async () => {
    try {
      audio.volume = 0.85;
      await audio.play();
      audioStatus.textContent = "Playing soundtrack";
    } catch {
      audioStatus.textContent = "Tap Play to start the song";
    }
    syncAudioUI();
  };

  const toggleMusic = async () => {
    if (audio.paused) {
      await startMusic();
    } else {
      audio.pause();
      audioStatus.textContent = "Paused";
      syncAudioUI();
    }
  };

  audio.addEventListener("loadedmetadata", () => {
    audioDuration.textContent = formatTime(audio.duration);
    audioSeek.disabled = false;
  });

  audio.addEventListener("timeupdate", () => {
    if (!Number.isFinite(audio.duration) || audio.duration <= 0) return;
    audioCurrent.textContent = formatTime(audio.currentTime);
    audioSeek.value = String((audio.currentTime / audio.duration) * 100);
  });

  audio.addEventListener("play", syncAudioUI);
  audio.addEventListener("pause", syncAudioUI);
  audio.addEventListener("error", () => {
    audioStatus.textContent = "Could not load Movie Star.mp3";
    playerToggleBtn.disabled = true;
    headerMusicBtn.disabled = true;
    audioSeek.disabled = true;
  });

  audioSeek.addEventListener("input", () => {
    if (!Number.isFinite(audio.duration) || audio.duration <= 0) return;
    audio.currentTime = (Number(audioSeek.value) / 100) * audio.duration;
  });

  headerMusicBtn.addEventListener("click", toggleMusic);
  introAudioBtn.addEventListener("click", toggleMusic);
  playerToggleBtn.addEventListener("click", toggleMusic);
  playerMuteBtn.addEventListener("click", () => {
    audio.muted = !audio.muted;
    syncAudioUI();
  });

  /* =========================================================
     2. Responsive Opening Garden SVG (9:16 portrait + 16:9)
     ========================================================= */

  const introOverlay = $("intro-overlay");
  const introCover = $("intro-cover");
  const introCoverImg = $("intro-cover-img");
  const introHud = $("intro-hud");
  const introPauseBtn = $("intro-pause-btn");
  const introReplayBtn = $("intro-replay-btn");
  const introProgressBar = $("intro-progress-bar");
  const skipIntroBtn = $("skip-intro-btn");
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

  const DURATION = 28; // seconds (includes opening flower dissolve just like opening_garden.html)
  let isPortrait = window.innerHeight > window.innerWidth;
  let rafId = null;
  let elapsed = 0;
  let lastStamp = null;
  let paused = false;
  let introFinished = false;

  // Populate stars across extended sky
  for (let i = 0; i < 120; i += 1) {
    addSvg(starsLayer, "circle", {
      cx: rnd(-180, 1780),
      cy: rnd(-380, 320),
      r: rnd(1.2, 3.2),
      opacity: rnd(0.35, 1)
    });
  }

  // Place tulips & lilies below the walkway, extended for portrait screens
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
    // 0-1.5s: lily & tulip opening image fades in. 3.0-4.5s: dissolves into garden scene
    introCoverImg.style.opacity = String(clamp(t / 1.5));
    const coverOpacity = 1 - clamp((t - 3.0) / 1.5);
    introCover.style.opacity = String(coverOpacity);
    introCover.style.visibility = coverOpacity <= 0 ? "hidden" : "visible";

    // 5.5s: boy speaks. 11.2s: girl replies. Both bubbles leave at 18s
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

    // 18s: couple leans closer and heart appears
    const lean = clamp((t - 18) / 2);
    boy.setAttribute("transform", `rotate(${lean * 5} 545 375)`);
    girl.setAttribute("transform", `rotate(${-lean * 5} 655 375)`);
    heart.setAttribute("opacity", lean);
    heart.setAttribute("y", 190 - lean * 32 + Math.sin(t * 3) * 6);

    // Flowers sway gently
    flowers.forEach((f) => {
      const angle = Math.sin(t * 1.4 + f.x / 90) * 3.5;
      f.g.setAttribute("transform", `translate(${f.x} ${f.y}) rotate(${angle}) scale(${f.s})`);
    });

    // Fireworks repeat every 3.5s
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

    // 21.5s: Happy New Year 2027 title fades in
    titleGroup.setAttribute("opacity", clamp((t - 21.5) / 2));
    introProgressBar.style.width = `${clamp(t / DURATION) * 100}%`;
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
    introFinished = true;
    introOverlay.classList.add("is-hidden");
    document.body.classList.remove("intro-active");
    introOverlay.setAttribute("aria-hidden", "true");
    window.dispatchEvent(new Event("introfinished"));
  };

  const tick = (now) => {
    if (paused) {
      rafId = null;
      return;
    }
    if (lastStamp === null) lastStamp = now;
    elapsed = Math.min(elapsed + (now - lastStamp) / 1000, DURATION);
    lastStamp = now;
    renderFrame(elapsed);

    if (elapsed < DURATION) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = null;
      introFinished = true;
      introPauseBtn.hidden = true;
      introReplayBtn.hidden = false;
      window.dispatchEvent(new Event("introfinished"));
    }
  };

  const startGardenAnimation = () => {
    elapsed = 0;
    paused = false;
    introFinished = false;
    introPauseBtn.hidden = false;
    introPauseBtn.setAttribute("aria-pressed", "false");
    introPauseBtn.textContent = "Pause";
    introReplayBtn.hidden = true;
    introHud.hidden = false;
    introProgressBar.style.width = "0%";
    renderFrame(0);
    stopRaf();
    rafId = requestAnimationFrame(tick);
  };

  const replayGarden = () => {
    introOverlay.removeAttribute("aria-hidden");
    introOverlay.classList.remove("is-hidden");
    document.body.classList.add("intro-active");
    startGardenAnimation();
    if (audio.paused) {
      startMusic();
    }
  };

  // Start the opening garden animation immediately on load
  document.body.classList.add("intro-active");
  startGardenAnimation();
  startMusic();

  // If browser blocked autoplay, first tap on the intro stage starts Movie Star.mp3
  introOverlay.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    if (audio.paused) startMusic();
  });

  skipIntroBtn.addEventListener("click", () => closeIntro());
  introReplayBtn.addEventListener("click", replayGarden);

  introPauseBtn.addEventListener("click", () => {
    paused = !paused;
    introPauseBtn.setAttribute("aria-pressed", String(paused));
    introPauseBtn.textContent = paused ? "Resume" : "Pause";
    if (!paused && !introFinished) {
      lastStamp = null;
      rafId = requestAnimationFrame(tick);
    }
  });

  replayIntroBtn.addEventListener("click", replayGarden);
  footerReplayBtn.addEventListener("click", replayGarden);

  /* =========================================================
     3. Relationship Snippets Shelf & Accessible Guide Dialog
     ========================================================= */

  const snippetsContainer = $("snippets-container");
  const guideDialog = $("snippet-guide-dialog");
  const guideCloseBtn = $("guide-close-btn");
  const guideDoneBtn = $("guide-done-btn");
  let lastTrigger = null;

  const openGuide = (trigger) => {
    lastTrigger = trigger;
    if (typeof guideDialog.showModal === "function") {
      guideDialog.showModal();
    } else {
      guideDialog.setAttribute("open", "");
    }
  };

  const closeGuide = () => {
    if (typeof guideDialog.close === "function") {
      guideDialog.close();
    } else {
      guideDialog.removeAttribute("open");
    }
    if (lastTrigger) lastTrigger.focus();
  };

  guideCloseBtn.addEventListener("click", closeGuide);
  guideDoneBtn.addEventListener("click", closeGuide);
  guideDialog.addEventListener("cancel", () => {
    if (lastTrigger) {
      requestAnimationFrame(() => lastTrigger.focus());
    }
  });
  guideDialog.addEventListener("click", (e) => {
    if (e.target === guideDialog) closeGuide();
  });

  const renderSnippets = () => {
    const items = Array.isArray(window.SNIPPETS) ? window.SNIPPETS : [];
    snippetsContainer.textContent = "";

    if (items.length === 0) {
      const slots = [
        {
          label: "Snippet 01",
          title: "[Add your first memory]",
          note: "Save a favorite photo, a date, and the story behind it."
        },
        {
          label: "Snippet 02",
          title: "[Add another moment]",
          note: "A quiet dinner, a trip, or a message you want to keep."
        },
        {
          label: "Snippet 03",
          title: "[Add a note for 2027]",
          note: "Something you are looking forward to sharing this year."
        }
      ];

      slots.forEach((slot) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "snippet-slot";

        const meta = document.createElement("span");
        meta.className = "snippet-slot-meta";
        meta.textContent = slot.label;

        const title = document.createElement("span");
        title.className = "snippet-slot-title";
        title.textContent = slot.title;

        const note = document.createElement("span");
        note.className = "snippet-slot-note";
        note.textContent = slot.note;

        const action = document.createElement("span");
        action.className = "snippet-slot-action";
        action.textContent = "How to fill this slot";

        btn.append(meta, title, note, action);
        btn.addEventListener("click", () => openGuide(btn));
        snippetsContainer.appendChild(btn);
      });
      return;
    }

    items.forEach((item) => {
      const article = document.createElement("article");
      article.className = "snippet-card";

      if (item.photo) {
        const media = document.createElement("div");
        media.className = "snippet-card-media";
        const img = document.createElement("img");
        img.className = "snippet-card-img";
        img.src = item.photo;
        img.alt = item.alt || item.title || "Relationship memory photo";
        img.width = 800;
        img.height = 600;
        img.loading = "lazy";
        media.appendChild(img);
        article.appendChild(media);
      }

      if (item.date) {
        const date = document.createElement("p");
        date.className = "snippet-card-date";
        date.textContent = item.date;
        article.appendChild(date);
      }

      if (item.title) {
        const title = document.createElement("h3");
        title.className = "snippet-card-title";
        title.textContent = item.title;
        article.appendChild(title);
      }

      if (item.story) {
        const story = document.createElement("p");
        story.className = "snippet-card-story";
        story.textContent = item.story;
        article.appendChild(story);
      }

      snippetsContainer.appendChild(article);
    });
  };

  renderSnippets();
  syncAudioUI();
})();

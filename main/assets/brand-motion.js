(() => {
  "use strict";

  // Пути считаются от папки assets. Заполните их после подготовки файлов.
  const mediaFiles = {
    home: {poster: "", video: "", loop: true},
    login: {poster: "", video: "", loop: false}
  };

  const scriptUrl = document.currentScript?.src;
  if (!scriptUrl) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const narrowScreen = window.matchMedia("(max-width: 760px)");
  const connection = navigator.connection;

  document.querySelectorAll("[data-brand-media]").forEach((figure) => {
    const files = mediaFiles[figure.dataset.brandMedia];
    const fallback = figure.querySelector(".brand-media-fallback");
    const visual = figure.querySelector(".brand-media-visual");
    const poster = figure.querySelector(".brand-media-poster");
    const video = figure.querySelector(".brand-media-video");
    const button = figure.querySelector(".brand-media-toggle");
    if (!files?.poster || !fallback || !visual || !poster || !video) return;

    let posterUrl;
    let videoUrl;
    try {
      posterUrl = new URL(files.poster, scriptUrl).href;
      videoUrl = files.video ? new URL(files.video, scriptUrl).href : "";
    } catch {
      return;
    }

    let posterReady = false;
    let videoFailed = false;
    let userPaused = false;
    let pendingPlay = false;
    let playRequest = 0;
    let inView = false;

    video.muted = true;
    video.defaultMuted = true;
    video.loop = files.loop;
    video.playsInline = true;
    video.preload = "none";
    if (!video.id) video.id = `brand-video-${figure.dataset.brandMedia}`;
    button?.setAttribute("aria-controls", video.id);

    function videoAllowed() {
      return posterReady && Boolean(videoUrl) && !videoFailed
        && !reducedMotion.matches && !narrowScreen.matches && !connection?.saveData;
    }

    function shouldPlay() {
      return videoAllowed() && inView && !document.hidden && !userPaused;
    }

    function updateButton(visible = true) {
      if (!button) return;
      button.hidden = !visible;
      if (!visible) return;
      let label = "Пауза";
      if (video.ended) label = "Повторить";
      else if (userPaused) label = video.currentTime > 0 ? "Продолжить" : "Воспроизвести";
      button.textContent = label;
      button.setAttribute("aria-label", `${label} видео`);
    }

    function pauseVideo() {
      playRequest += 1;
      pendingPlay = false;
      video.pause();
    }

    function releaseVideo() {
      pauseVideo();
      video.hidden = true;
      updateButton(false);
      if (video.hasAttribute("src")) {
        video.removeAttribute("src");
        video.load();
      }
    }

    function playbackRejected(request) {
      if (request !== playRequest) return;
      pendingPlay = false;
      if (!shouldPlay()) return;
      userPaused = true;
      video.hidden = true;
      updateButton();
    }

    function updatePlayback() {
      if (!posterReady) return;
      if (!videoAllowed()) {
        releaseVideo();
        return;
      }
      if (!inView || document.hidden) {
        pauseVideo();
        return;
      }
      if (!video.hasAttribute("src")) video.src = videoUrl;
      if (userPaused) {
        pauseVideo();
        updateButton();
        return;
      }
      if (pendingPlay || !video.paused) return;

      const request = ++playRequest;
      pendingPlay = true;
      try {
        Promise.resolve(video.play()).then(() => {
          if (request !== playRequest) return;
          pendingPlay = false;
          if (!shouldPlay()) video.pause();
        }, () => playbackRejected(request));
      } catch {
        playbackRejected(request);
      }
    }

    function showPoster() {
      if (posterReady || !poster.naturalWidth) return;
      posterReady = true;
      visual.hidden = false;
      fallback.hidden = true;
      figure.dispatchEvent(new CustomEvent("brandmediachange", {bubbles: true}));
      updatePlayback();
    }

    button?.addEventListener("click", () => {
      userPaused = !userPaused;
      if (video.ended && !userPaused) video.currentTime = 0;
      updateButton();
      updatePlayback();
    });

    video.addEventListener("loadeddata", () => {
      if (!videoAllowed() || !video.hasAttribute("src")) return;
      updateButton();
    });
    video.addEventListener("playing", () => {
      if (!shouldPlay()) {
        video.pause();
        return;
      }
      video.hidden = false;
      updateButton();
    });
    video.addEventListener("ended", () => {
      userPaused = true;
      updateButton();
    });
    video.addEventListener("error", () => {
      if (!video.hasAttribute("src")) return;
      videoFailed = true;
      releaseVideo();
    });

    document.addEventListener("visibilitychange", updatePlayback);
    window.addEventListener("pageshow", updatePlayback);
    reducedMotion.addEventListener("change", updatePlayback);
    narrowScreen.addEventListener("change", updatePlayback);
    connection?.addEventListener?.("change", updatePlayback);

    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        updatePlayback();
      });
      observer.observe(figure);
    } else {
      inView = true;
    }

    poster.addEventListener("load", showPoster);
    poster.src = posterUrl;
    if (poster.complete) showPoster();
  });
})();

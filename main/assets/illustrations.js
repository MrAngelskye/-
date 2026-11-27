(() => {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  document.querySelectorAll("[data-illustration]").forEach((illustration) => {
    const button = document.querySelector(`[data-motion-target="${illustration.id}"]`);
    let initialized = false;

    function initialize() {
      let svg;
      try {
        svg = illustration.localName === "svg"
          ? illustration
          : illustration.contentDocument?.documentElement;
      }
      catch { return; }
      if (!svg || svg.tagName !== "svg" || initialized) return;
      initialized = true;

      const draw = svg.dataset.scene === "coding" ? createDeskScene(svg) : null;
      const visibilityTarget = illustration.closest("figure") || illustration;
      let userPaused = false;
      let frame = 0;
      let previousTime = 0;
      let elapsed = 0;

      function tick(now) {
        elapsed += previousTime ? Math.min(now - previousTime, 64) : 0;
        previousTime = now;
        draw(elapsed);
        frame = requestAnimationFrame(tick);
      }

      function updatePlayback() {
        const bounds = visibilityTarget.getBoundingClientRect();
        const inView = bounds.bottom > 0 && bounds.top < window.innerHeight
          && bounds.right > 0 && bounds.left < window.innerWidth;
        const replaced = illustration.closest(".brand-media-fallback")?.hidden;
        const paused = replaced || userPaused || reducedMotion.matches || document.hidden || !inView;
        svg.classList.toggle("is-paused", paused);
        cancelAnimationFrame(frame);
        previousTime = 0;
        if (!paused && draw) frame = requestAnimationFrame(tick);

        if (reducedMotion.matches && draw) draw(0);
        if (button) {
          button.hidden = reducedMotion.matches;
          button.dataset.paused = String(userPaused);
          button.setAttribute("aria-label", userPaused ? "Продолжить анимацию" : "Приостановить анимацию");
          button.querySelector("span").textContent = userPaused ? "Продолжить" : "Пауза";
        }
      }

      button?.addEventListener("click", () => {
        userPaused = !userPaused;
        updatePlayback();
      });
      visibilityTarget.addEventListener("brandmediachange", updatePlayback);
      document.addEventListener("visibilitychange", updatePlayback);
      window.addEventListener("pageshow", updatePlayback);
      window.addEventListener("resize", updatePlayback);
      reducedMotion.addEventListener("change", updatePlayback);

      const observer = new IntersectionObserver(updatePlayback);
      observer.observe(visibilityTarget);
      updatePlayback();
    }

    illustration.addEventListener("load", initialize);
    // При возврате назад SVG может уже находиться в кэше браузера.
    initialize();
  });

  function createDeskScene(svg) {
    const arm = svg.querySelector("#near-arm");
    const upperArm = svg.querySelector("#near-upper-arm");
    const sleeve = svg.querySelector("#near-sleeve");
    const sleeveShade = svg.querySelector("#near-sleeve-shade");
    const farArm = svg.querySelector("#far-arm");
    const farUpperArm = svg.querySelector("#far-upper-arm");
    const farSleeve = svg.querySelector("#far-sleeve");
    const hand = svg.querySelector("#near-hand");
    const farHand = svg.querySelector("#far-hand");
    const fingers = svg.querySelector("#near-fingers");
    const farFingers = svg.querySelector("#far-fingers");
    const nearKey = svg.querySelector("#near-key");
    const farKey = svg.querySelector("#far-key");
    const cup = svg.querySelector("#tea-cup");
    const grip = svg.querySelector("#cup-grip");
    const head = svg.querySelector("#developer-head");
    const cycleLength = 18000;
    const shoulder = [228, 263];
    const farShoulder = [235, 254];
    const cupScale = .82;
    const poses = [
      {at: 0,    hand: [315, 333], cup: [373, 333], tilt: 0},
      {at: 9,    hand: [315, 333], cup: [373, 333], tilt: 0},
      {at: 10.4, hand: [351.68, 333], cup: [373, 333], tilt: 0},
      {at: 11.8, hand: [261.31, 231.16], cup: [282, 226], tilt: -14},
      {at: 13.8, hand: [261.31, 231.16], cup: [282, 226], tilt: -14},
      {at: 15.4, hand: [351.68, 333], cup: [373, 333], tilt: 0},
      {at: 16.6, hand: [315, 333], cup: [373, 333], tilt: 0},
      {at: 18,   hand: [315, 333], cup: [373, 333], tilt: 0}
    ];
    const mix = (start, end, amount) => start + (end - start) * amount;
    const clamp = (value) => Math.max(0, Math.min(1, value));
    const line = (start, end) => `M${start[0]} ${start[1]}L${end[0]} ${end[1]}`;
    const between = (start, end, amount) => [mix(start[0], end[0], amount), mix(start[1], end[1], amount)];
    function elbowPosition(start, wrist, upperLength, forearmLength) {
      const dx = wrist[0] - start[0];
      const dy = wrist[1] - start[1];
      const distance = Math.hypot(dx, dy);
      const along = (upperLength ** 2 - forearmLength ** 2 + distance ** 2) / (2 * distance);
      const bend = Math.sqrt(Math.max(0, upperLength ** 2 - along ** 2));
      return [
        start[0] + (dx * along - dy * bend) / distance,
        start[1] + (dy * along + dx * bend) / distance
      ];
    }

    return (elapsed) => {
      const time = (elapsed % cycleLength) / 1000;
      const nextIndex = poses.findIndex((pose) => pose.at > time);
      const start = poses[nextIndex - 1];
      const end = poses[nextIndex];
      const position = (time - start.at) / (end.at - start.at);
      const ease = position * position * (3 - 2 * position);
      const typing = time < 9 || time > 16.6;
      const typingWeight = time < 9 ? clamp((9 - time) / .3) : clamp((time - 16.6) / .3);
      const nearTap = Math.sin(elapsed / 95) * typingWeight;
      const farTap = Math.sin(elapsed / 95 + Math.PI) * typingWeight;
      let handX = mix(start.hand[0], end.hand[0], ease) + Math.sin(elapsed / 580) * 1.2 * typingWeight;
      let handY = mix(start.hand[1], end.hand[1], ease) + nearTap * 1.6;
      const cupX = mix(start.cup[0], end.cup[0], ease);
      const cupY = mix(start.cup[1], end.cup[1], ease);
      let tilt = mix(start.tilt, end.tilt, ease);
      if (time > 11.8 && time < 13.8) tilt -= Math.sin((time - 11.8) * Math.PI / 2) * 2;
      const holdingCup = time >= 10.4 && time <= 15.4;
      if (holdingCup) {
        const angle = tilt * Math.PI / 180;
        handX = cupX - Math.cos(angle) * 26 * cupScale;
        handY = cupY - Math.sin(angle) * 26 * cupScale;
      }
      const gripAmount = clamp((time - 10.15) / .25) * (1 - clamp((time - 15.4) / .25));
      const farX = 329 + Math.sin(elapsed / 490) * 1.2 * typingWeight;
      const farY = 322 + farTap * 1.6;
      const wrist = [handX, handY];
      const farWrist = [farX, farY];
      const elbow = elbowPosition(shoulder, wrist, 75, 72);
      const farElbow = elbowPosition(farShoulder, farWrist, 69, 66);

      upperArm.setAttribute("d", line(shoulder, elbow));
      arm.setAttribute("d", line(elbow, wrist));
      sleeve.setAttribute("d", line(shoulder, between(shoulder, elbow, .45)));
      sleeveShade.setAttribute("d", line(shoulder, between(shoulder, elbow, .43)));
      farUpperArm.setAttribute("d", line(farShoulder, farElbow));
      farArm.setAttribute("d", line(farElbow, farWrist));
      farSleeve.setAttribute("d", line(farShoulder, between(farShoulder, farElbow, .45)));
      hand.setAttribute("transform", `translate(${handX} ${handY})`);
      farHand.setAttribute("transform", `translate(${farX} ${farY})`);
      hand.style.opacity = String(1 - gripAmount);
      grip.style.opacity = String(gripAmount);
      fingers.setAttribute("d", `M1-2Q8-4 13 ${10 + nearTap * 2.5}M-2 1Q4 0 9 ${11 - nearTap * 2}`);
      farFingers.setAttribute("d", `M1-2Q8-4 13 ${8 + farTap * 2.5}M-2 1Q4 0 9 ${9 - farTap * 2}`);
      nearKey.style.opacity = String(Math.max(0, nearTap));
      farKey.style.opacity = String(Math.max(0, farTap));
      cup.setAttribute("transform", `translate(${cupX} ${cupY}) rotate(${tilt}) scale(${cupScale})`);
      head.setAttribute("transform", `translate(0 ${Math.sin(elapsed / 1100) * .45 * typingWeight})`);
      svg.dataset.phase = typing ? "typing" : "tea";
    };
  }
})();

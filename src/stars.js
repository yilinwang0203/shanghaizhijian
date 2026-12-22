/* Dense layered starfield. Cached glow sprites keep mobile rendering inexpensive. */
export function createStarfield(canvas) {
  const ctx = canvas.getContext("2d", { alpha: false }),
    motion = matchMedia("(prefers-reduced-motion: reduce)");
  const glows = [
    ["#e4f5ff", "#70baff"],
    ["#fff5d9", "#ffc888"],
    ["#ffffff", "#c1caff"],
  ].map(([core, halo]) => {
    const c = document.createElement("canvas");
    c.width = c.height = 48;
    const g = c.getContext("2d");
    const gradient = g.createRadialGradient(24, 24, 0, 24, 24, 24);
    gradient.addColorStop(0, core);
    gradient.addColorStop(0.08, core);
    gradient.addColorStop(0.2, halo + "d0");
    gradient.addColorStop(0.46, halo + "45");
    gradient.addColorStop(1, halo + "00");
    g.fillStyle = gradient;
    g.fillRect(0, 0, 48, 48);
    return c;
  });
  let stars = [],
    width = 0,
    height = 0,
    frame = 0,
    last = 0,
    elapsed = 0,
    lastTime = 0,
    background;
  function resize() {
    width = innerWidth;
    height = innerHeight;
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    background = ctx.createRadialGradient(
      width * 0.48,
      height * 0.42,
      0,
      width * 0.48,
      height * 0.42,
      Math.max(width, height) * 0.8,
    );
    background.addColorStop(0, "#122239");
    background.addColorStop(0.5, "#090f20");
    background.addColorStop(1, "#030815");
    const count = Math.min(
      width < 700 ? 900 : 2400,
      Math.max(480, Math.round((width * height) / 950)),
    );
    stars = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: i % 13 === 0 ? 1.5 + Math.random() * 1.2 : 0.4 + Math.random() * 0.95,
      bright: i % 13 === 0,
      phase: Math.random() * Math.PI * 2,
      frequency: 0.6 + Math.random() * 1.45,
      speed: 3 + Math.random() * 10,
      color: Math.floor(Math.random() * 3),
    }));
    canvas.dataset.particles = String(count);
    draw();
  }
  function draw() {
    ctx.globalAlpha = 1;
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);
    const time = elapsed / 1000;
    for (const star of stars) {
      const wave = 0.5 + 0.5 * Math.sin(time * star.frequency * 2 + star.phase);
      const x = (star.x + time * star.speed * 0.45) % width,
        y = (star.y + time * star.speed * 0.23) % height;
      ctx.globalAlpha = star.bright ? 0.48 + 0.52 * wave : 0.25 + 0.7 * wave;
      if (star.bright) {
        const size = star.r * (6 + wave * 2);
        ctx.drawImage(glows[star.color], x - size / 2, y - size / 2, size, size);
        ctx.fillStyle = "#f3f8ff";
        ctx.fillRect(x - 0.6, y - 0.6, 1.2, 1.2);
        if (wave > 0.68) {
          ctx.globalAlpha = (wave - 0.68) * 1.7;
          ctx.strokeStyle = "#d7ecff";
          ctx.lineWidth = 0.6;
          const ray = star.r * (2 + wave * 2);
          ctx.beginPath();
          ctx.moveTo(x - ray, y);
          ctx.lineTo(x + ray, y);
          ctx.moveTo(x, y - ray);
          ctx.lineTo(x, y + ray);
          ctx.stroke();
        }
      } else {
        ctx.fillStyle = star.color === 1 ? "#ffe8bc" : "#d9ebff";
        ctx.beginPath();
        ctx.arc(x, y, star.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }
  function animate(time) {
    if (document.hidden || motion.matches) {
      frame = 0;
      lastTime = 0;
      return;
    }
    if (lastTime) elapsed += Math.min(time - lastTime, 60);
    lastTime = time;
    if (time - last >= 30) {
      draw();
      last = time;
    }
    frame = requestAnimationFrame(animate);
  }
  function start() {
    if (!frame && !document.hidden && !motion.matches) frame = requestAnimationFrame(animate);
  }
  function visibility() {
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
      lastTime = 0;
    } else start();
  }
  function preference() {
    if (motion.matches) {
      cancelAnimationFrame(frame);
      frame = 0;
      lastTime = 0;
      draw();
    } else start();
  }
  window.addEventListener("resize", resize, { passive: true });
  document.addEventListener("visibilitychange", visibility);
  motion.addEventListener("change", preference);
  resize();
  start();
  return {
    dispose() {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", visibility);
      motion.removeEventListener("change", preference);
    },
  };
}

(() => {
  "use strict";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const DISCORD_INVITE = "5GCfFpexYw";
  const ROOMS_URL = "wss://bigslickgames.com/21holdemVR/rooms";

  /* ---------- mobile menu ---------- */
  const menuBtn = $(".menu-btn"), drawer = $("#drawer");
  menuBtn?.addEventListener("click", () => {
    const open = drawer.hidden;
    drawer.hidden = !open;
    menuBtn.setAttribute("aria-expanded", String(open));
  });
  drawer?.addEventListener("click", e => { if (e.target.tagName === "A") { drawer.hidden = true; menuBtn.setAttribute("aria-expanded", "false"); } });

  /* ---------- reveal on scroll ---------- */
  const io = "IntersectionObserver" in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: .12 }) : null;
  $$(".live-card,.machine,.slot,.gallery,.comm-card").forEach(el => { if (io && !reduce) { el.classList.add("reveal"); io.observe(el); } });

  /* ---------- hero parallax ---------- */
  const heroBg = $(".hero-bg");
  if (heroBg && !reduce) addEventListener("pointermove", e => {
    const x = (e.clientX / innerWidth - .5) * 18, y = (e.clientY / innerHeight - .5) * 12;
    heroBg.style.transform = `scale(1.06) translate(${-x}px,${-y}px)`;
  }, { passive: true });

  /* ---------- chip particles ---------- */
  const cv = $("#chips"), ctx = cv.getContext("2d");
  const COLORS = [["#7a3cff", "#fff"], ["#e0245e", "#fff"], ["#11a36a", "#fff"], ["#1d1d1d", "#ffb627"], ["#d48a00", "#fff"], ["#ffffff", "#1d6bd8"]];
  let chips = [], dpr = 1;
  function resize() { dpr = Math.min(2, devicePixelRatio || 1); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; }
  addEventListener("resize", resize); resize();
  function chip(x, y, burst) {
    const a = burst ? Math.random() * Math.PI * 2 : 0, sp = burst ? 4 + Math.random() * 7 : 0;
    const [c, e] = COLORS[Math.random() * COLORS.length | 0];
    return { x, y, vx: burst ? Math.cos(a) * sp : (Math.random() - .5) * .6, vy: burst ? Math.sin(a) * sp - 5 : .6 + Math.random() * .9,
      r: 10 + Math.random() * 9, rot: Math.random() * 6, vr: (Math.random() - .5) * .25, flip: Math.random() * 6, vf: .05 + Math.random() * .12,
      c, e, life: burst ? 1 : 2, burst };
  }
  function drawChip(p) {
    const s = Math.abs(Math.cos(p.flip));
    ctx.save(); ctx.translate(p.x * dpr, p.y * dpr); ctx.rotate(p.rot); ctx.scale(1, Math.max(.12, s));
    const r = p.r * dpr;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fillStyle = p.c; ctx.fill();
    ctx.lineWidth = r * .28; ctx.strokeStyle = p.e; ctx.setLineDash([r * .42, r * .42]); ctx.beginPath(); ctx.arc(0, 0, r * .84, 0, 7); ctx.stroke();
    ctx.setLineDash([]); ctx.lineWidth = r * .08; ctx.beginPath(); ctx.arc(0, 0, r * .55, 0, 7); ctx.stroke();
    ctx.restore();
  }
  let ambientTimer = 0, last = performance.now();
  function tick(now) {
    const dt = Math.min(3, (now - last) / 16.7); last = now;
    ctx.clearRect(0, 0, cv.width, cv.height);
    if (!document.hidden && scrollY < innerHeight && (ambientTimer += dt) > 38 && chips.length < 18) { ambientTimer = 0; chips.push(chip(Math.random() * innerWidth, -30, false)); }
    for (const p of chips) {
      if (p.burst) { p.vy += .32 * dt; p.vx *= .99; p.life -= .009 * dt; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; p.flip += p.vf * dt;
      if (!p.burst && p.y > innerHeight + 40) p.life = 0;
      ctx.globalAlpha = p.burst ? Math.max(0, Math.min(1, p.life * 1.6)) : .55; drawChip(p);
    }
    ctx.globalAlpha = 1;
    chips = chips.filter(p => p.life > 0 && p.y < innerHeight + 60);
    requestAnimationFrame(tick);
  }
  function burst(x, y, n = 14) { if (reduce) return; for (let i = 0; i < n; i++) chips.push(chip(x, y, true)); }
  if (!reduce) requestAnimationFrame(tick);
  $(".hero")?.addEventListener("pointerdown", e => { if (!e.target.closest("a,button")) burst(e.clientX, e.clientY, 18); });
  $$(".btn.gold").forEach(b => b.addEventListener("click", e => burst(e.clientX, e.clientY, 10)));

  /* ---------- game filters ---------- */
  $$(".chip-btn").forEach(btn => btn.addEventListener("click", e => {
    $$(".chip-btn").forEach(b => { b.classList.toggle("active", b === btn); b.setAttribute("aria-pressed", String(b === btn)); });
    const f = btn.dataset.filter;
    $$(".machine").forEach(m => m.classList.toggle("hide", f !== "all" && m.dataset.tags !== "always" && !m.dataset.tags.split(" ").includes(f)));
    const r = btn.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, 8);
  }));

  /* ---------- machine flip + tilt ---------- */
  $$(".machine").forEach(m => {
    $$(".flip", m).forEach(f => f.addEventListener("click", () => {
      m.classList.toggle("flipped");
      const face = m.classList.contains("flipped") ? $(".back", m) : $(".front", m);
      $$(".face", m).forEach(x => x.toggleAttribute("inert", x !== face));
      $(".flip", face)?.focus({ preventScroll: true });
    }));
    $(".back", m)?.setAttribute("inert", "");
    if (reduce || matchMedia("(hover: none)").matches) return;
    const inner = $(".machine-inner", m);
    m.addEventListener("pointermove", e => {
      if (m.classList.contains("flipped")) return;
      const r = m.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      inner.style.transform = `rotateY(${x * 10}deg) rotateX(${-y * 8}deg) translateZ(10px)`;
    });
    m.addEventListener("pointerleave", () => { inner.style.transform = ""; });
  });

  /* ---------- slot machine ---------- */
  const GAMES = [
    { sym: "🥽", name: "21 Hold'em VR", url: "games/21-holdem-vr.html", verb: "Get it on Meta Quest" },
    { sym: "🚀", name: "Launch 3001", url: "https://bigslickgames.com/Launch3001/download/", verb: "Download for PC" },
    { sym: "🃏", name: "21 Hold'em", url: "https://bigslickgames.com/21holdem/", verb: "Open the lobby" },
    { sym: "⚽", name: "BALL", url: "https://bigslickgames.com/BALLHD/", verb: "Play BALL" },
  ];
  const FILLER = ["🍒", "💎", "7️⃣", "🔔", "♠️", "♥️", "⭐"];
  const strips = $$(".strip"), result = $("#slot-result"), go = $("#slot-go"), lever = $(".lever"), spinBtn = $("#spin-btn");
  const cellH = () => $(".reel").getBoundingClientRect().height;
  strips.forEach(s => { s.innerHTML = `<div class="cell">${GAMES[0].sym}</div>`; });
  let spinning = false;
  function spin() {
    if (spinning) return; spinning = true;
    lever.classList.add("pulled"); setTimeout(() => lever.classList.remove("pulled"), 450);
    result.classList.remove("win"); result.textContent = "Spinning…"; go.hidden = true;
    const pick = GAMES[Math.random() * GAMES.length | 0], h = cellH();
    let done = 0;
    strips.forEach((s, i) => {
      const n = 14 + i * 6, cells = [];
      for (let k = 0; k < n; k++) cells.push(Math.random() < .45 ? GAMES[Math.random() * GAMES.length | 0].sym : FILLER[Math.random() * FILLER.length | 0]);
      cells.push(pick.sym);
      s.style.transition = "none"; s.style.transform = "translateY(0)";
      s.innerHTML = cells.map(c => `<div class="cell">${c}</div>`).join("");
      s.offsetHeight;
      const ms = reduce ? 0 : 1300 + i * 550;
      s.style.transition = `transform ${ms}ms cubic-bezier(.15,.85,.25,1.04)`;
      s.style.transform = `translateY(${-n * h}px)`;
      setTimeout(() => {
        s.style.transition = "none"; s.innerHTML = `<div class="cell">${pick.sym}</div>`; s.style.transform = "translateY(0)";
        if (++done === strips.length) {
          spinning = false;
          result.textContent = `JACKPOT! ${pick.sym} ${pick.name}`; result.classList.add("win");
          go.textContent = pick.verb; go.href = pick.url; go.hidden = false;
          const r = $(".slot").getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height * .35, 30);
        }
      }, ms + 30);
    });
  }
  spinBtn?.addEventListener("click", spin); lever?.addEventListener("click", spin);

  /* ---------- VR gallery ---------- */
  const thumbs = $$(".thumbs button"), main = $("#g-main"), cap = $("#g-cap");
  let gi = 0, gTimer;
  function show(i) {
    gi = (i + thumbs.length) % thumbs.length; const t = thumbs[gi];
    thumbs.forEach(b => b.classList.toggle("active", b === t));
    main.style.opacity = 0;
    setTimeout(() => { main.src = t.dataset.src; main.alt = t.dataset.cap; cap.textContent = t.dataset.cap; main.style.opacity = 1; }, reduce ? 0 : 200);
  }
  function auto() { clearInterval(gTimer); if (!reduce) gTimer = setInterval(() => show(gi + 1), 5000); }
  thumbs.forEach((b, i) => b.addEventListener("click", () => { show(i); auto(); }));
  $(".g-nav.prev")?.addEventListener("click", () => { show(gi - 1); auto(); });
  $(".g-nav.next")?.addEventListener("click", () => { show(gi + 1); auto(); });
  auto();

  /* ---------- count-up ---------- */
  function countTo(el, to) {
    if (!el) return; to = Number(to) || 0;
    if (reduce) { el.textContent = to.toLocaleString(); return; }
    const t0 = performance.now(), from = Number(el.dataset.v || 0); el.dataset.v = to;
    const step = now => { const k = Math.min(1, (now - t0) / 900); el.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))).toLocaleString(); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }

  /* ---------- live: Discord ---------- */
  async function discord() {
    try {
      const r = await fetch(`https://discord.com/api/v10/invites/${DISCORD_INVITE}?with_counts=true`);
      if (!r.ok) throw 0;
      const j = await r.json();
      countTo($("#dc-online"), j.approximate_presence_count);
      countTo($("#dc-members"), j.approximate_member_count);
      const b = $("#dc-online-2"); if (b && j.approximate_presence_count) b.textContent = `${j.approximate_presence_count} online`;
    } catch { $("#dc-online").textContent = "★"; $("#dc-members").textContent = "Join"; }
  }

  /* ---------- live: VR tables (public table list from the room server) ---------- */
  const STAKE_COLORS = ["#e0245e", "#11a36a", "#1d1d1d"];
  function vrTables() {
    const list = $("#vr-tables"), total = $("#vr-total");
    let ws, settled = false;
    const fail = () => { if (settled) return; settled = true; list.innerHTML = `<li class="muted">Tables open in the headset. Bot practice is always available.</li>`; total.textContent = ""; try { ws?.close(); } catch {} };
    try { ws = new WebSocket(ROOMS_URL); } catch { return fail(); }
    const t = setTimeout(fail, 8000);
    ws.onopen = () => ws.send(JSON.stringify({ type: "list" }));
    ws.onmessage = ev => {
      let m; try { m = JSON.parse(ev.data); } catch { return; }
      if (m.type !== "tables" || !Array.isArray(m.tables)) return;
      settled = true; clearTimeout(t); ws.close();
      let seated = 0;
      list.innerHTML = m.tables.map((tb, i) => {
        const n = (tb.playing | 0) + (tb.waiting | 0); seated += n;
        const [sb, bb] = tb.blinds || [0, 0];
        return `<li><span class="stakes"><span class="mini-chip" style="background:${STAKE_COLORS[i % 3]}"></span>${sb.toLocaleString()}/${bb.toLocaleString()} <span class="seats">· buy-in ${Number(tb.buy_in).toLocaleString()}</span></span><span class="seats">${n ? `<b>${n}</b> seated` : "open seats"}</span></li>`;
      }).join("") + `<li><span class="stakes"><span class="mini-chip" style="background:#7a3cff"></span>Bot practice</span><span class="seats"><b>always on</b></span></li>`;
      total.textContent = seated ? `${seated} player${seated === 1 ? "" : "s"} at online tables right now.` : "Seats are open. Be the first at the table.";
    };
    ws.onerror = fail;
  }

  /* ---------- local clock ---------- */
  function clock() { const el = $("#local-time"); if (el) el.textContent = `Your time: ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}. The hall never closes.`; }

  discord(); vrTables(); clock();
  setInterval(() => { if (!document.hidden) { discord(); vrTables(); } }, 60000);
  setInterval(clock, 30000);
})();

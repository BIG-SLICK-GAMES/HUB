(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const DISCORD_INVITE = "5GCfFpexYw";
  const ROOMS_URL = "wss://bigslickgames.com/21holdemVR/rooms";

  /* ---------- mobile sidebar ---------- */
  const side = $("#sidebar"), scrim = $("#scrim"), burger = $("#burger");
  const setSide = open => { side.classList.toggle("open", open); scrim.hidden = !open; burger.setAttribute("aria-expanded", String(open)); };
  burger.addEventListener("click", () => setSide(!side.classList.contains("open")));
  scrim.addEventListener("click", () => setSide(false));
  side.addEventListener("click", e => { if (e.target.closest("a,button")) setSide(false); });
  addEventListener("keydown", e => { if (e.key === "Escape") setSide(false); });

  /* ---------- slider ---------- */
  const slides = $$(".slide"), dots = $(".dots");
  let si = 0, timer;
  slides.forEach((_, i) => { const b = document.createElement("button"); b.setAttribute("aria-label", `Slide ${i + 1}`); b.addEventListener("click", () => { go(i); auto(); }); dots.append(b); });
  function go(i) {
    si = (i + slides.length) % slides.length;
    slides.forEach((s, k) => { s.classList.toggle("active", k === si); s.toggleAttribute("inert", k !== si); });
    $$("button", dots).forEach((b, k) => b.classList.toggle("on", k === si));
  }
  function auto() { clearInterval(timer); if (!reduce) timer = setInterval(() => go(si + 1), 6000); }
  $(".sl-nav.prev").addEventListener("click", () => { go(si - 1); auto(); });
  $(".sl-nav.next").addEventListener("click", () => { go(si + 1); auto(); });
  $("#slider").addEventListener("mouseenter", () => clearInterval(timer));
  $("#slider").addEventListener("mouseleave", auto);
  go(0); auto();

  /* ---------- categories + search ---------- */
  const tiles = $$(".tile"), search = $("#search");
  const LABELS = { all: "Top games", vr: "VR games", card: "Card games", arcade: "Arcade", pc: "PC downloads", app: "Apps" };
  let cat = "all";
  function filter() {
    const q = search.value.trim().toLowerCase();
    let shown = 0;
    tiles.forEach(t => {
      const ok = (cat === "all" || t.dataset.cat.split(" ").includes(cat)) && (!q || t.dataset.name.includes(q) || t.querySelector("h3").textContent.toLowerCase().includes(q));
      t.classList.toggle("hide", !ok); if (ok) shown++;
    });
    $("#games-label").textContent = q ? `Results for "${search.value.trim()}"` : LABELS[cat];
    $("#games-count").textContent = `${shown} ${shown === 1 ? "title" : "titles"}`;
    $("#empty").hidden = shown > 0;
  }
  function setCat(c) {
    cat = c;
    $$(".cat").forEach(b => b.classList.toggle("active", b.dataset.cat === c));
    $$(".side-nav a[data-cat]").forEach(a => a.classList.toggle("active", a.dataset.cat === c));
    filter();
  }
  $$(".cat").forEach(b => b.addEventListener("click", () => setCat(b.dataset.cat)));
  $$(".side-nav a[data-cat]").forEach(a => a.addEventListener("click", () => setCat(a.dataset.cat)));
  search.addEventListener("input", () => { if (search.value) setCat("all"); filter(); if (search.value) $("#games").scrollIntoView({ block: "start" }); });
  filter();

  /* ---------- random game ---------- */
  $("#random-game").addEventListener("click", () => {
    setCat("all"); search.value = ""; filter();
    const games = tiles.filter(t => !t.dataset.cat.includes("app"));
    const pick = games[Math.random() * games.length | 0];
    pick.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
    pick.querySelector(".thumb").animate?.([{ boxShadow: "0 0 0 0 #ff8a1f" }, { boxShadow: "0 0 0 6px #ff8a1f" }, { boxShadow: "0 0 0 0 #ff8a1f" }], { duration: 700, iterations: 3 });
    setTimeout(() => pick.querySelector(".play,.info")?.focus({ preventScroll: true }), 400);
  });

  /* ---------- lounge strip + lightbox ---------- */
  const strip = $("#strip");
  $$(".arr").forEach(b => b.addEventListener("click", () => strip.scrollBy({ left: Number(b.dataset.dir) * strip.clientWidth * .8, behavior: reduce ? "auto" : "smooth" })));
  const box = $("#lightbox");
  $$(".shot").forEach(s => s.addEventListener("click", () => {
    const img = $("img", box); img.src = s.dataset.src; img.alt = s.textContent.trim();
    box.showModal ? box.showModal() : box.setAttribute("open", "");
  }));
  $(".close", box).addEventListener("click", () => box.close());
  box.addEventListener("click", e => { if (e.target === box) box.close(); });

  /* ---------- live: Discord ---------- */
  async function discord() {
    try {
      const r = await fetch(`https://discord.com/api/v10/invites/${DISCORD_INVITE}?with_counts=true`);
      if (!r.ok) throw 0;
      const j = await r.json();
      $("#dc-online").textContent = Number(j.approximate_presence_count || 0).toLocaleString();
      $("#dc-members").textContent = Number(j.approximate_member_count || 0).toLocaleString();
      $("#side-online").textContent = j.approximate_presence_count ? `${j.approximate_presence_count} online` : "";
    } catch { $("#dc-online").textContent = "★"; $("#dc-members").textContent = "Join"; }
  }

  /* ---------- live: VR tables ---------- */
  function vrTables() {
    const list = $("#vr-tables"), mini = $("#mp-live");
    let ws, done = false;
    const fail = () => { if (done) return; done = true; list.innerHTML = `<li class="muted">Tables open in the headset. Bot practice is always available.</li>`; try { ws?.close(); } catch {} };
    try { ws = new WebSocket(ROOMS_URL); } catch { return fail(); }
    const t = setTimeout(fail, 8000);
    ws.onopen = () => ws.send(JSON.stringify({ type: "list" }));
    ws.onerror = fail;
    ws.onmessage = ev => {
      let m; try { m = JSON.parse(ev.data); } catch { return; }
      if (m.type !== "tables" || !Array.isArray(m.tables)) return;
      done = true; clearTimeout(t); ws.close();
      let seated = 0;
      list.innerHTML = m.tables.map(tb => {
        const n = (tb.playing | 0) + (tb.waiting | 0); seated += n;
        const [sb, bb] = tb.blinds || [0, 0];
        return `<li><span>${Number(sb).toLocaleString()}/${Number(bb).toLocaleString()} <span class="sub">· buy-in ${Number(tb.buy_in).toLocaleString()}</span></span><span class="${n ? "seated" : "sub"}">${n ? `${n} seated` : "open seats"}</span></li>`;
      }).join("") + `<li><span>Bot practice</span><span class="seated">always on</span></li>`;
      mini.textContent = seated ? `${seated} player${seated === 1 ? "" : "s"} seated now` : "Seats open now";
    };
  }

  discord(); vrTables();
  setInterval(() => { if (!document.hidden) { discord(); vrTables(); } }, 60000);
})();

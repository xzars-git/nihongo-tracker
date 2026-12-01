// Shadowing page (shadow.html): YouTube player + synced script, line loop, speed, blur text, recording.
// Scripts come from data/shadow/*.json, made on this PC by scripts/shadow.py (not published: gitignored).
(() => {
  const L = o => o[LANG] ?? o.id;
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  };

  const UI = {
    title: { id: "Shadowing", en: "Shadowing", ja: "シャドーイング" },
    lead: {
      id: "Dengarkan satu kalimat, lalu ucapkan bersamaan atau tepat setelahnya. Ulangi satu baris sampai lancar, lalu rekam suaramu dan bandingkan.",
      en: "Listen to one sentence, then say it along with the voice or right after it. Loop one line until it is smooth, then record yourself and compare.",
      ja: "一文を聞いて、同時かすぐ後に声に出します。一行をなめらかになるまで繰り返し、録音して聞き比べます。",
    },
    empty: {
      id: "Belum ada naskah shadowing.",
      en: "No shadowing scripts yet.",
      ja: "シャドーイングのスクリプトはまだありません。",
    },
    lock: { id: "Naskah dienkripsi (hak cipta). Masukkan kata sandi pemilik untuk membukanya.", en: "The scripts are encrypted (copyright). Enter the owner's passphrase to unlock them.", ja: "スクリプトは暗号化されています（著作権）。所有者のパスフレーズを入力してください。" },
    unlock: { id: "Buka", en: "Unlock", ja: "開く" },
    wrong: { id: "Kata sandi salah.", en: "Wrong passphrase.", ja: "パスフレーズが違います。" },
    pass: { id: "Kata sandi", en: "Passphrase", ja: "パスフレーズ" },
    autoCap: { id: "teks otomatis YouTube, mungkin ada salah", en: "YouTube auto captions, may contain mistakes", ja: "YouTube自動字幕（誤りあり）" },
    whisperCap: { id: "dibuat Whisper, mungkin ada salah", en: "made by Whisper, may contain mistakes", ja: "Whisper生成（誤りあり）" },
    loop: { id: "Ulang baris", en: "Loop line", ja: "行リピート" },
    prev: { id: "◀ Baris", en: "◀ Line", ja: "◀ 行" },
    next: { id: "Baris ▶", en: "Line ▶", ja: "行 ▶" },
    time: { id: "Waktu latihan", en: "Practice time", ja: "練習時間" },
    keys: { id: "Tombol: Spasi putar/jeda · ←/→ baris · L ulang", en: "Keys: Space play/pause · ←/→ line · L loop", ja: "キー：Space 再生/停止 · ←/→ 行 · L リピート" },
    speed: { id: "Kecepatan", en: "Speed", ja: "速度" },
    log: { id: "Salin progres untuk Nihongo Sync", en: "Copy progress for Nihongo Sync", ja: "Nihongo Sync用に進捗をコピー" },
    copied: { id: "Disalin. Di Nihongo Sync tekan Tempel shadowing.", en: "Copied. In Nihongo Sync, press Tempel shadowing.", ja: "コピーしました。Nihongo Syncで「Tempel shadowing」を押してください。" },
    meaning: { id: "Arti", en: "Meaning", ja: "意味" },
    romaji: { id: "Romaji", en: "Romaji", ja: "ローマ字" },
    romajiNote: { id: "Romaji dan arti dibuat otomatis (arti video baru dari AI lokal), bisa salah.", en: "Romaji and meanings are automatic (newer videos: meanings by a local AI) and can be wrong.", ja: "ローマ字と意味は自動生成です（新しい動画の意味はローカルAI）。誤りがあります。" },
    audio: { id: "🎧 Audio saja", en: "🎧 Audio only", ja: "🎧 音声のみ" },
    settings: { id: "⚙ Pengaturan", en: "⚙ Settings", ja: "⚙ 設定" },
    choose: { id: "Pilih video", en: "Choose a video", ja: "動画を選ぶ" },
    other: { id: "Lainnya", en: "Other", ja: "その他" },
    play: { id: "Putar / jeda", en: "Play / pause", ja: "再生 / 停止" },
    rate: { id: "Kecepatan (ketuk untuk ganti)", en: "Speed (tap to change)", ja: "速度（タップで変更）" },
    auto: { id: "Otomatis", en: "Auto", ja: "自動" },
    gap: { id: "Giliranmu", en: "Your turn", ja: "あなたの番" },
    reps: { id: "Ulangi tiap baris", en: "Repeats per line", ja: "各行の繰り返し" },
    done: { id: "Tandai selesai", en: "Mark as done", ja: "完了にする" },
    all: { id: "Semua", en: "All", ja: "すべて" },
    none: { id: "Belum ada video untuk bahasa ini.", en: "No videos for this language yet.", ja: "この言語の動画はまだありません。" },
    lines: { id: "baris", en: "lines", ja: "行" },
  };

  const phone = matchMedia("(max-width: 700px)").matches;
  const S = { key: null, idx: [], romaji: true, langF: "all", lvlF: "all", audio: phone, reps: 1, auto: false, gap: false, play: 0, wait: false, guard: 0, timer: 0, done: new Set(), vid: null, data: null, cur: 0, loop: false, meaning: true, rate: 1, secs: 0, player: null, };

  const fmt = n => `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, "0")}`;

  function shell() {
    document.title = `${L(UI.title)} · Arsenius`;
    $("#page").innerHTML = `
      <h1>${esc(L(UI.title))}</h1>
      <p class="sh-lead">${esc(L(UI.lead))}</p>
      <details class="sh-choose" id="shChoose" open><summary class="mono" id="shNow">${esc(L(UI.choose))}</summary><div id="shPick" class="sh-pick"></div></details>
      <div id="shBody" hidden>
        <div class="sh-top" id="shTop">
          <div class="sh-vid"><div id="shPlayer"></div></div>
          <details class="sh-set"><summary class="mono">${esc(L(UI.settings))}</summary><div class="sh-bar" id="shBar"></div></details>
          <div class="sh-dock" id="shDock">
            <div class="sh-prog mono"><span id="dLine"></span><input type="range" id="dSeek" min="0" value="0" aria-label="${esc(L(UI.lines))}"><span id="dTime"></span></div>
            <div><button type="button" id="dPrev" aria-label="${esc(L(UI.prev))}">◀</button><button type="button" id="dPlay" class="play" aria-label="${esc(L(UI.play))}">▶</button><button type="button" id="dLoop" aria-label="${esc(L(UI.loop))}">⟲</button><button type="button" id="dNext" aria-label="${esc(L(UI.next))}">▶|</button><button type="button" id="dRate" title="${esc(L(UI.rate))}"></button></div>
          </div>
          <p class="mono sh-meta" id="shMeta"></p>
          <button type="button" class="sh-logbtn mono" id="shLog"></button>
        </div>
        <ol class="sh-list" id="shList"></ol>
        <p class="mono sh-keys">${esc(L(UI.keys))}</p>
        <p class="mono sh-keys">${esc(L(UI.romajiNote))}</p>
      </div>`;
  }

  function bar() {
    const b = (id, label, on) => `<button type="button" id="${id}" ${on === undefined ? "" : `aria-pressed="${on}"`}>${esc(label)}</button>`;
    $("#shBody").classList.toggle("audio", S.audio);
    $("#dLoop").setAttribute("aria-pressed", S.loop); $("#dRate").textContent = S.rate + "x";
    $("#shBar").innerHTML =
      b("shAudio", L(UI.audio), S.audio) + b("shAuto", L(UI.auto), S.auto) + b("shGap", L(UI.gap), S.gap) + (S.data?.lines.some(l => l.r) ? b("shRomaji", L(UI.romaji), S.romaji) : "") + (S.data?.lines.some(l => l.tr) ? b("shMeaning", L(UI.meaning), S.meaning) : "") +
      `<span class="sh-rates" role="group" aria-label="${esc(L(UI.reps))}" title="${esc(L(UI.reps))}">${[1, 2, 3, 5].map(r => `<button type="button" data-reps="${r}" aria-pressed="${S.reps === r}">${r}×</button>`).join("")}</span>`;
    $("#shAudio").onclick = () => { S.audio = !S.audio; pref(); bar(); };
    $("#shAuto").onclick = () => { S.auto = !S.auto; S.play = 0; if (S.auto) { S.loop = false; go(S.cur, true); } else { clearTimeout(S.timer); S.wait = false; } pref(); bar(); };
    $("#shGap").onclick = () => { S.gap = !S.gap; pref(); bar(); };
    document.querySelectorAll("[data-reps]").forEach(x => x.onclick = () => { S.reps = +x.dataset.reps; S.play = 0; pref(); bar(); });
    if ($("#shMeaning")) $("#shMeaning").onclick = () => { S.meaning = !S.meaning; pref(); $("#shList").classList.toggle("meaning", S.meaning); bar(); };
    if ($("#shRomaji")) $("#shRomaji").onclick = () => { S.romaji = !S.romaji; pref(); $("#shList").classList.toggle("romaji", S.romaji); bar(); };
  }

  function list() {
    const rows = S.data.lines.map((l, i) => ({ l, i }));
    $("#shList").classList.toggle("romaji", S.romaji); $("#shList").classList.toggle("meaning", S.meaning);
    $("#shList").innerHTML = rows.map(({ l, i }) =>
      `<li data-i="${i}" class="${i === S.cur ? "on" : ""}"><button type="button" class="sh-dn" data-d="${i}" aria-pressed="${S.done.has(i)}" title="${esc(L(UI.done))}" aria-label="${esc(L(UI.done))}"></button><button type="button" class="sh-ln"><span class="mono sh-ts">${fmt(l.s)}</span><span class="sh-tx"><span class="sh-t" lang="${S.data.lang || "ja"}">${esc(l.t)}</span>${l.r ? `<span class="sh-r">${esc(l.r)}</span>` : ""}${l.tr ? `<span class="sh-m">${esc(l.tr)}</span>` : ""}</span></button></li>`).join("");
    $("#shList").querySelectorAll(".sh-ln").forEach(b => b.onclick = () => go(+b.parentNode.dataset.i, true));
    $("#shList").querySelectorAll(".sh-dn").forEach(b => b.onclick = () => { const i = +b.dataset.d; S.done.has(i) ? S.done.delete(i) : S.done.add(i); saveDone(); b.setAttribute("aria-pressed", S.done.has(i)); $("#shMeta").textContent = meta(); });
  }

  function mark() {
    logBtn();
    document.querySelectorAll("#shList li").forEach(li => li.classList.toggle("on", +li.dataset.i === S.cur));
    // keep the current line just below the pinned player + buttons
    const on = $("#shList li.on"); if (on) {
      const top = $("#shTop").getBoundingClientRect().bottom, r = on.getBoundingClientRect();
      const d = $("#shDock"), bottom = getComputedStyle(d).position === "fixed" ? d.getBoundingClientRect().top : innerHeight;  // phone: above the dock
      if (r.top < top || r.bottom > bottom) scrollBy({ top: r.top - top - 12, behavior: "smooth" });
    }
  }

  function go(i, play) {
    const n = S.data.lines.length;
    S.cur = Math.max(0, Math.min(n - 1, i)); S.play = 0; clearTimeout(S.timer); S.wait = false; S.guard = Date.now() + 500; S.endSeen = false;
    S.player?.seekTo(S.data.lines[S.cur].s, true);
    if (play) S.player?.playVideo();
    mark();
  }

  const pref = () => store.set("shadow.pref", { reps: S.reps, auto: S.auto, gap: S.gap, romaji: S.romaji, meaning: S.meaning, audio: S.audio });
  const setRate = r => { S.rate = r; store.set("shadow.rate", r); S.player?.setPlaybackRate(r); bar(); };
  const toggle = () => S.player?.getPlayerState() === 1 ? S.player.pauseVideo() : S.player?.playVideo();
  // phone dock: the same actions as the bar, big and at the bottom of the screen
  function dock() {
    $("#dPrev").onclick = () => go(S.cur - 1, true);
    $("#dNext").onclick = () => go(S.cur + 1, true);
    $("#dPlay").onclick = toggle;
    $("#dLoop").onclick = () => { S.loop = !S.loop; if (S.loop) S.auto = false; pref(); bar(); };
    $("#dRate").onclick = () => setRate({ 1: 0.75, 0.75: 0.5, 0.5: 1 }[S.rate] ?? 1);
    // dragging the bar jumps to the line at that point
    $("#dSeek").oninput = () => { const t = +$("#dSeek").value, ls = S.data.lines; let k = 0; while (k + 1 < ls.length && ls[k + 1].s <= t) k++; go(k, true); };
  }
  // ✔ marks belong to today only: they reset at midnight (local time)
  const saveDone = () => store.set("shadow.done." + S.vid, { day: today(), list: [...S.done] });
  const loadDone = id => { const d = store.get("shadow.done." + id, {}); return new Set(d.day === today() ? d.list : []); };
  const seek = t => { S.guard = Date.now() + 500; S.endSeen = false; S.player.seekTo(t, true); };

  // Auto mode: play a line `reps` times (pausing for your turn when "gap" is on), mark it done, then go to the next line.
  function endPlay() {
    const p = S.player, ls = S.data.lines, l = ls[S.cur], again = ++S.play < S.reps;
    const step = () => {
      S.wait = false;
      if (again) seek(l.s);
      else {
        S.play = 0; S.done.add(S.cur); saveDone();
        document.querySelector(`.sh-dn[data-d="${S.cur}"]`)?.setAttribute("aria-pressed", "true");
        if (S.cur + 1 >= ls.length) { p.pauseVideo(); return; }
        S.cur++; mark(); seek(ls[S.cur].s);
      }
      p.playVideo();
    };
    if (S.gap) { p.pauseVideo(); S.wait = true; S.timer = setTimeout(step, (l.e - l.s) * 1000 / S.rate + 700); } else step();
  }

  // Like Anki's answer-time cap: one line counts at most `cap` seconds until you move on or touch the page.
  // Anything above it (e.g. a loop left running) is AFK and not practice. The cap grows with long lines, repeats and slow speed.
  function add(dt) {
    const l = S.data.lines[S.cur], cap = Math.max(60, (l.e - l.s) * S.reps * (S.gap ? 2 : 1) / S.rate * 1.5);
    if (S.cur !== S.lineAt) { S.lineAt = S.cur; S.lineSecs = 0; }
    if (S.lineSecs < cap) { S.secs += dt; S.lineSecs += dt; } else S.afk += dt;
  }
  ["pointerdown", "keydown"].forEach(e => document.addEventListener(e, () => { S.lineSecs = 0; }, true));

  function tick() {
    const p = S.player; if (!p?.getCurrentTime) return;
    if (S.wait) { add(0.1); if (++S.n % 50 === 0) saveSess(); return; }  // your turn to speak counts as practice
    const t = p.getCurrentTime(), ls = S.data.lines, playing = p.getPlayerState() === 1;
    const over = playing && Date.now() > S.guard && t >= ls[S.cur].e + 0.2;
    // one play = the line was heard to its end (click again, Loop, Auto repeats all count); a line stopped halfway does not
    if (playing && !S.endSeen && Date.now() > S.guard && t >= ls[S.cur].e - 0.1 && t < ls[S.cur].e + 1.5) {
      S.endSeen = true; S.plays++; S.rates[S.rate] = (S.rates[S.rate] || 0) + 1;
      const lr = S.lr[S.rate] ||= {}; lr[S.cur] = (lr[S.cur] || 0) + 1;  // which line, at which speed, how many times
    }
    if (playing || S.wait) { if (++S.n % 50 === 0) saveSess(); }
    const icon = playing ? "❚❚" : "▶"; if ($("#dPlay").textContent !== icon) $("#dPlay").textContent = icon;
    const sk = $("#dSeek"), dur = p.getDuration?.() || ls.at(-1).e;
    if (document.activeElement !== sk) { sk.max = Math.ceil(dur); sk.value = Math.floor(t); }
    $("#dTime").textContent = `${fmt(t)} / ${fmt(dur)}`; $("#dLine").textContent = `${S.cur + 1}/${ls.length}`;
    if (playing) { add(0.1); $("#shMeta").textContent = meta(); logBtn(); }
    if (S.loop) { if (over) seek(ls[S.cur].s); }
    else if (S.auto) { if (over) endPlay(); }
    else {
      let k = S.cur; while (k + 1 < ls.length && ls[k + 1].s <= t) k++; while (k > 0 && ls[k].s > t) k--;
      if (k !== S.cur && playing) { S.cur = k; S.endSeen = false; mark(); }
    }
  }

  const logMin = () => Math.max(1, Math.round(S.secs / 60));
  // speeds used, slowest first: "0.75x18,1x40" ("-" before the first play)
  const rates = () => Object.keys(S.rates).sort((a, b) => a - b).map(r => `${r}x${S.rates[r]}`).join(",") || "-";
  // lines heard at each speed, 1-based ranges: "0.75x=1-12.18/1x=1-40" ("-" before the first play)
  const span = ns => ns.reduce((a, n) => { const r = a.at(-1); r && r[1] === n - 1 ? r[1] = n : a.push([n, n]); return a; }, []).map(([a, b]) => a === b ? a : `${a}-${b}`).join(".");
  const perLine = () => Object.keys(S.lr).sort((a, b) => a - b).map(r => `${r}x=${span(Object.keys(S.lr[r]).map(i => +i + 1).sort((a, b) => a - b))}`).join("/") || "-";
  // one line for the tray app (Nihongo Sync → "Tempel progres"): video, active minutes, line reached / total, plays, speeds, lines per speed
  const logCmd = () => `nihongo-shadow ${S.vid} ${logMin()} ${S.cur + 1}/${S.data.lines.length} ${S.plays} ${rates()} ${perLine()}`;
  // today's session per video survives a reload or closing the tab (it used to restart at 0:00)
  const today = () => new Date().toLocaleDateString("sv");
  const saveSess = () => S.vid && store.set("shadow.sess." + S.vid, { day: today(), secs: S.secs, afk: S.afk, plays: S.plays, rates: S.rates, lr: S.lr, cur: S.cur });
  addEventListener("pagehide", () => saveSess());
  document.addEventListener("visibilitychange", () => document.hidden && saveSess());
  const logBtn = () => { $("#shLog").textContent = `📋 ${L(UI.log)}: ${logMin()} min · ${S.cur + 1}/${S.data.lines.length} · ${S.plays}×`; };

  // this line's plays by speed, e.g. "line 18: 0.75x 2 · 1x 1"
  const here = () => { const r = Object.keys(S.lr).filter(k => S.lr[k][S.cur]).sort((a, b) => a - b); return r.length ? ` · L${S.cur + 1}: ${r.map(k => `${k}x ${S.lr[k][S.cur]}`).join(" · ")}` : ""; };
  const meta = () => `${S.data.title} · ${S.done.size}/${S.data.lines.length} ✔${S.data.kind === "auto" ? " · ⚠ " + L(UI.autoCap) : S.data.kind === "whisper" ? " · ⚠ " + L(UI.whisperCap) : ""} · ${L(UI.time)} ${fmt(S.secs)}${S.afk >= 1 ? ` · AFK ${fmt(S.afk)}` : ""}${S.plays ? ` · ${S.plays}× (${rates().replace(/x(\d+)/g, "x $1").replace(/,/g, " · ")})` : ""}${here()}`;

  function loadYT() {
    return new Promise(ok => {
      if (window.YT?.Player) return ok();
      window.onYouTubeIframeAPIReady = ok;
      const s = document.createElement("script"); s.src = "https://www.youtube.com/iframe_api"; document.head.append(s);
    });
  }

  // Local copy first (plain, gitignored). On the public site the scripts come encrypted from data/shadow-enc/ and are opened with the owner's passphrase.
  const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  async function deriveKey(pass, meta) {
    const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(pass), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({ name: "PBKDF2", salt: b64(meta.salt), iterations: meta.iter, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
  }
  const dec = async f => JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64(f.iv) }, S.key, b64(f.ct))));
  const getJSON = async url => (await fetch(url, { cache: "no-store" })).json();

  async function load(id) {
    if (!S.key) return getJSON(`data/shadow/${id}.json`);
    return dec(await getJSON(`data/shadow-enc/${S.idx.find(v => v.id === id).file}.json`));
  }

  async function unlock() {
    let meta;
    try { const r = await fetch("data/shadow-enc/meta.json", { cache: "no-store" }); if (!r.ok) return; meta = await r.json(); } catch { return; }
    const tryPass = async pass => {
      try { S.key = await deriveKey(pass, meta); S.idx = await dec(await getJSON("data/shadow-enc/index.json")); store.set("shadow.pass", pass); return true; }
      catch { S.key = null; S.idx = []; return false; }
    };
    const saved = store.get("shadow.pass", "");
    if (saved && await tryPass(saved)) return;
    await new Promise(done => {
      $("#shPick").innerHTML = `<form class="sh-lock"><label>${esc(L(UI.lock))}</label><div><input type="password" autocomplete="current-password" aria-label="${esc(L(UI.pass))}" placeholder="${esc(L(UI.pass))}"><button type="submit">${esc(L(UI.unlock))}</button></div><p class="sh-err" role="alert"></p></form>`;
      const f = $("#shPick form");
      f.onsubmit = async e => { e.preventDefault(); if (await tryPass(f.querySelector("input").value.trim())) done(); else f.querySelector(".sh-err").textContent = L(UI.wrong); };
    });
  }

  async function open(id) {
    saveSess();  // the video we are leaving
    S.vid = id; S.data = await load(id);
    const old = store.get("shadow.sess." + id, {}), keep = old.day === today() ? old : {};
    S.done = loadDone(id); S.cur = Math.min(keep.cur || 0, S.data.lines.length - 1); S.secs = keep.secs || 0; S.afk = keep.afk || 0;
    S.lineSecs = 0; S.lineAt = S.cur; S.play = 0; S.plays = keep.plays || 0; S.rates = keep.rates || {}; S.lr = keep.lr || {}; S.endSeen = false; S.n = 0; S.day = today();
    store.set("shadow.last", id);
    const info = S.idx.find(v => v.id === id) || S.data;
    $("#shNow").textContent = `📼 ${info.level ? info.level + " · " : ""}${S.data.title}`;
    $("#shBody").hidden = false; bar(); list(); $("#shMeta").textContent = meta(); logBtn();
    $("#shLog").onclick = () => navigator.clipboard?.writeText(logCmd()).then(() => { $("#shLog").textContent = "✔ " + L(UI.copied); setTimeout(logBtn, 2500); }, () => prompt(L(UI.log), logCmd()));
    await loadYT();
    const start = Math.floor(S.data.lines[S.cur].s);  // back where you stopped today
    if (S.player) { S.player.cueVideoById({ videoId: id, startSeconds: start }); mark(); return; }
    S.player = new YT.Player("shPlayer", { videoId: id, playerVars: { playsinline: 1, rel: 0, hl: "ja", start }, events: { onReady: () => S.player.setPlaybackRate(S.rate) } });
    mark();
  }

  document.addEventListener("keydown", e => {
    if (!S.data || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (e.key === "ArrowLeft") { e.preventDefault(); go(S.cur - 1); }
    else if (e.key === "ArrowRight") { e.preventDefault(); go(S.cur + 1); }
    else if (e.key.toLowerCase() === "l") { S.loop = !S.loop; bar(); }
    else if (e.key === " " && e.target.tagName !== "BUTTON") { e.preventDefault(); S.player?.getPlayerState() === 1 ? S.player.pauseVideo() : S.player?.playVideo(); }
  });

  // level categories: easiest first (N5 → N5-N4 → N4 → …), videos without a level last as "Other"
  const lvlKey = l => l ? -l.match(/\d/g).reduce((a, b) => a + +b, 0) / l.match(/\d/g).length : 9;
  function pick() {
    const langs = [["all", L(UI.all)], ["ja", "日本語"], ["en", "English"]];
    const byLang = S.idx.filter(v => S.langF === "all" || (v.lang || "ja") === S.langF);
    const lvls = [...new Set(byLang.map(v => v.level || ""))].sort((a, b) => lvlKey(a) - lvlKey(b));
    if (S.lvlF !== "all" && !lvls.includes(S.lvlF)) S.lvlF = "all";
    const vids = byLang.filter(v => S.lvlF === "all" || (v.level || "") === S.lvlF).sort((a, b) => lvlKey(a.level) - lvlKey(b.level));
    const chip = (attr, k, n, on) => `<button type="button" ${attr}="${esc(k)}" aria-pressed="${on}">${esc(n)}</button>`;
    $("#shPick").innerHTML =
      `<div class="sh-langs" role="group">${langs.map(([k, n]) => chip("data-pl", k, n, S.langF === k)).join("")}</div>` +
      (lvls.length > 1 ? `<div class="sh-langs" role="group">${chip("data-lv", "all", L(UI.all), S.lvlF === "all")}${lvls.map(l => chip("data-lv", l, l || L(UI.other), S.lvlF === l)).join("")}</div>` : "") +
      (vids.length ? vids.map(v => `<button type="button" data-id="${esc(v.id)}" aria-pressed="${v.id === S.vid}"><b>${v.level ? `<span class="sh-lv">${esc(v.level)}</span> ` : ""}${esc(v.title)}</b><small class="mono">${(v.lang || "ja").toUpperCase()} · ${esc(v.author)} · ${v.n} ${esc(L(UI.lines))}${v.kind !== "manual" ? " · " + v.kind : ""}</small></button>`).join("") : `<p class="sh-empty">${esc(L(UI.none))}</p>`);
    $("#shPick").querySelectorAll("[data-pl]").forEach(b => b.onclick = () => { S.langF = b.dataset.pl; store.set("shadow.lang", S.langF); pick(); });
    $("#shPick").querySelectorAll("[data-lv]").forEach(b => b.onclick = () => { S.lvlF = b.dataset.lv; store.set("shadow.lvl", S.lvlF); pick(); });
    $("#shPick").querySelectorAll("[data-id]").forEach(b => b.onclick = () => open(b.dataset.id).then(() => { $("#shChoose").open = false; pick(); scrollTo(0, 0); }));
    return vids;
  }


  (async () => {
    // saved settings (they were saved before but never read back)
    Object.assign(S, store.get("shadow.pref", {})); S.rate = store.get("shadow.rate", 1); S.langF = store.get("shadow.lang", "all"); S.lvlF = store.get("shadow.lvl", "all");
    shell(); dock();
    try { S.idx = await getJSON("data/shadow/index.json"); } catch { S.idx = []; }
    if (!Array.isArray(S.idx) || !S.idx.length) await unlock();
    if (!Array.isArray(S.idx) || !S.idx.length) { $("#shPick").innerHTML = `<p class="sh-empty">${esc(L(UI.empty))}</p>`; return; }
    const shown = pick(), last = S.idx.find(v => v.id === store.get("shadow.last", "")), first = last || shown[0];  // reopen the last video
    if (first) { await open(first.id).then(pick); if (last) $("#shChoose").open = false; }
    setInterval(tick, 100);
    // page left open past midnight: start the new day clean (✔ marks, time, plays)
    setInterval(() => {
      if (!S.data || S.day === today()) return;
      S.day = today(); S.done = new Set(); S.secs = S.afk = S.plays = 0; S.rates = {}; S.lr = {};
      saveDone(); saveSess(); list(); $("#shMeta").textContent = meta(); logBtn();
    }, 60000);
  })();
})();

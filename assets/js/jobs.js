// Applied-jobs page (jobs.html). The list is encrypted in data/jobs-enc.json (made by scripts/jobs.py) and opened with the owner's passphrase.
(() => {
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const KEY = "jobs.pass";

  async function open(box, pass) {
    const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(pass), "PBKDF2", false, ["deriveKey"]);
    const key = await crypto.subtle.deriveKey({ name: "PBKDF2", salt: b64(box.salt), iterations: box.iter, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
    return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64(box.iv) }, key, b64(box.ct))));
  }

  const COLS = [["n", "#"], ["date", "Date"], ["company", "Company / role"], ["city", "City"], ["via", "Via"], ["status", "Status"]];
  const SORT = "jobs.sort";
  let sort = { k: "n", d: -1 };
  try { sort = JSON.parse(localStorage.getItem(SORT)) || sort; } catch {}
  const link = j => /^https?:\/\//.test(j.link || "") ? ` <a class="lk" href="${esc(j.link)}" target="_blank" rel="noopener noreferrer" aria-label="Open job ad">↗</a>` : "";

  function show(jobs) {
    const n = s => jobs.filter(j => j.status === s).length;
    $("#jbSum").textContent = `${jobs.length} total · ${n("applied")} applied · ${n("interview")} interview · ${n("offer")} offer · ${n("rejected")} rejected · ${n("todo")} to finish`;
    const all = jobs.map((j, i) => ({ ...j, n: i + 1 }));
    const val = (j, k) => k === "n" ? j.n : String(j[k] ?? "").toLowerCase();
    all.sort((a, b) => { const x = val(a, sort.k), y = val(b, sort.k); return (x < y ? -1 : x > y ? 1 : a.n - b.n) * sort.d; });
    const rows = all.map(j =>
      `<tr><td>${j.n}</td><td>${esc(j.date)}</td><td><b>${esc(j.company)}</b>${link(j)}<br>${esc(j.role)}</td><td>${esc(j.city)}</td><td>${esc(j.via)}</td><td><span class="st ${esc(j.status)}">${esc(j.status)}</span>${j.note ? `<div class="note">${esc(j.note)}</div>` : ""}</td></tr>`).join("");
    const head = COLS.map(([k, t]) => `<th aria-sort="${sort.k === k ? (sort.d > 0 ? "ascending" : "descending") : "none"}"><button type="button" data-k="${k}">${t}${sort.k === k ? (sort.d > 0 ? " ▲" : " ▼") : ""}</button></th>`).join("");
    $("#jbBody").innerHTML = `<div class="jb-wrap"><table><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>`;
    $("#jbBody thead").onclick = e => {
      const k = e.target.closest("button")?.dataset.k; if (!k) return;
      sort = { k, d: sort.k === k ? -sort.d : (k === "n" || k === "date" ? -1 : 1) };
      try { localStorage.setItem(SORT, JSON.stringify(sort)); } catch {}
      show(jobs);
    };
  }

  (async () => {
    let box;
    try { box = await (await fetch("data/jobs-enc.json", { cache: "no-store" })).json(); } catch { $("#jbBody").textContent = "No job list yet."; return; }
    const tryPass = async pass => { try { show(await open(box, pass)); try { localStorage.setItem(KEY, pass); } catch {} return true; } catch { return false; } };
    let saved = ""; try { saved = localStorage.getItem(KEY) || ""; } catch {}
    if (saved && await tryPass(saved)) return;
    $("#jbBody").innerHTML = `<form class="sh-lock"><label>This list is encrypted. Enter the passphrase to open it.</label><div><input type="password" autocomplete="current-password" aria-label="Passphrase" placeholder="Passphrase"><button type="submit">Unlock</button></div><p class="sh-err" role="alert"></p></form>`;
    const f = $("#jbBody form");
    f.onsubmit = async e => { e.preventDefault(); if (!await tryPass(f.querySelector("input").value.trim())) f.querySelector(".sh-err").textContent = "Wrong passphrase."; };
  })();
})();

{
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const NEW_DAYS = 30;
  const isNew = (d) => d && (Date.now() - new Date(d + "T00:00:00")) / 864e5 < NEW_DAYS;
  const byDate = (a, b) => String((b.date || "") + (b.time || "")).localeCompare(String((a.date || "") + (a.time || ""))) || String(b.id).localeCompare(String(a.id), "ja", { numeric: true });

  // どの えほんにも「よむ」ボタン。かみの えほんを 売っている ときは、その下に 小さく 買う リンク
  const buyLink = (w) => w.buy && /^https:\/\//.test(w.buy.url || "")
    ? `<a class="buy" href="${esc(w.buy.url)}" target="_blank" rel="noopener">かみの えほんも あるよ<small>${esc(w.buy.shop || "")}</small></a>` : "";
  const bookCard = (w) => `<div class="book-item">${bookCardInner(w)}` +
    `<a class="read-btn" href="book.html?id=${encodeURIComponent(w.id)}" tabindex="-1" aria-hidden="true">よむ</a>${buyLink(w)}</div>`;
  const bookCardInner = (w) => `
    <a class="card" href="book.html?id=${encodeURIComponent(w.id)}">
      <div class="pic" style="aspect-ratio:${Number(w.ratio) || 0.707}"><img src="books/${esc(w.id)}/cover.webp" alt="" loading="lazy"></div>
      <h3>${esc(w.title)}${isNew(w.date) ? '<span class="new">NEW</span>' : ""}</h3>
      <p>${Number(w.pages) || ""}ページ${w.desc ? "・" + esc(w.desc) : ""}</p>
    </a>`;

  const gameCard = (w) => `
    <a class="card" href="${esc(w.path)}">
      <div class="pic"><img src="${esc(w.cover)}" alt="" loading="lazy"></div>
      <h3>${esc(w.title)}${isNew(w.date) ? '<span class="new">NEW</span>' : ""}</h3>
      ${w.desc ? `<p>${esc(w.desc)}</p>` : ""}
    </a>`;

  const videoCard = (w) => `
    <div class="card video${w.vertical ? " tall" : ""}">
      <button class="pic" type="button" data-yt="${esc(w.youtube)}"${w.vertical ? ' data-tall="1"' : ""} aria-label="${esc(w.title)} を さいせい">
        <img src="https://i.ytimg.com/vi/${esc(w.youtube)}/hqdefault.jpg" alt="" loading="lazy">
      </button>
      <h3>${esc(w.title)}${w._new ? '<span class="new">NEW</span>' : ""}</h3>
      ${w.desc ? `<p>${esc(w.desc)}</p>` : ""}
    </div>`;

  // ショートは さいしょに SHORTS_FIRST 本だけ見せて、のこりは「もっと みる」で ひらく
  const SHORTS_FIRST = 6;
  const shortsGrid = (list) => {
    const cards = list.map((v, i) => videoCard(v).replace('class="card video tall"', `class="card video tall${i >= SHORTS_FIRST ? " extra" : ""}"`)).join("");
    const rest = list.length - SHORTS_FIRST;
    return `<div class="grid shorts">${cards}</div>` +
      (rest > 0 ? `<button class="more-btn" type="button" aria-expanded="false">もっと みる（あと ${rest}本）</button>` : "");
  };

  // どうがの まとまり（この順に表示。ここにない group は最後）
  const VIDEO_GROUPS = ["よみきかせ", "うた", "ショート"];
  const GROUP_LABEL = { "よみきかせ": "えほんの よみきかせ", "うた": "オープニング・エンディング", "ショート": "ショートどうが" };

  function render(works) {
    const books = works.filter((w) => w.type === "book").sort(byDate);
    const games = works.filter((w) => w.type === "game").sort(byDate);
    const videos = works.filter((w) => w.type === "video").sort(byDate);
    const nav = [];

    if (books.length) {
      const latest = books[0];
      $("hero-title").textContent = latest.title;
      $("hero-sub").textContent = latest.series || "";
      $("hero-img").src = `books/${latest.id}/cover.webp`;
      $("hero-img").alt = `${latest.series || ""} ${latest.title} の ひょうし`;
      $("hero-btn").href = $("hero-book").href = `book.html?id=${encodeURIComponent(latest.id)}`;
      $("hero").hidden = false;

      // シリーズごとに、話の順番（id順）で並べる
      const groups = new Map();
      for (const b of [...books].sort((a, b) => String(a.id).localeCompare(String(b.id), "ja", { numeric: true }))) {
        const key = b.series || "";
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(b);
      }
      $("book-groups").innerHTML = [...groups].map(([s, list]) =>
        `${s ? `<p class="series">${esc(s)}</p>` : ""}<div class="grid">${list.map(bookCard).join("")}</div>`).join("");
      $("books").hidden = false;
      nav.push(["books", "えほん"]);
    }
    if (games.length) { $("game-list").innerHTML = games.map(gameCard).join(""); $("games").hidden = false; nav.push(["games", "ゲーム"]); }
    if (videos.length) {
      const groups = new Map();
      for (const v of videos) { const g = v.group || ""; if (!groups.has(g)) groups.set(g, []); groups.get(g).push(v); }
      const order = [...groups.keys()].sort((a, b) => (VIDEO_GROUPS.indexOf(a) + 1 || 99) - (VIDEO_GROUPS.indexOf(b) + 1 || 99));
      $("video-list").innerHTML = order.map((g) => {
        const list = groups.get(g);
        // order があれば その順（オープニング→エンディング など）。なければ 新しい順
        if (list.some((v) => v.order)) list.sort((a, b) => (a.order || 99) - (b.order || 99));
        else list.sort(byDate);
        // NEW は そのまとまりで いちばん新しい1本だけ
        const newest = [...list].sort(byDate)[0];
        list.forEach((v) => { v._new = v === newest && isNew(v.date); });
        const tall = list.every((v) => v.vertical);
        return `${g ? `<p class="series">${esc(GROUP_LABEL[g] || g)}</p>` : ""}` +
          (tall ? shortsGrid(list) : `<div class="grid wide">${list.map(videoCard).join("")}</div>`);
      }).join("");
      $("videos").hidden = false; nav.push(["videos", "どうが"]);
    }
    $("nav").innerHTML = nav.map(([id, label]) => `<a href="#${id}">${label}</a>`).join("");
    $("msg").remove();
  }

  // どうがは押したときだけ YouTube を読み込む（ページを軽くするため）
  // 別のどうがを押したら、まえのどうがは止めて サムネイルにもどす
  let playing = null; // { box, button }
  document.addEventListener("click", (e) => {
    const more = e.target.closest(".more-btn");
    if (more) {
      const grid = more.previousElementSibling;
      const open = grid.classList.toggle("open");
      more.setAttribute("aria-expanded", String(open));
      more.textContent = open ? "とじる" : `もっと みる（あと ${grid.querySelectorAll(".extra").length}本）`;
      if (!open) grid.scrollIntoView({ block: "nearest" });
      return;
    }
    const b = e.target.closest("button[data-yt]");
    if (!b) return;
    if (playing) { playing.box.replaceWith(playing.button); playing = null; }
    // ショート（たて長）は 画面いっぱいの プレーヤーで ひらく
    if (b.closest(".tall")) { openShort(b); return; }
    const f = document.createElement("iframe");
    f.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(b.dataset.yt)}?autoplay=1&rel=0&playsinline=1`;
    f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    f.allowFullscreen = true;
    f.title = b.getAttribute("aria-label") || "どうが";
    // ショート（たて長）は 画面いっぱいの まどで 大きく見せる
    if (b.dataset.tall) { openModal(f, b); return; }
    const box = Object.assign(document.createElement("div"), { className: "pic playing" });
    box.append(f);
    b.replaceWith(box);
    playing = { box, button: b };
  });

  function openModal(f, from) {
    const m = document.createElement("div");
    m.className = "modal";
    m.setAttribute("role", "dialog");
    m.setAttribute("aria-modal", "true");
    m.setAttribute("aria-label", f.title);
    const close = Object.assign(document.createElement("button"), { className: "modal-x", type: "button", textContent: "×" });
    close.setAttribute("aria-label", "とじる");
    const frame = Object.assign(document.createElement("div"), { className: "modal-frame" });
    frame.append(f);
    m.append(frame, close);
    const shut = () => { m.remove(); document.body.style.overflow = ""; document.removeEventListener("keydown", onKey); from.focus({ preventScroll: true }); };
    const onKey = (e) => { if (e.key === "Escape") shut(); };
    close.onclick = shut;
    m.addEventListener("click", (e) => { if (e.target === m) shut(); });
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    document.body.append(m);
    close.focus({ preventScroll: true });
  }

  // ショート用の 大きいプレーヤー
  function openShort(b) {
    const list = [...document.querySelectorAll(".tall button[data-yt]")];
    let i = list.indexOf(b);
    const dlg = document.createElement("div");
    dlg.className = "shorts-modal";
    dlg.setAttribute("role", "dialog");
    dlg.setAttribute("aria-modal", "true");
    dlg.innerHTML = `
      <button class="sm-close" type="button" aria-label="とじる">×</button>
      <button class="sm-nav sm-prev" type="button" aria-label="まえの どうが">‹</button>
      <div class="sm-frame"></div>
      <button class="sm-nav sm-next" type="button" aria-label="つぎの どうが">›</button>
      <p class="sm-title"></p>`;
    const frame = dlg.querySelector(".sm-frame");
    const show = () => {
      const cur = list[i];
      frame.innerHTML = "";
      const f = document.createElement("iframe");
      f.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(cur.dataset.yt)}?autoplay=1&rel=0&playsinline=1`;
      f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      f.allowFullscreen = true;
      f.title = cur.getAttribute("aria-label") || "どうが";
      frame.append(f);
      dlg.querySelector(".sm-title").textContent = cur.closest(".card").querySelector("h3").firstChild.textContent;
      dlg.querySelector(".sm-prev").disabled = i === 0;
      dlg.querySelector(".sm-next").disabled = i === list.length - 1;
    };
    const close = () => { dlg.remove(); document.body.style.overflow = ""; document.removeEventListener("keydown", onKey); b.focus({ preventScroll: true }); };
    const onKey = (e) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight" && i < list.length - 1) { i++; show(); }
      if (e.key === "ArrowLeft" && i > 0) { i--; show(); }
    };
    dlg.addEventListener("click", (e) => {
      if (e.target === dlg || e.target.closest(".sm-close")) close();
      else if (e.target.closest(".sm-prev") && i > 0) { i--; show(); }
      else if (e.target.closest(".sm-next") && i < list.length - 1) { i++; show(); }
    });
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    document.body.append(dlg);
    show();
    dlg.querySelector(".sm-close").focus({ preventScroll: true });
  }

  fetch("works.json", { cache: "no-cache" })
    .then((r) => r.json())
    .then(render)
    .catch(() => { $("msg").textContent = "さくひんを よみこめませんでした。ページを よみこみなおしてね。"; });
}

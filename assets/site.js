{
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const NEW_DAYS = 30;
  const isNew = (d) => d && (Date.now() - new Date(d + "T00:00:00")) / 864e5 < NEW_DAYS;
  const byDate = (a, b) => String(b.date || "").localeCompare(String(a.date || "")) || String(b.id).localeCompare(String(a.id), "ja", { numeric: true });

  const bookCard = (w) => `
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
    <div class="card video">
      <button class="pic" type="button" data-yt="${esc(w.youtube)}" aria-label="${esc(w.title)} を さいせい">
        <img src="https://i.ytimg.com/vi/${esc(w.youtube)}/hqdefault.jpg" alt="" loading="lazy">
      </button>
      <h3>${esc(w.title)}${isNew(w.date) ? '<span class="new">NEW</span>' : ""}</h3>
      ${w.desc ? `<p>${esc(w.desc)}</p>` : ""}
    </div>`;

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
    if (videos.length) { $("video-list").innerHTML = videos.map(videoCard).join(""); $("videos").hidden = false; nav.push(["videos", "どうが"]); }
    $("nav").innerHTML = nav.map(([id, label]) => `<a href="#${id}">${label}</a>`).join("");
    $("msg").remove();
  }

  // どうがは押したときだけ YouTube を読み込む（ページを軽くするため）
  document.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-yt]");
    if (!b) return;
    const f = document.createElement("iframe");
    f.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(b.dataset.yt)}?autoplay=1&rel=0`;
    f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    f.allowFullscreen = true;
    f.title = b.getAttribute("aria-label") || "どうが";
    const box = Object.assign(document.createElement("div"), { className: "pic" });
    box.append(f);
    b.replaceWith(box);
  });

  fetch("works.json", { cache: "no-cache" })
    .then((r) => r.json())
    .then(render)
    .catch(() => { $("msg").textContent = "さくひんを よみこめませんでした。ページを よみこみなおしてね。"; });
}

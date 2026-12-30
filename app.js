(() => {
  "use strict";

  const BLOG = "https://www.lesvospost.com";
  const FEED_URL = BLOG + "/feeds/posts/default";
  const PAGE_SIZE = 30;
  const EDITORIAL_PAGE_SIZE = 100;
  const EDITORIAL_MAX_PAGES = 30;
  const EDITORIAL_CACHE_KEY = "lp_editorial_archive_v26";
  const POSTS_CACHE_KEY = "lp_posts_cache_v23";
  const VIDEOS_CACHE_KEY = "lp_youtube_videos_v1";
  const YOUTUBE_CHANNEL_ID = "UCamM7x0jajjiq5bOnGOmpGQ";
  const YOUTUBE_CHANNEL_URL = "https://www.youtube.com/@LesvosPostcomWEBTV/videos";
  let videosLoading = false;
  let videosLoaded = false;
  let loadSequence = 0;
  let loading = false;

  let posts = [];
  let editorialArchivePosts = [];
  let editorialArchiveLoading = false;
  let editorialArchiveLoaded = false;
  let offset = 0;
  let totalResults = Infinity;
  let hasMore = false;
  let selectedCategory = "all";
  let currentView = "home";
  let selectedEditorialColumn = null;
  let query = "";

  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  }[c]));

  // Greek-safe normalization: ignores accents, case, punctuation and extra spaces.
  const adConfig = Array.isArray(window.LP_ADS) ? window.LP_ADS : [];
  const adSeen = new Set();
  function activeAd(slot) { const n=new Date(); return adConfig.find(a=>a&&a.enabled!==false&&a.slot===slot&&a.image&&a.link&&(!a.start||new Date(a.start+"T00:00:00")<=n)&&(!a.end||new Date(a.end+"T23:59:59")>=n)); }
  function adMarkup(slot, cls="") { const a=activeAd(slot); if(!a)return ""; const id=String(a.id||a.title||slot); if(!adSeen.has(slot+id)){adSeen.add(slot+id);try{const k="lp_ad_stats_v1",v=JSON.parse(localStorage.getItem(k)||"{}");v[id]=v[id]||{impressions:0,clicks:0};v[id].impressions++;localStorage.setItem(k,JSON.stringify(v));}catch(e){}} return `<div class="${cls}"><div class="ad-label">ΔΙΑΦΗΜΙΣΗ</div><a class="ad-card" href="${esc(a.link)}" target="_blank" rel="noopener sponsored" data-ad-id="${esc(id)}"><img src="${esc(a.image)}" alt="${esc(a.title||"Χορηγός LesvosPost")}" loading="lazy"><div class="ad-copy"><b>${esc(a.title||"Χορηγός LesvosPost")}</b>${a.subtitle?`<span>${esc(a.subtitle)}</span>`:""}</div></a><div class="ad-disclosure">Χορηγούμενη καταχώριση</div></div>`; }
  function bindAdClicks(root=document) { root.querySelectorAll("[data-ad-id]:not([data-ad-bound])").forEach(a=>{a.dataset.adBound="1";a.addEventListener("click",()=>{try{const k="lp_ad_stats_v1",v=JSON.parse(localStorage.getItem(k)||"{}"),id=a.dataset.adId;v[id]=v[id]||{impressions:0,clicks:0};v[id].clicks++;localStorage.setItem(k,JSON.stringify(v));}catch(e){}});}); }
  function refreshAdSlots(isHome) { const e=$("homeTopAd");if(e){e.innerHTML=isHome?adMarkup("home_top"):"";e.classList.toggle("is-visible",!!e.innerHTML);bindAdClicks(e);} }

  const norm = value => String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("el-GR")
    .replace(/[’'"]/g, "")
    .replace(/[^a-z0-9α-ως]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");

  const CATEGORY_ALIASES = {
    "Λέσβος": ["Λέσβος", "Lesvos", "Τοπικά", "Τοπική Επικαιρότητα", "Νέα Λέσβου"],
    "Μυτιλήνη": ["Μυτιλήνη", "Mytilene", "Μυτιληνη"],
    "Δυτική Λέσβος": ["Δυτική Λέσβος", "Δήμος Δυτικής Λέσβου", "Δυτικός Δήμος", "Δυτική πλευρά", "Δυτική Λέσβο"],
    "Πολιτική": ["Πολιτική", "Πολιτικό Σαλόνι", "Αυτοδιοίκηση", "Δημοτικό Συμβούλιο", "Περιφέρεια"],
    "Ελλάδα": ["Ελλάδα", "Εθνικά", "Πανελλαδικά"],
    "Κόσμος": ["Κόσμος", "Διεθνή", "Διεθνείς Ειδήσεις"],
    "Κοινωνία": ["Κοινωνία", "Κοινωνικά", "Ανθρωπιά"],
    "Life Style": ["Life Style", "Lifestyle", "LifeStyle", "LIFE STYLE"],
    "Οικονομία": ["Οικονομία", "Οικονομικά", "Αγορά"],
    "Επιχειρείν": ["Επιχειρείν", "Επιχειρείν στη Λέσβο", "Business Hub", "Επιχειρήσεις"],
    "Αθλητισμός": ["Αθλητισμός", "Αθλητικα", "Αθλητικά", "Σπορ"],
    "Πολιτισμός": ["Πολιτισμός", "Αφιερώματα", "Παράδοση", "Ιστορία"],
    "Εκδηλώσεις": ["Εκδηλώσεις", "Events", "Πολιτιστικές Εκδηλώσεις"],
    "Ανακοινώσεις": ["Ανακοινώσεις", "Δελτία Τύπου"],
    "Ρεπορτάζ": ["LesvosPost Ρεπορτάζ", "Ρεπορτάζ", "ΘΕΜΑ LESVOSPOST", "Έρευνα", "Αποκλειστικό"]
  };

  const EDITORIAL_COLUMNS = [
    { name: "Πολιτικό Σαλόνι", aliases: ["Πολιτικό Σαλόνι"], kicker: "ΠΟΛΙΤΙΚΗ ΑΝΑΛΥΣΗ" },
    { name: "Η Εβδομάδα Αλλιώς", aliases: ["Η Εβδομάδα Αλλιώς"], kicker: "ΑΠΟΨΗ" },
    { name: "ΣΑΝ ΣΗΜΕΡΑ", aliases: ["ΣΑΝ ΣΗΜΕΡΑ"], kicker: "ΑΠΟ ΤΟ ΑΡΧΕΙΟ" },
    { name: "Business Hub", aliases: ["Business Hub", "Επιχειρείν στη Λέσβο"], kicker: "ΕΠΙΧΕΙΡΕΙΝ" },
    { name: "Βασιλιάς Λεμούριος", aliases: ["Βασιλιάς Λεμούριος", "Βασιλιά Λεμούριου"], kicker: "ΣΤΗΛΗ" }
  ];

  function belongsToColumn(post, column) {
    const labels = (post.labels || []).map(norm);
    return column.aliases.some(alias => {
      const target = norm(alias);
      return labels.some(label => label === target || label.includes(target) || target.includes(label));
    });
  }

  function mergeEditorialPosts() {
    const byId = new Map();
    [...posts, ...editorialArchivePosts].forEach(post => byId.set(post.id, post));
    return [...byId.values()];
  }
  function findAnyPost(id) {
    return mergeEditorialPosts().find(post => post.id === id);
  }

  // Fetch older Blogger pages in the background so every editorial column can
  // surface archive pieces that are no longer in the newest 30-item feed.
  async function loadEditorialArchive() {
    if (editorialArchiveLoading || editorialArchiveLoaded) return;
    editorialArchiveLoading = true;
    try {
      try {
        const cached = JSON.parse(localStorage.getItem(EDITORIAL_CACHE_KEY) || "[]");
        if (Array.isArray(cached)) editorialArchivePosts = cached;
      } catch {}
      if (currentView === "home") render();

      const counts = () => EDITORIAL_COLUMNS.map(column =>
        mergeEditorialPosts().filter(post => belongsToColumn(post, column)).length
      );
      let start = 1;
      let foundPages = 0;
      let exhausted = false;
      while (foundPages < EDITORIAL_MAX_PAGES && !exhausted) {
        const currentCounts = counts();
        if (currentCounts.every(count => count >= 5)) break;
        const data = await jsonp(FEED_URL + "?max-results=" + EDITORIAL_PAGE_SIZE + "&start-index=" + start + "&_=" + Date.now());
        const batch = parse(data);
        if (!batch.length) { exhausted = true; break; }
        const known = new Set(mergeEditorialPosts().map(post => post.id));
        const matches = batch.filter(post => EDITORIAL_COLUMNS.some(column => belongsToColumn(post, column)) && !known.has(post.id));
        if (matches.length) editorialArchivePosts = editorialArchivePosts.concat(matches);
        try { localStorage.setItem(EDITORIAL_CACHE_KEY, JSON.stringify(editorialArchivePosts.slice(-500))); } catch {}
        start += batch.length;
        foundPages++;
        if (currentView === "home") render();
        if (batch.length < EDITORIAL_PAGE_SIZE) exhausted = true;
      }
      editorialArchiveLoaded = true;
      if (currentView === "home") render();
    } catch (error) {
      // A failed archive lookup must never interfere with the main news feed.
      editorialArchiveLoaded = false;
    } finally {
      editorialArchiveLoading = false;
    }
  }

  function renderEditorialColumns(isHome) {
    const wrap = $("columnsWrap");
    if (!wrap) return;
    if (!isHome) { wrap.hidden = true; return; }
    const editorialPosts = mergeEditorialPosts();
    const sections = EDITORIAL_COLUMNS.map(column => ({
      column,
      post: editorialPosts.filter(post => belongsToColumn(post, column)).sort((a,b) => new Date(b.date)-new Date(a.date))[0]
    })).filter(item => item.post);
    wrap.hidden = sections.length === 0;
    if (!sections.length) return;
    $("columnsGrid").innerHTML = sections.map(({column,post}) => `
      <button class="column-card ${post.image ? "" : "no-image"}" type="button" data-column-post="${esc(post.id)}">
        ${post.image ? `<img src="${esc(post.image)}" alt="" loading="lazy" onerror="this.style.display='none'">` : ""}
        <span class="column-copy"><span class="column-kicker">${esc(column.kicker)}</span><b>${esc(post.title)}</b><small>${esc(column.name)} · ${esc(dateLabel(post.date))}</small></span>
      </button>`).join("");
    $("columnsGrid").querySelectorAll("[data-column-post]").forEach(button => button.addEventListener("click", () => {
      const post = findAnyPost(button.dataset.columnPost);
      if (post) openArticle(post);
    }));
    $("columnsAll").innerHTML = sections.map(({column}) => `<button class="column-chip" type="button" data-column-filter="${esc(column.name)}">${esc(column.name)} →</button>`).join("");
    $("columnsAll").querySelectorAll("[data-column-filter]").forEach(button => button.addEventListener("click", () => {
      const column = EDITORIAL_COLUMNS.find(item => item.name === button.dataset.columnFilter);
      if (!column) return;
      selectedCategory = "all";
      selectedEditorialColumn = column;
      currentView = "column";
      render();
      window.scrollTo({top:0,behavior:"smooth"});
    }));
  }


  const saved = () => {
    try { return JSON.parse(localStorage.getItem("lp_saved") || "[]"); }
    catch { return []; }
  };
  const setSaved = arr => localStorage.setItem("lp_saved", JSON.stringify(arr));

  const plain = html => {
    const d = document.createElement("div");
    d.innerHTML = html || "";
    return (d.textContent || "").replace(/\s+/g, " ").trim();
  };

  const getLink = entry =>
    (entry.link || []).find(x => x.rel === "alternate")?.href || BLOG;

  // Prefer Blogger's original image URL. Do not rewrite thumbnail sizes blindly:
  // some Blogger/CDN variants do not support the substituted size and can return
  // stretched, blurred or broken images.
  const getImage = entry => {
    const original = entry.media$content?.[0]?.url;
    if (original) return original;
    const html = entry.content?.$t || entry.summary?.$t || "";
    const m = html.match(/<img[^>]+(?:src|data-src)=["']([^"']+)/i);
    if (m) return m[1];
    return entry.media$thumbnail?.url || "";
  };

  const getLabels = entry =>
    (entry.category || []).map(x => String(x.term || "").trim()).filter(Boolean);

  function jsonp(url) {
    return new Promise((resolve, reject) => {
      const cb = "lpJsonp" + Date.now() + Math.floor(Math.random() * 1000);
      const script = document.createElement("script");
      const timer = setTimeout(() => done(new Error("Blogger feed timeout")), 10000);

      function done(err, data) {
        clearTimeout(timer);
        delete window[cb];
        script.remove();
        err ? reject(err) : resolve(data);
      }

      window[cb] = data => done(null, data);
      script.onerror = () => done(new Error("Δεν ήταν δυνατή η σύνδεση με το Blogger."));
      script.src = url + (url.includes("?") ? "&" : "?") +
        "alt=json-in-script&callback=" + cb;
      document.head.appendChild(script);
    });
  }

  function parse(data) {
    return (data.feed?.entry || []).map(e => ({
      id: e.id?.$t || getLink(e),
      title: plain(e.title?.$t || "Χωρίς τίτλο"),
      url: getLink(e),
      image: getImage(e),
      labels: getLabels(e),
      date: e.published?.$t || "",
      summary: plain(e.summary?.$t || e.content?.$t || "").slice(0, 520),
      content: e.content?.$t || e.summary?.$t || "",
      fullText: plain(e.content?.$t || e.summary?.$t || "")
    }));
  }

  function dateLabel(s) {
    if (!s) return "";
    const d = new Date(s);
    return isNaN(d) ? "" : d.toLocaleDateString("el-GR", {
      day: "2-digit", month: "short", year: "numeric"
    });
  }

  function matchesCategory(post, category) {
    if (category === "all") return true;
    const aliases = CATEGORY_ALIASES[category] || [category];
    const actualLabels = (post.labels || []).map(norm).filter(Boolean);
    const wanted = aliases.map(norm).filter(Boolean);
    if (actualLabels.some(label => wanted.some(alias =>
      label === alias || label.includes(alias) || alias.includes(label)
    ))) return true;

    // Fallback for local stories tagged only with a broad Blogger label.
    const localText = norm([post.title, post.summary, post.fullText].join(" "));
    const locationTerms = {
      "Λέσβος": ["λεσβο", "λεσβου", "λεσβος", "lesvos", "τοπικα"],
      "Μυτιλήνη": ["μυτιλην", "mytilene", "mytilini"],
      "Δυτική Λέσβος": ["δυτικη λεσβ", "δυτικος δημος", "καλλονη", "ερεσος", "σιγρι", "αντισσα", "πετρα λεσβου", "μολυβος"]
    };
    const terms = locationTerms[category];
    return !!terms && terms.some(term => localText.includes(norm(term)));
  }

  function render() {
    const sourcePosts = currentView === "column" ? mergeEditorialPosts() : posts;
    const list = sourcePosts.filter(p => {
      const catOk = matchesCategory(p, selectedCategory);
      const q = norm(query);
      const searchable = norm([p.title, p.summary, ...p.labels].join(" "));
      const queryOk = !q || searchable.includes(q);
      const savedOk = currentView !== "saved" || saved().includes(p.id);
      const columnOk = currentView !== "column" || (selectedEditorialColumn && belongsToColumn(p, selectedEditorialColumn));
      const haystack = [p.title, p.summary, p.fullText, ...p.labels].join(" ");
      const videoOk = currentView !== "videos";
      const videoText = norm(haystack);
      const breakingOk = currentView !== "breaking" || ["εκτακτο", "εκτακτη", "επείγον", "breaking"].some(x => videoText.includes(norm(x)));
      return catOk && queryOk && savedOk && columnOk && videoOk && breakingOk;
    });

    const isHome = currentView === "home" && selectedCategory === "all" && !query;
    const heroPost = isHome ? list[0] : null;
    $("hero").hidden = !heroPost;
    $("hero").innerHTML = heroPost ? `
      ${heroPost.image ? `<img src="${esc(heroPost.image)}" alt="" loading="eager" onerror="this.style.display='none'">` : ""}
      <div class="hero-copy"><div class="hero-label">Πρώτο θέμα · ${esc(heroPost.labels[0] || "Ειδήσεις")}</div><h2>${esc(heroPost.title)}</h2><div class="hero-meta">${esc(dateLabel(heroPost.date))} · Διαβάστε το ρεπορτάζ</div></div>` : "";
    if (heroPost) $("hero").onclick = () => openArticle(heroPost);

    const missed = isHome ? list.slice(1, 5) : [];
    $("missedWrap").hidden = !missed.length;
    $("missedStrip").innerHTML = missed.map(p => `
      <button class="missed-card" type="button" data-missed-id="${esc(p.id)}">
        ${p.image ? `<img src="${esc(p.image)}" alt="" loading="lazy" onerror="this.style.display='none'">` : `<div class="missed-noimg"></div>`}
        <b>${esc(p.title)}</b>
      </button>`).join("");
    $("missedStrip").querySelectorAll("[data-missed-id]").forEach(card => {
      card.addEventListener("click", () => openArticle(findAnyPost(card.dataset.missedId)));
    });

    renderEditorialColumns(isHome);
    refreshAdSlots(isHome);

    $("heading").textContent =
      currentView === "saved" ? "Αγαπημένα άρθρα" :
      currentView === "videos" ? "Vidcasts και βίντεο" :
      currentView === "breaking" ? "Έκτακτες ειδήσεις" :
      currentView === "latest" ? "Ροή ειδήσεων" :
      currentView === "column" ? (selectedEditorialColumn?.name || "Γνώμη – Στήλες") :
      selectedCategory === "all" ? "Τελευταία νέα" : selectedCategory;
    $("count").textContent = currentView === "videos" ? "LesvosPost Web TV" : list.length + " άρθρα";
    $("videoPanel").hidden = currentView !== "videos";
    if (currentView === "videos") {
      $("hero").hidden = true;
      if ($("columnsWrap")) $("columnsWrap").hidden = true;
      $("feed").style.display = "none";
      $("loadmore").hidden = true;
      loadYouTubeVideos();
      return;
    }
    $("feed").style.display = currentView === "more" ? "none" : "grid";

    const visibleList = heroPost ? list.slice(1) : list;
    $("feed").innerHTML = visibleList.length ? visibleList.map((p,i) => `
      <article class="card" data-id="${esc(p.id)}" tabindex="0" role="button" aria-label="${esc(p.title)}">
        ${p.image
          ? `<img class="thumb" src="${esc(p.image)}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">`
          : `<div class="thumb"></div>`}
        <div class="cardbody">
          <div class="label">${esc(p.labels[0] || "Ειδήσεις")}</div>
          <h3>${esc(p.title)}</h3>
          <div class="meta">${esc(dateLabel(p.date))}</div>
        </div>
      </article>${currentView === "latest" && (i+1)%5===0 ? adMarkup("feed_inline","ad-inline") : ""}`).join("") :
      `<div class="empty">${currentView === "saved"
        ? "Δεν έχεις αποθηκεύσει ακόμη άρθρα."
        : currentView === "videos" ? "Δεν εντοπίστηκαν δημοσιεύσεις με αναφορά σε βίντεο στα φορτωμένα άρθρα."
        : currentView === "breaking" ? "Δεν υπάρχουν αυτή τη στιγμή δημοσιεύσεις με ένδειξη έκτακτης είδησης στα φορτωμένα άρθρα."
        : "Δεν βρέθηκαν άρθρα σε αυτή την κατηγορία στα φορτωμένα αποτελέσματα."}</div>`;

    bindAdClicks($("feed"));
    $("loadmore").hidden = !hasMore || currentView === "saved";
    $("morepanel").classList.toggle("open", currentView === "more");
    $("feed").style.display = currentView === "more" ? "none" : "grid";
    $("hero").hidden = !heroPost;
    $("feed").querySelectorAll(".card").forEach(card => {
      const open = () => openArticle(posts.find(p => p.id === card.dataset.id));
      card.addEventListener("click", open);
      card.addEventListener("keydown", e => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); }
      });
    });
  }

  function safeArticleHtml(raw, omitImage = "") {
    const allowed = new Set([
      "P", "BR", "DIV", "SPAN", "STRONG", "B", "EM", "I", "U",
      "H2", "H3", "H4", "BLOCKQUOTE", "UL", "OL", "LI",
      "FIGURE", "FIGCAPTION", "A", "IMG", "HR", "TABLE",
      "THEAD", "TBODY", "TR", "TH", "TD"
    ]);
    const parser = new DOMParser();
    const doc = parser.parseFromString(String(raw || ""), "text/html");

    function clean(node) {
      let out = "";
      node.childNodes.forEach(child => {
        if (child.nodeType === Node.TEXT_NODE) {
          out += esc(child.textContent);
          return;
        }
        if (child.nodeType !== Node.ELEMENT_NODE) return;

        const tag = child.tagName;
        if (!allowed.has(tag)) {
          // Remove active/embedded content entirely; unwrap harmless unknown wrappers.
          if (["SCRIPT", "STYLE", "IFRAME", "OBJECT", "EMBED", "FORM", "INPUT", "BUTTON"].includes(tag)) return;
          out += clean(child);
          return;
        }

        if (tag === "IMG") {
          const src = child.getAttribute("src") || child.getAttribute("data-src") || "";
          if (!/^https?:\/\//i.test(src)) return;
          if (omitImage && src === omitImage) return;
          out += `<img src="${esc(src)}" alt="${esc(child.getAttribute("alt") || "")}" loading="lazy">`;
          return;
        }

        if (tag === "A") {
          const href = child.getAttribute("href") || "";
          const body = clean(child);
          if (/^https?:\/\//i.test(href)) {
            out += `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${body}</a>`;
          } else {
            out += body;
          }
          return;
        }

        out += `<${tag.toLowerCase()}>${clean(child)}</${tag.toLowerCase()}>`;
      });
      return out;
    }

    return clean(doc.body);
  }

  function openArticle(p) {
    if (!p) return;
    const isSaved = saved().includes(p.id);
    const articleBody = safeArticleHtml(p.content, p.image);
    $("articlecontent").innerHTML = `
      <div class="label">${esc(p.labels[0] || "Ειδήσεις")}</div>
      <h1>${esc(p.title)}</h1>
      <div class="article-meta">${esc(dateLabel(p.date))} · LesvosPost</div>
      ${p.image ? `<img class="articlecover" src="${esc(p.image)}" alt="" onerror="this.style.display='none'">` : ""}
      <div class="articleactions">
        <button class="action" id="saveArticle">${isSaved ? "★ Αφαίρεση από αγαπημένα" : "☆ Αποθήκευση"}</button>
        <a class="action" href="${esc(p.url)}" target="_blank" rel="noopener">Άνοιγμα στο LesvosPost ↗</a>
      </div>
      ${adMarkup("article_top","article-ad")}
      <div class="sharebox" aria-label="Κοινοποίηση άρθρου">
        <div class="sharetitle">Κοινοποίησε το άρθρο</div>
        <div class="shareactions">
          <button class="sharebtn share-main" id="shareNative" type="button">↗ Κοινοποίηση</button>
          <a class="sharebtn" id="shareFacebook" target="_blank" rel="noopener noreferrer">Facebook</a>
          <a class="sharebtn" id="shareWhatsApp" target="_blank" rel="noopener noreferrer">WhatsApp</a>
          <a class="sharebtn" id="shareViber" target="_blank" rel="noopener noreferrer">Viber</a>
          <button class="sharebtn" id="shareMessenger" type="button">Messenger</button>
          <button class="sharebtn" id="copyArticleLink" type="button">⧉ Αντιγραφή συνδέσμου</button>
        </div>
        <div class="sharefeedback" id="shareFeedback" role="status" aria-live="polite"></div>
      </div>
      <div class="articlebody">${articleBody || `<p>${esc(p.summary)}</p>`}</div>`;

    bindAdClicks($("articlecontent"));
    const shareUrl = p.url;
    const shareText = p.title + " – LesvosPost";
    $("shareFacebook").href = "https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(shareUrl);
    $("shareWhatsApp").href = "https://wa.me/?text=" + encodeURIComponent(shareText + " " + shareUrl);
    $("shareViber").href = "viber://forward?text=" + encodeURIComponent(shareText + " " + shareUrl);

    const feedback = message => { $("shareFeedback").textContent = message; };
    const copyLink = async () => {
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(shareUrl);
        } else {
          const field = document.createElement("textarea");
          field.value = shareUrl;
          field.style.position = "fixed";
          field.style.opacity = "0";
          document.body.appendChild(field);
          field.select();
          const copied = document.execCommand("copy");
          field.remove();
          if (!copied) throw new Error("copy unavailable");
        }
        feedback("Ο σύνδεσμος αντιγράφηκε.");
      } catch {
        feedback("Δεν ήταν δυνατή η αντιγραφή. Άνοιξε το άρθρο στο LesvosPost και αντέγραψε τη διεύθυνσή του.");
      }
    };
    const shareNative = async () => {
      if (navigator.share) {
        try { await navigator.share({ title: p.title, text: shareText, url: shareUrl }); }
        catch (err) { if (err?.name !== "AbortError") feedback("Η κοινοποίηση δεν ολοκληρώθηκε."); }
      } else {
        await copyLink();
        feedback("Ο σύνδεσμος αντιγράφηκε. Μπορείς να τον επικολλήσεις στην εφαρμογή που θέλεις.");
      }
    };
    $("shareNative").addEventListener("click", shareNative);
    $("shareMessenger").addEventListener("click", async () => {
      // Messenger is offered through the Android/iOS system share sheet when installed.
      if (navigator.share) await shareNative();
      else { await copyLink(); feedback("Ο σύνδεσμος αντιγράφηκε. Άνοιξε το Messenger και επικόλλησέ τον στη συνομιλία σου."); }
    });
    $("copyArticleLink").addEventListener("click", copyLink);

    $("saveArticle").addEventListener("click", () => {
      let arr = saved();
      arr = arr.includes(p.id) ? arr.filter(x => x !== p.id) : [...arr, p.id];
      setSaved(arr);
      $("saveArticle").textContent =
        arr.includes(p.id) ? "★ Αφαίρεση από αγαπημένα" : "☆ Αποθήκευση";
      render();
    });
    $("article").classList.add("open");
    $("article").scrollTop = 0;
    document.body.style.overflow = "hidden";
  }

  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

  async function load(reset = true, attempt = 0) {
    // A refresh supersedes an older request; pagination never overlaps.
    if (loading && !reset) return;
    const sequence = reset ? ++loadSequence : loadSequence;
    let cachedPosts = [];

    if (reset) {
      try {
        const cached = JSON.parse(localStorage.getItem(POSTS_CACHE_KEY) || "[]");
        if (Array.isArray(cached)) cachedPosts = cached;
      } catch {}
      offset = 0;
      totalResults = Infinity;
      hasMore = false;
      // Keep the last known-good feed visible during refresh/startup.
      if (!posts.length && cachedPosts.length) posts = cachedPosts;
      if (!posts.length) $("feed").innerHTML = '<div class="status">Φορτώνουμε τις τελευταίες ειδήσεις…</div>';
      else render();
    }

    loading = true;
    $("count").textContent = posts.length ? posts.length + " άρθρα · ενημέρωση…" : "Ενημέρωση…";
    $("loadmore").disabled = true;

    try {
      const data = await jsonp(
        FEED_URL + "?max-results=" + PAGE_SIZE + "&start-index=" + (offset + 1) + "&_=" + Date.now()
      );
      if (sequence !== loadSequence) return;
      const next = parse(data);

      // Blogger occasionally answers the first request with an empty feed.
      // Retry automatically before treating it as a genuine empty result.
      if (reset && next.length === 0 && attempt < 4) {
        const retryDelays = [1200, 2500, 4000, 6000];
        await wait(retryDelays[Math.min(attempt, retryDelays.length - 1)]);
        if (sequence === loadSequence) {
          loading = false;
          return load(true, attempt + 1);
        }
        return;
      }

      const reportedTotal = Number(data.feed?.openSearch$totalResults?.$t);
      if (Number.isFinite(reportedTotal) && reportedTotal >= 0) totalResults = reportedTotal;

      if (reset && next.length === 0 && cachedPosts.length) {
        // Never replace a useful cached feed with a transient empty response.
        posts = cachedPosts;
        offset = 0;
        hasMore = true;
        render();
        $("count").textContent = posts.length + " άρθρα · αποθηκευμένη ροή";
        return;
      }

      const seen = new Set(posts.map(p => p.id));
      const uniqueNext = next.filter(p => !seen.has(p.id));
      posts = reset ? next : posts.concat(uniqueNext);
      if (posts.length) {
        try { localStorage.setItem(POSTS_CACHE_KEY, JSON.stringify(posts.slice(0, 120))); } catch {}
      }
      offset += next.length;
      hasMore = next.length > 0 && offset < totalResults;

      if (!posts.length) {
        $("feed").innerHTML = '<div class="empty">Δεν υπάρχουν διαθέσιμα άρθρα αυτή τη στιγμή.</div>';
        $("count").textContent = "0 άρθρα";
      } else {
        render();
      }
      if (reset && posts.length) setTimeout(() => loadEditorialArchive(), 900);
    } catch (e) {
      if (sequence !== loadSequence) return;
      if (reset && attempt < 4) {
        const retryDelays = [1200, 2500, 4000, 6000];
        await wait(retryDelays[Math.min(attempt, retryDelays.length - 1)]);
        if (sequence === loadSequence) {
          loading = false;
          return load(true, attempt + 1);
        }
        return;
      }
      if (!posts.length && cachedPosts.length) posts = cachedPosts;
      if (!posts.length) {
        $("feed").innerHTML = `<div class="status">
          Δεν μπορέσαμε να φορτώσουμε τις ειδήσεις. Έλεγξε τη σύνδεση και δοκίμασε ξανά.
          <br><br><a href="${BLOG}" target="_blank" rel="noopener">Άνοιγμα LesvosPost.com ↗</a>
        </div>`;
        $("count").textContent = "Εκτός σύνδεσης";
      } else {
        render();
        $("count").textContent = posts.length + " άρθρα · αποθηκευμένη ροή";
      }
    } finally {
      if (sequence === loadSequence) {
        loading = false;
        $("loadmore").disabled = false;
      }
    }
  }

  function videoIdFromItem(item) {
    const values = [item.guid, item.link, item.id];
    for (const value of values) {
      const v = String(value || "");
      const m = v.match(/(?:v=|youtu\.be\/|yt:video:)([A-Za-z0-9_-]{11})/);
      if (m) return m[1];
      if (/^[A-Za-z0-9_-]{11}$/.test(v)) return v;
    }
    return "";
  }

  function renderYouTubeVideos(items, message = "") {
    const panel = $("videoPanel");
    const valid = (items || []).filter(item => item.videoId);
    if (!valid.length) {
      panel.innerHTML = `<div class="video-empty">${esc(message || "Δεν ήταν δυνατή η φόρτωση των βίντεο αυτή τη στιγμή.")}<br><a href="${YOUTUBE_CHANNEL_URL}" target="_blank" rel="noopener">Δείτε όλα τα βίντεο στο επίσημο κανάλι LesvosPost Web TV ↗</a></div>`;
      return;
    }
    const featured = valid[0];
    panel.innerHTML = `
      <div class="video-brand"><span>▶</span><div><b>LESVOSPOST WEB TV</b><small>Τα τελευταία βίντεο από το επίσημο κανάλι μας</small></div></div>
      <div class="video-feature" id="videoFeature">
        <div class="video-player" id="videoPlayer">
          <button class="video-poster" type="button" data-play-video="${esc(featured.videoId)}" data-video-title="${esc(featured.title)}" data-video-date="${esc(featured.date || "")}" aria-label="Αναπαραγωγή ${esc(featured.title)}">
            <img src="https://i.ytimg.com/vi/${esc(featured.videoId)}/hqdefault.jpg" alt="" loading="eager"><span>▶</span>
          </button>
        </div>
        <h3 id="videoTitle">${esc(featured.title)}</h3><small id="videoDate">${esc(featured.date || "")}</small>
      </div>
      <div class="video-list">${valid.slice(1).map(item => `
        <button class="video-row" type="button" data-play-video="${esc(item.videoId)}" data-video-title="${esc(item.title)}" data-video-date="${esc(item.date || "")}">
          <img src="https://i.ytimg.com/vi/${esc(item.videoId)}/mqdefault.jpg" alt="" loading="lazy">
          <span><b>${esc(item.title)}</b><small>${esc(item.date || "")}</small></span><i>▶</i>
        </button>`).join("")}</div>
      <a class="video-channel-link" href="${YOUTUBE_CHANNEL_URL}" target="_blank" rel="noopener">Όλες οι εκπομπές και τα βίντεο στο YouTube ↗</a>`;

    // One persistent player target: selecting another video always replaces
    // the current iframe and also updates the visible title/date.
    panel.querySelectorAll("[data-play-video]").forEach(button => button.addEventListener("click", () => {
      const id = button.dataset.playVideo;
      const title = button.dataset.videoTitle || "LesvosPost Web TV";
      const date = button.dataset.videoDate || "";
      const frame = document.createElement("iframe");
      frame.title = title;
      frame.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
      frame.allowFullscreen = true;
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      frame.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(id) + "?autoplay=1&playsinline=1&rel=0";
      $("videoPlayer").replaceChildren(frame);
      $("videoTitle").textContent = title;
      $("videoDate").textContent = date;
      $("videoFeature").scrollIntoView({behavior:"smooth", block:"center"});
    }));
  }

  async function loadYouTubeVideos() {
    if (videosLoading) return;
    if (videosLoaded) return;
    videosLoading = true;
    let cached = [];
    try { cached = JSON.parse(localStorage.getItem(VIDEOS_CACHE_KEY) || "[]"); } catch {}
    if (Array.isArray(cached) && cached.length) renderYouTubeVideos(cached);
    else $("videoPanel").innerHTML = '<div class="status">Φορτώνουμε τα τελευταία βίντεο της LesvosPost Web TV…</div>';
    try {
      const feedUrl = "https://www.youtube.com/feeds/videos.xml?channel_id=" + YOUTUBE_CHANNEL_ID;
      const api = "https://api.rss2json.com/v1/api.json?rss_url=" + encodeURIComponent(feedUrl);
      const response = await fetch(api, {cache:"no-store"});
      if (!response.ok) throw new Error("YouTube feed proxy unavailable");
      const data = await response.json();
      const items = (data.items || []).map(item => ({
        videoId: videoIdFromItem(item), title: String(item.title || "Βίντεο LesvosPost"),
        date: item.pubDate ? new Date(item.pubDate).toLocaleDateString("el-GR") : ""
      })).filter(item => item.videoId).slice(0, 12);
      if (!items.length) throw new Error("No videos found");
      try { localStorage.setItem(VIDEOS_CACHE_KEY, JSON.stringify(items)); } catch {}
      videosLoaded = true;
      if (currentView === "videos") renderYouTubeVideos(items);
    } catch (error) {
      if (!(Array.isArray(cached) && cached.length) && currentView === "videos") {
        renderYouTubeVideos([], "Η αυτόματη ενημέρωση του YouTube δεν είναι διαθέσιμη τώρα.");
      }
    } finally { videosLoading = false; }
  }

  // Category auto-fill: keep fetching Blogger pages in the background until
  // matching stories appear. Wait for any in-flight initial request instead
  // of silently skipping the category search.
  let categorySearchToken = 0;
  async function fillCategory(category) {
    const token = ++categorySearchToken;
    if (!category || category === "all") return;

    const maxExtraPages = 30;
    let pagesFetched = 0;
    while (token === categorySearchToken &&
           selectedCategory === category && currentView === "home" &&
           pagesFetched < maxExtraPages && hasMore) {
      if (loading) {
        await new Promise(resolve => setTimeout(resolve, 250));
        continue;
      }

      const matches = posts.filter(p => matchesCategory(p, category)).length;
      // Aim for a useful first screen, but continue searching if matching
      // posts are sparse in the newest Blogger pages.
      if (matches >= 12) break;

      $("count").textContent = matches
        ? `${matches} άρθρα · Αναζήτηση περισσότερων…`
        : "Αναζήτηση άρθρων…";
      const before = offset;
      await load(false);
      if (offset > before) pagesFetched++;
      else break;
    }

    if (token === categorySearchToken && selectedCategory === category && currentView === "home") {
      render();
    }
  }

  $("categories").addEventListener("click", e => {
    const b = e.target.closest("[data-cat]");
    if (!b) return;
    selectedCategory = b.dataset.cat;
    selectedEditorialColumn = null;
    currentView = "home";
    document.querySelectorAll(".tab").forEach(x => x.classList.toggle("active", x.dataset.view === "home"));
    document.querySelectorAll(".cat").forEach(x => x.classList.toggle("active", x === b));
    closeDrawer();
    render();
    try { b.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" }); } catch {}
    window.scrollTo({top:0,behavior:"smooth"});
    fillCategory(selectedCategory);
  });

  $("search").addEventListener("input", e => {
    query = e.target.value;
    render();
  });
  $("refresh").addEventListener("click", () => load(true));
  $("loadmore").addEventListener("click", () => load(false));
  function closeArticle() {
    $("article").classList.remove("open");
    document.body.style.overflow = "";
  }
  $("back").addEventListener("click", closeArticle);

  document.querySelectorAll(".tab").forEach(b => b.addEventListener("click", () => {
    closeArticle();
    currentView = b.dataset.view;
    selectedEditorialColumn = null;
    document.querySelectorAll(".tab").forEach(x => x.classList.toggle("active", x === b));
    if (["latest","home","breaking","videos","saved"].includes(currentView)) { selectedCategory = "all"; query = ""; $("search").value = ""; }
    document.querySelectorAll(".cat").forEach(x => x.classList.toggle("active", x.dataset.cat === selectedCategory));
    render();
    closeDrawer();
    window.scrollTo({top:0,behavior:"smooth"});
  }));

  document.addEventListener("keydown", e => { if (e.key === "Escape") { closeArticle(); closeDrawer(); } });

  const categoryNames = Object.keys(CATEGORY_ALIASES);
  function buildDrawer(filter = "") {
    const q = norm(filter);
    const names = ["Ροή ειδήσεων", ...categoryNames, "Ιστοσελίδα LesvosPost", "Σχετικά με την εφαρμογή"];
    $("drawerLinks").innerHTML = names.filter(n => !q || norm(n).includes(q)).map(n =>
      `<button type="button" data-drawer="${esc(n)}">${esc(n)}</button>`
    ).join("");
  }
  function closeDrawer(){
    $("drawerback").classList.remove("open");
    $("drawerback").setAttribute("aria-hidden","true");
    document.body.style.overflow = "";
  }
  $("openMenu").addEventListener("click", () => {
    buildDrawer(); $("drawerSearch").value = "";
    $("drawerback").classList.add("open");
    $("drawerback").setAttribute("aria-hidden","false");
    document.body.style.overflow = "hidden";
  });
  $("closeMenu").addEventListener("click", closeDrawer);
  $("drawerback").addEventListener("click", e => { if(e.target === $("drawerback")) closeDrawer(); });
  $("drawerSearch").addEventListener("input", e => buildDrawer(e.target.value));
  $("drawerLinks").addEventListener("click", e => {
    const b = e.target.closest("[data-drawer]"); if(!b) return;
    const value = b.dataset.drawer;
    if(value === "Ιστοσελίδα LesvosPost"){ closeDrawer(); window.open(BLOG,"_blank","noopener"); return; }
    if(value === "Σχετικά με την εφαρμογή"){ closeDrawer(); currentView="more"; }
    else if(value === "Ροή ειδήσεων"){ currentView="latest"; selectedCategory="all"; }
    else { currentView="home"; selectedEditorialColumn=null; selectedCategory=value; }
    document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("active",x.dataset.view===currentView));
    document.querySelectorAll(".cat").forEach(x=>x.classList.toggle("active",x.dataset.cat===selectedCategory));
    closeDrawer(); render(); window.scrollTo({top:0,behavior:"smooth"});
    fillCategory(selectedCategory);
  });
  $("focusSearch").addEventListener("click", () => { $("search").focus(); window.scrollTo({top:0,behavior:"smooth"}); });

  $("morepanel").addEventListener("click", e => {
    const b = e.target.closest("[data-more]"); if (!b) return;
    if (b.dataset.more === "site") window.open(BLOG, "_blank", "noopener");
    if (b.dataset.more === "refresh") load(true);
    if (b.dataset.more === "categories") { currentView = "home"; document.querySelector('[data-view="home"]').click(); $("categories").scrollIntoView({behavior:"smooth",block:"start"}); }
    if (b.dataset.more === "about") $("aboutText").textContent = "Η επίσημη πιλοτική εφαρμογή του LesvosPost Media Group. Η Λέσβος σε πρώτο πλάνο.";
  });

  // The app shell does not contain a #today element. Guard this optional
  // date label so a missing decorative node cannot abort startup feed loading.
  const todayLabel = $("today");
  if (todayLabel) {
    todayLabel.textContent = new Date().toLocaleDateString("el-GR", {
      weekday: "short", day: "numeric", month: "short"
    });
  }

  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }

  // PWA startup: wait for the document's full load event, then fetch the feed.
  // A short watchdog covers browsers that restore an installed app without
  // reliably dispatching the expected load lifecycle. Never start overlapping
  // startup requests; a user-triggered refresh remains available at all times.
  let startupStarted = false;
  function startInitialFeed() {
    if (startupStarted || posts.length || loading) return;
    startupStarted = true;
    load(true);
  }
  if (document.readyState === "complete") {
    setTimeout(startInitialFeed, 250);
  } else {
    window.addEventListener("load", () => setTimeout(startInitialFeed, 250), { once: true });
    setTimeout(startInitialFeed, 3500);
  }
  window.addEventListener("pageshow", () => {
    if (!posts.length && !loading) setTimeout(() => { if (!posts.length && !loading) load(true); }, 500);
  });
  window.addEventListener("online", () => {
    if (!posts.length && !loading) load(true);
  });
})();
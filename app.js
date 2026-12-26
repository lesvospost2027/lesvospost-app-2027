(() => {
  "use strict";

  const BLOG = "https://www.lesvospost.com";
  const FEED_URL = BLOG + "/feeds/posts/default";
  const PAGE_SIZE = 24;

  let posts = [];
  let offset = 0;
  let hasMore = false;
  let selectedCategory = "all";
  let currentView = "home";
  let query = "";

  const $ = id => document.getElementById(id);

  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));

  const saved = () => {
    try {
      return JSON.parse(localStorage.getItem("lp_saved") || "[]");
    } catch {
      return [];
    }
  };

  const setSaved = arr =>
    localStorage.setItem("lp_saved", JSON.stringify(arr));

  const plain = html => {
    const d = document.createElement("div");
    d.innerHTML = html || "";
    return (d.textContent || "").replace(/\s+/g, " ").trim();
  };

  const getLink = entry =>
    (entry.link || []).find(x => x.rel === "alternate")?.href || BLOG;

  const getImage = entry => {
    if (entry.media$thumbnail?.url) {
      return entry.media$thumbnail.url.replace(/\/s72-c\//, "/s640/");
    }

    const html = entry.content?.$t || entry.summary?.$t || "";
    const m = html.match(/<img[^>]+src=["']([^"']+)/i);

    return m ? m[1] : "";
  };

  const getLabels = entry =>
    (entry.category || []).map(x => x.term).filter(Boolean);

  // Κανονικοποίηση ελληνικών και αγγλικών χαρακτήρων.
  // Αγνοεί τόνους, κεφαλαία, τελικά σίγμα και περιττά κενά.
  const norm = value => String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/ς/g, "σ")
    .replace(/\s+/g, " ")
    .trim();

  // Εναλλακτικές ονομασίες κατηγοριών.
  const CATEGORY_ALIASES = {
    "Λέσβος": [
      "λεσβος",
      "lesvos",
      "mytilene"
    ],

    "Πολιτική": [
      "πολιτικη",
      "politics",
      "political"
    ],

    "Ελλάδα": [
      "ελλαδα",
      "greece",
      "ελληνικη επικαιροτητα"
    ],

    "Κόσμος": [
      "κοσμος",
      "world",
      "διεθνη"
    ],

    "Life Style": [
      "life style",
      "lifestyle"
    ],

    "Ρεπορτάζ": [
      "ρεπορταζ",
      "reportage"
    ],

    "Επιχειρείν": [
      "επιχειρειν",
      "business",
      "επιχειρησεις",
      "επιχειρηση"
    ]
  };

  function matchesCategory(post, category) {
    const wanted = CATEGORY_ALIASES[category] || [norm(category)];

    const labels = post.labels.map(norm);

    return labels.some(label =>
      wanted.some(alias => {
        const a = norm(alias);

        return label === a || label.includes(a);
      })
    );
  }

  // Φόρτωση Blogger JSONP.
  function jsonp(url) {
    return new Promise((resolve, reject) => {
      const cb = "lpJsonp" + Date.now() +
        Math.floor(Math.random() * 1000);

      const script = document.createElement("script");

      const timer = setTimeout(
        () => done(new Error("Timeout")),
        15000
      );

      function done(err, data) {
        clearTimeout(timer);
        delete window[cb];
        script.remove();

        err ? reject(err) : resolve(data);
      }

      window[cb] = data => done(null, data);

      script.onerror = () =>
        done(new Error("Δεν ήταν δυνατή η σύνδεση με το Blogger."));

      script.src = url +
        (url.includes("?") ? "&" : "?") +
        "alt=json-in-script&callback=" + cb;

      document.head.appendChild(script);
    });
  }

  // Μετατροπή άρθρων Blogger.
  function parse(data) {
    return (data.feed?.entry || []).map(e => ({
      id: e.id?.$t || getLink(e),

      title: plain(e.title?.$t || "Χωρίς τίτλο"),

      url: getLink(e),

      image: getImage(e),

      labels: getLabels(e),

      date: e.published?.$t || "",

      summary: plain(
        e.summary?.$t || e.content?.$t || ""
      ).slice(0, 260),

      searchText: plain(
        e.content?.$t || e.summary?.$t || ""
      ),

      content: e.content?.$t || e.summary?.$t || ""
    }));
  }

  function dateLabel(s) {
    if (!s) return "";

    const d = new Date(s);

    return isNaN(d)
      ? ""
      : d.toLocaleDateString("el-GR", {
          day: "2-digit",
          month: "short",
          year: "numeric"
        });
  }

  // Εμφάνιση ειδήσεων.
  function render() {

    const list = posts.filter(p => {

      const catOk =
        selectedCategory === "all" ||
        matchesCategory(p, selectedCategory);

      const q = norm(query);

      const searchable = norm(
        p.title + " " +
        p.summary + " " +
        (p.searchText || "") + " " +
        p.labels.join(" ")
      );

      const queryOk =
        !q || searchable.includes(q);

      const savedOk =
        currentView !== "saved" ||
        saved().includes(p.id);

      return catOk && queryOk && savedOk;
    });

    $("heading").textContent =
      currentView === "saved"
        ? "Αγαπημένα άρθρα"
        : selectedCategory === "all"
          ? "Τελευταία νέα"
          : selectedCategory;

    $("count").textContent = list.length + " άρθρα";

    $("feed").innerHTML = list.length
      ? list.map(p => `
        <article class="card"
          data-id="${esc(p.id)}"
          tabindex="0"
          role="button"
          aria-label="${esc(p.title)}">

          ${
            p.image
              ? `<img class="thumb"
                  src="${esc(p.image)}"
                  alt=""
                  loading="lazy"
                  onerror="this.style.visibility='hidden'">`
              : `<div class="thumb"></div>`
          }

          <div class="cardbody">

            <div class="label">
              ${esc(p.labels[0] || "Ειδήσεις")}
            </div>

            <h3>${esc(p.title)}</h3>

            <div class="meta">
              ${esc(dateLabel(p.date))}
            </div>

          </div>
        </article>
      `).join("")
      : `
        <div class="empty">
          ${
            currentView === "saved"
              ? "Δεν έχεις αποθηκεύσει ακόμη άρθρα."
              : "Δεν βρέθηκαν άρθρα για αυτή την αναζήτηση."
          }
        </div>
      `;

    $("loadmore").hidden = !hasMore;

    $("feed").querySelectorAll(".card").forEach(card => {

      const open = () =>
        openArticle(posts.find(p => p.id === card.dataset.id));

      card.addEventListener("click", open);

      card.addEventListener("keydown", e => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          open();
        }
      });

    });
  }

  // Προβολή άρθρου.
  function openArticle(p) {
    if (!p) return;

    const isSaved = saved().includes(p.id);

    $("articlecontent").innerHTML = `

      <div class="label">
        ${esc(p.labels[0] || "Ειδήσεις")}
        ·
        ${esc(dateLabel(p.date))}
      </div>

      <h1>${esc(p.title)}</h1>

      ${
        p.image
          ? `<img src="${esc(p.image)}" alt="">`
          : ""
      }

      <div class="articleactions">

        <button class="action" id="saveArticle">
          ${
            isSaved
              ? "★ Αφαίρεση από αγαπημένα"
              : "☆ Αποθήκευση"
          }
        </button>

        <a class="action"
          href="${esc(p.url)}"
          target="_blank"
          rel="noopener">
          Πλήρες άρθρο ↗
        </a>

      </div>

      <p>${esc(p.summary)}</p>

      <p>
        Για το πλήρες ρεπορτάζ και όλο το περιεχόμενο,
        άνοιξε το άρθρο στο LesvosPost.
      </p>
    `;

    $("saveArticle").addEventListener("click", () => {

      let arr = saved();

      arr = arr.includes(p.id)
        ? arr.filter(x => x !== p.id)
        : [...arr, p.id];

      setSaved(arr);

      $("saveArticle").textContent =
        arr.includes(p.id)
          ? "★ Αφαίρεση από αγαπημένα"
          : "☆ Αποθήκευση";

      render();
    });

    $("article").classList.add("open");
  }

  // Φόρτωση ειδήσεων και επόμενων σελίδων.
  async function load(reset = true) {

    if (reset) {
      offset = 0;
      posts = [];

      $("feed").innerHTML =
        '<div class="status">Φορτώνουμε τις τελευταίες ειδήσεις…</div>';
    }

    $("count").textContent = "Ενημέρωση…";

    try {

      const data = await jsonp(
        FEED_URL +
        "?max-results=" + PAGE_SIZE +
        "&start-index=" + (offset + 1)
      );

      const next = parse(data);

      posts = reset
        ? next
        : posts.concat(
            next.filter(
              n => !posts.some(p => p.id === n.id)
            )
          );

      offset += next.length;

      hasMore = next.length === PAGE_SIZE;

      if (!posts.length) {

        $("feed").innerHTML =
          '<div class="empty">Δεν υπάρχουν διαθέσιμα άρθρα αυτή τη στιγμή.</div>';

      } else {

        render();

      }

      $("count").textContent =
        posts.length + " άρθρα";

    } catch (e) {

      $("feed").innerHTML = `
        <div class="status">
          Δεν μπορέσαμε να φορτώσουμε τις ειδήσεις.
          Έλεγξε τη σύνδεση και δοκίμασε ξανά.
          <br><br>
          <a href="${BLOG}"
             target="_blank"
             rel="noopener">
             Άνοιγμα LesvosPost.com ↗
          </a>
        </div>
      `;

      $("count").textContent = "Εκτός σύνδεσης";
    }
  }

  // Επιλογή κατηγορίας.
  $("categories").addEventListener("click", e => {

    const b = e.target.closest("[data-cat]");

    if (!b) return;

    selectedCategory = b.dataset.cat;

    currentView = "home";

    document.querySelectorAll(".cat").forEach(x =>
      x.classList.toggle("active", x === b)
    );

    render();
  });

  // Αναζήτηση.
  $("search").addEventListener("input", e => {

    query = e.target.value;

    render();
  });

  // Ανανέωση.
  $("refresh").addEventListener("click", () =>
    load(true)
  );

  // Περισσότερα άρθρα.
  $("loadmore").addEventListener("click", () =>
    load(false)
  );

  // Επιστροφή από άρθρο.
  $("back").addEventListener("click", () =>
    $("article").classList.remove("open")
  );

  // Κάτω μπάρα πλοήγησης.
  document.querySelectorAll(".tab").forEach(b => {

    b.addEventListener("click", () => {

      currentView = b.dataset.view;

      document.querySelectorAll(".tab").forEach(x =>
        x.classList.toggle("active", x === b)
      );

      if (currentView === "site") {

        window.open(BLOG, "_blank", "noopener");

        currentView = "home";
      }

      render();
    });

  });

  // Ημερομηνία.
  $("today").textContent =
    new Date().toLocaleDateString("el-GR", {
      weekday: "short",
      day: "numeric",
      month: "short"
    });

  // Service Worker.
  if (
    "serviceWorker" in navigator &&
    location.protocol.startsWith("http")
  ) {
    navigator.serviceWorker
      .register("./sw.js")
      .catch(() => {});
  }

  // Αρχική φόρτωση.
  load(true);

})();

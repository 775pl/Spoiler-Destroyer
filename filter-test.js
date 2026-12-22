(() => {
  const heading = 'h1,h2,h3,h4,h5,h6,[role="heading"]';
  const reddit = /(^|\.)reddit\.com$/.test('www.reddit.com');
  const cards = 'shreddit-post,shreddit-comment,shreddit-post-preview,shreddit-feed-item,shreddit-search-result' + (reddit ? ',faceplate-tracker[source="search"][action="view"],.thing.link,.thing.comment,[data-testid="post-container"],[data-testid="search-post"],[data-testid="comment"]' : "");
  const links = 'a[href*="/comments/"]';
  let serial = 0;
  let thread = "";
  const post = cards + ',' + 'ytd-rich-item-renderer,ytd-video-renderer,ytd-compact-video-renderer,ytd-grid-video-renderer,ytd-playlist-video-renderer,yt-lockup-view-model,ytd-comment-thread-renderer,ytm-video-with-context-renderer,article,[data-testid="tweet"],[role="article"],shreddit-post,[data-pagelet^="FeedUnit"]';
  const unit = post + (reddit ? ',' + links : '') + ',p,h1,h2,h3,h4,h5,h6,[role="heading"],#video-title,#video-title-link,.yt-lockup-metadata-view-model__title,[data-testid="tweetText"],#content-text,blockquote,li';
  const covers = new Map();
  const revealed = new WeakMap();
  let matches, settings;

  function clear(el) {
    const cover = covers.get(el);
    if (!cover) return;
    cover.dispose();
    covers.delete(el);
    el.classList.remove("sd-mask","sd-anchor");
  }

  function protect(el, text) {
    const external = reddit || el.matches(cards);
    const host = document.createElement("sd-cover");
    const shadow = host.attachShadow({mode:"closed"});
    const style = document.createElement("style");
    style.textContent = `
      button{display:flex;align-items:center;justify-content:center;gap:6px;cursor:pointer;
        background:repeating-linear-gradient(125deg,#302544 0 9px,#36294e 9px 18px);
        color:white;border:none;border-radius:7px;width:100%;height:100%;padding:0 4px;
        font:600 12px/1.1 system-ui;overflow:hidden;container-type:inline-size}
      button:hover,button:focus-visible{background:#6332c8}
      span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      @container (width < 255px){em{display:none}}
      em{font-style:normal}
    `;
    const button = document.createElement("button");
    button.type = "button";
    button.title = "Révéler à mes risques et périls";
    button.setAttribute("aria-label",button.title);
    const label = document.createElement("span");
    label.append("Révéler");
    const details = document.createElement("em");
    details.textContent = " à mes risques et périls";
    label.append(details);
    button.append(label);
    shadow.append(style,button);
    let timer;
    function leave() {
      clearTimeout(timer);
      host.classList.remove("sd-preview");
      el.classList.add("sd-mask");
    }
    button.onpointerenter = event => {
      if (settings.hover && event.pointerType === "mouse")
        timer = setTimeout(() => {
          el.classList.remove("sd-mask");
          if (external) host.classList.add("sd-preview");
        },1000);
    };
    const boundary = external ? host : el;
    boundary.addEventListener("pointerleave",leave);
    button.onclick = event => {
      event.preventDefault();
      event.stopPropagation();
      revealed.set(el,text);
      clear(el);
    };
    covers.set(el,{text,host,external,dispose(){
      clearTimeout(timer);
      boundary.removeEventListener("pointerleave",leave);
      if (external) {
        el.classList.remove("sd-reddit");
        el.style.removeProperty("--sd-ref");
      }
      host.remove();
    }});
    if (external) {
      // Keep the control outside Reddit's slots and clipping containers.
      const id = "--sd-card-" + (++serial);
      el.style.setProperty("--sd-ref",id);
      host.style.setProperty("--sd-ref",id);
      host.className = "sd-floating";
      el.classList.add("sd-mask","sd-reddit");
      (document.body || document.documentElement).append(host);
      return;
    }
    if (getComputedStyle(el).position === "static") el.classList.add("sd-anchor");
    el.classList.add("sd-mask");
    el.append(host);
  }

  function content(el) {
    // Separate author, caption and title even when the site omits whitespace.
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const parts = [];
    while (walker.nextNode()) {
      if (!walker.currentNode.parentElement.closest("script,style,noscript"))
        parts.push(walker.currentNode.data);
    }
    for (const img of el.querySelectorAll("img[alt]")) parts.push(img.alt);
    if (reddit || el.matches(cards)) {
      for (const attr of ["post-title","subreddit-prefixed-name","subreddit-name","permalink","aria-label","href"])
        parts.push(el.getAttribute(attr) || "");
      for (const link of el.querySelectorAll(links)) parts.push(link.getAttribute("href"),link.getAttribute("aria-label"));
    }
    return parts.join(" ");
  }

  function context(el) {
    if (el.matches('shreddit-comment,.thing.comment,[data-testid="comment"]')) return thread;
    if (!el.matches("p,blockquote,li")) return "";
    let prev = (el.matches("li") ? el.parentElement : el).previousElementSibling;
    while (prev?.matches("p,blockquote,ul,ol")) prev = prev.previousElementSibling;
    return prev?.matches(heading) ? content(prev) : "";
  }

  function check(el) {
    if (!el.isConnected || el.closest('form,[contenteditable="true"],[role="textbox"]')) return clear(el);
    const text = content(el) + " " + context(el);
    const old = covers.get(el);
    if (old && old.text === text && (old.external ? old.host.isConnected : old.host.parentNode === el)) return;
    clear(el);
    if (revealed.get(el) === text || !matches(text)) return;
    revealed.delete(el);
    protect(el,text);
  }

  function scan(roots) {
    const targets = new Set();
    if (reddit && '/r/test/comments/abc/thread/'.includes("/comments/")) {
      const main = document.querySelector("shreddit-post,.thing.link,main h1");
      const next = '/r/test/comments/abc/thread/' + " " + (main?.getAttribute("post-title") || main?.querySelector("h1,.title")?.textContent || document.querySelector("main h1")?.textContent || "");
      if (next !== thread) {
        thread = next;
        document.querySelectorAll('shreddit-comment,.thing.comment,[data-testid="comment"]').forEach(el => targets.add(el));
      }
    } else thread = "";
    function add(el) {
      if (!el || el.localName === "sd-cover") return;
      let target = el.closest(post) || el.closest(heading) || el.closest(unit);
      if (reddit || el.closest(cards)) {
        const card = el.closest(cards);
        const link = el.closest(links);
        if (card) target = card.closest("article") || card;
        else if (link && !el.closest("article")) target = link.closest("li,[data-testid='post-title'],div:has(> a[href*='/comments/'])") || target;

      }
      if (target?.matches("yt-lockup-view-model"))
        target = target.closest("ytd-rich-item-renderer,ytd-video-renderer,ytd-compact-video-renderer") || target;
      if (target?.matches(heading)) {
        let next = target.nextElementSibling;
        while (next?.matches("p,blockquote,ul,ol")) {
          if (next.matches("ul,ol")) next.querySelectorAll("li").forEach(item => targets.add(item));
          else targets.add(next);
          next = next.nextElementSibling;
        }
      }
      if (target && !(target.matches("li,blockquote") && !(reddit && target.querySelector(links)) && target.querySelector(unit)))
        targets.add(target);
    }
    for (const root of roots) {
      add(root.parentElement);
      if (root.nodeType !== 1) continue;
      add(root);
      root.querySelectorAll(unit).forEach(add);
    }
    // A feed row may contain a tracker, an article and several links.
    // Keep a single control on the outer card, even after incremental updates.
    if (reddit) {
      for (const target of [...targets]) {
        const row = target.closest("li");
        if (row && row.querySelector(links) && !row.closest(post) && !row.querySelector("shreddit-comment")) {
          targets.delete(target);
          targets.add(row);
        }
      }
      for (const target of targets) {
        let parent = target.parentElement;
        while (parent && !targets.has(parent) && !covers.has(parent)) parent = parent.parentElement;
        if (parent) {
          clear(target);
          targets.delete(target);
          targets.add(parent);
        }
      }
    }
    targets.forEach(check);
  }

  const observer = new MutationObserver(records => {
    const roots = new Set();
    let removed = false;
    for (const record of records) {
      if (record.type === "attributes") { roots.add(record.target); continue; }
      if (record.type === "childList" && [...record.addedNodes,...record.removedNodes].every(n => n.localName === "sd-cover")) continue;
      if (record.removedNodes.length) {
        removed = true;
        roots.add(record.target.closest(unit) || record.target);
      }
      if (record.type === "characterData") roots.add(record.target);
      for (const node of record.addedNodes) if (node.localName !== "sd-cover") roots.add(node);
    }
    if (removed) for (const el of covers.keys()) if (!el.isConnected) clear(el);
    if (roots.size) scan(roots);
  });

  async function refresh() {
    settings = await chrome.storage.local.get({enabled:true,hover:true,titles:[],extras:{}});
    observer.disconnect();
    for (const el of covers.keys()) clear(el);
    if (!settings.enabled || !settings.titles.length) return;
    matches = makeMatcher(settings.titles, settings.extras);
    if (document.documentElement) scan([document.documentElement]);
    observer.observe(document,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:["post-title","subreddit-prefixed-name","subreddit-name","permalink","alt",...(reddit ? ["href","aria-label"] : [])]});
  }
  chrome.storage.onChanged.addListener((_,area) => { if (area === "local") refresh(); });
  refresh();
})();




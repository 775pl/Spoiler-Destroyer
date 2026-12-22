(() => {
  const heading = 'h1,h2,h3,h4,h5,h6,[role="heading"]';
  const post = 'ytd-rich-item-renderer,ytd-video-renderer,ytd-compact-video-renderer,ytd-grid-video-renderer,ytd-playlist-video-renderer,yt-lockup-view-model,ytd-comment-thread-renderer,ytm-video-with-context-renderer,article,[data-testid="tweet"],[role="article"],shreddit-post,[data-pagelet^="FeedUnit"]';
  const unit = post + ',p,h1,h2,h3,h4,h5,h6,[role="heading"],#video-title,#video-title-link,.yt-lockup-metadata-view-model__title,[data-testid="tweetText"],#content-text,blockquote,li';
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
      el.classList.add("sd-mask");
    }
    button.onpointerenter = event => {
      if (settings.hover && event.pointerType === "mouse")
        timer = setTimeout(() => el.classList.remove("sd-mask"),1000);
    };
    el.addEventListener("pointerleave",leave);
    button.onclick = event => {
      event.preventDefault();
      event.stopPropagation();
      revealed.set(el,text);
      clear(el);
    };
    covers.set(el,{text,host,dispose(){
      clearTimeout(timer);
      el.removeEventListener("pointerleave",leave);
      host.remove();
    }});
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
    return parts.join(" ");
  }

  function context(el) {
    if (!el.matches("p,blockquote,li")) return "";
    let prev = (el.matches("li") ? el.parentElement : el).previousElementSibling;
    while (prev?.matches("p,blockquote,ul,ol")) prev = prev.previousElementSibling;
    return prev?.matches(heading) ? content(prev) : "";
  }

  function check(el) {
    if (!el.isConnected || el.closest('form,[contenteditable="true"],[role="textbox"]')) return clear(el);
    const text = content(el) + " " + context(el);
    const old = covers.get(el);
    if (old && old.text === text && old.host.parentNode === el) return;
    clear(el);
    if (revealed.get(el) === text || !matches(text)) return;
    revealed.delete(el);
    protect(el,text);
  }

  function scan(roots) {
    const targets = new Set();
    function add(el) {
      if (!el || el.localName === "sd-cover") return;
      let target = el.closest(post) || el.closest(heading) || el.closest(unit);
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
      if (target && !(target.matches("li,blockquote") && target.querySelector(unit)))
        targets.add(target);
    }
    for (const root of roots) {
      add(root.parentElement);
      if (root.nodeType !== 1) continue;
      add(root);
      root.querySelectorAll(unit).forEach(add);
    }
    targets.forEach(check);
  }

  const observer = new MutationObserver(records => {
    const roots = new Set();
    let removed = false;
    for (const record of records) {
      if (record.removedNodes.length) {
        removed = true;
        roots.add(record.target.closest(unit) || record.target);
      }
      if (record.type === "characterData") roots.add(record.target);
      for (const node of record.addedNodes) if (node.localName !== "sd-cover") roots.add(node);
    }
    if (removed) for (const el of covers.keys()) if (!el.isConnected) clear(el);
    scan(roots);
  });

  async function refresh() {
    settings = await chrome.storage.local.get({enabled:true,hover:true,titles:[],extras:{}});
    observer.disconnect();
    for (const el of covers.keys()) clear(el);
    if (!settings.enabled || !settings.titles.length) return;
    matches = makeMatcher(settings.titles, settings.extras);
    if (document.documentElement) scan([document.documentElement]);
    observer.observe(document,{subtree:true,childList:true,characterData:true});
  }
  chrome.storage.onChanged.addListener((_,area) => { if (area === "local") refresh(); });
  refresh();
})();


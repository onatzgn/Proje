(() => {
  "use strict";

  // proje sabitleri
  const GIST_URL = "https://gist.githubusercontent.com/sevindi/8bcbde9f02c1d4abe112809c974e1f49/raw/9bf93b58df623a9b16f1db721cd0a7a539296cf0/products.json";
  const LS_PRODUCTS = "productsCacheV1";
  const LS_FAVS = "favoriteIdsV1";
  const STYLE_ID = "ins-carousel-style";
  const WRAP_ID = "ins-carousel-wrap";
  const TITLE_TEXT = "Beğenebileceğinizi düşündüklerimiz";
  const STARS_HTML = '<span class="star">★</span>'.repeat(5);

  // sadece anasayfa
  const isHomePage=()=>{
    const hostOk=/e-bebek\.com$/i.test(location.host) || /\.e-bebek\.com$/i.test(location.host);
    const path=location.pathname.replace(/\/+$/,"/");        
    const segs=location.pathname.split("/").filter(Boolean);   
    const pathOk = path==="/" || /^\/tr(-[A-Z]{2})?\/?$/i.test(path) || (segs.length===1 && /^tr(-[A-Z]{2})?$/i.test(segs[0]));
    return hostOk && pathOk;
  };
  if(!isHomePage()){ console.log("wrong page"); return; }


  // localstorage işlemleri  
  const readJSON = (k, fallback=null) => {
    try { const raw = localStorage.getItem(k); return raw ? JSON.parse(raw) : fallback; } catch { return fallback; }
  };
  const writeJSON = (k, v) => localStorage.setItem(k, JSON.stringify(v));

  const getFavorites = () => new Set(readJSON(LS_FAVS, []));
  const setFavorites = (set) => writeJSON(LS_FAVS, Array.from(set));
  // veri alma ve normalize etme
  async function getProducts() {
    const cached = readJSON(LS_PRODUCTS);
    if (cached && Array.isArray(cached) && cached.length) return cached;
    const res = await fetch(GIST_URL, { cache: "no-store" });
    if (!res.ok) throw new Error("fetch failed");
    const data = await res.json();
    // veri alanları(gist)
    const norm = (data || []).map(p => ({
      id: String(p.id ?? crypto.randomUUID()),
      name: String(p.name || "Ürün"),
      brand: String(p.brand || ""),
      image: p.img || "",
      url: p.url || "#",
      price: Number(p.price),
      original_price: Number(p.original_price ?? p.price)
    }));
    writeJSON(LS_PRODUCTS, norm);
    return norm;
  }

  // dom 
  function q(sel, root=document){ return root.querySelector(sel); }
  function make(tag, cls, html){
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (html != null) el.innerHTML = html;
    return el;
  }

  function findHeart(node, boundary=document){
    while (node && node !== boundary) {
      if (node.classList?.contains("heart")) return node;
      node = node.parentNode;
    }
    return node?.classList?.contains?.("heart") ? node : null;
  }

  const escapeHTML = (str) => String(str ?? "")
    .replace(/&/g,"&amp;")
    .replace(/</g,"&lt;")
    .replace(/>/g,"&gt;")
    .replace(/"/g,"&quot;")
    .replace(/'/g,"&#39;");

  function syncNavPosition(){
    const wrap = q(`#${WRAP_ID}`);
    if (!wrap) return;
    const container = q(".ins-container", wrap);
    const prev = q(".nav-btn.prev", wrap);
    const next = q(".nav-btn.next", wrap);
    if (!container || !prev || !next) return;

    const wrapRect = wrap.getBoundingClientRect();
    const contRect = container.getBoundingClientRect();

    let gutter = Math.max(0, (wrapRect.width - contRect.width) / 2);
    if (gutter < 1) {
      const layout = wrap.closest('.cx-page-layout, body');
      if (layout) {
        const layoutRect = layout.getBoundingClientRect();
        gutter = Math.max(0, (layoutRect.width - contRect.width) / 2);
      }
    }

    const viewport = q(".ins-container .viewport", wrap);
    if (viewport) {
      const vpRect = viewport.getBoundingClientRect();
      const center = vpRect.top + vpRect.height / 2 - wrapRect.top - prev.offsetHeight / 2;
      prev.style.top = `${center}px`;
      next.style.top = `${center}px`;
    } else {
      prev.style.top = '50%';
      next.style.top = '50%';
    }

    const arrowGap = 16;
    const prevWidth = prev.offsetWidth || parseFloat(getComputedStyle(prev).width) || 0;
    const nextWidth = next.offsetWidth || parseFloat(getComputedStyle(next).width) || 0;


    const prevLeft = Math.max(0, gutter - arrowGap - prevWidth);
    const nextRight = Math.max(0, gutter - arrowGap - nextWidth);

    prev.style.left = `${prevLeft}px`;
    prev.style.right = 'auto';
    next.style.right = `${nextRight}px`;
    next.style.left = 'auto';
  }

  // carouseli hero sonrasına
  function findInsertPoint() {
    const candidates = [
      "main .slick-slider",           
      "main .swiper, .hero, .banner", 
      "main",                        
      "#content", ".home", "body"
    ];
    for (const sel of candidates) {
      const el = q(sel);
      if (el) {
        
        if (sel.includes(".slick-slider") || sel.includes(".hero") || sel.includes(".banner")) {
          return el.parentElement || el;
        }
        return el;
      }
    }
    return document.body;
  }

  // stil ve html
  function buildCSS() {
    if (q(`#${STYLE_ID}`)) return;
    const css = `
    /* ===== Product Carousel (single-file injected) ===== */
    #${WRAP_ID}{ position:relative; --gap:16px; --col:4; --nav-size:38px; --nav-gap:18px; --card-max:420px; --card-padding:20px; --card-min-h:360px; margin:24px 0; width:100%; font-family:inherit; box-sizing:border-box; }
    #${WRAP_ID} .ins-container{ position:relative; }
    #${WRAP_ID} .hdr{ display:flex; align-items:center; justify-content:flex-start; margin:0 0 12px; }
    #${WRAP_ID} .ttl{ font-size:24px; font-weight:900; letter-spacing:.2px; line-height:1.25; color:#1f2937; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }

    #${WRAP_ID} .viewport{ position:relative; overflow:hidden; min-width:0; }
    #${WRAP_ID} .track{ display:flex; gap:var(--gap); scroll-behavior:smooth; overflow-x:auto; scrollbar-width:none; padding-bottom:6px; }
    #${WRAP_ID} .track::-webkit-scrollbar{ display:none; }

    #${WRAP_ID} .card{ --cell: calc((100% - (var(--gap) * (var(--col) - 1)))/var(--col)); flex:0 0 min(var(--card-max), var(--cell)); max-width:min(var(--card-max), var(--cell)); background:#fff; border:1px solid #f0f2f5; border-radius:10px; padding:var(--card-padding); position:relative; transition:border-color .2s ease; cursor:pointer; display:flex; flex-direction:column; min-height:var(--card-min-h); }
    #${WRAP_ID} .card:hover{ border-color:#94a3b8; }
    #${WRAP_ID} .img{ width:100%; aspect-ratio:1.2/1; object-fit:contain; margin-bottom:18px; }
    #${WRAP_ID} .name{ font-size:13px; font-weight:400; line-height:1.4; margin-top:6px; color:#1f2937; word-break:break-word; }
    #${WRAP_ID} .rating{ display:inline-flex; flex-wrap:wrap; align-items:center; column-gap:6px; row-gap:4px; margin-top:6px; font-size:0; color:#94a3b8; max-width:100%; align-self:flex-start; min-width:0; }
    #${WRAP_ID} .rating .stars{ display:inline-flex; flex-wrap:wrap; gap:2px; color:#fb923c; font-size:0; max-width:100%; justify-content:flex-start; min-width:0; }
    #${WRAP_ID} .rating .star{ font-size:15px; line-height:1; display:inline-block; }
    #${WRAP_ID} .rating .count{ display:inline-block; font-size:13px; color:#9ca3af; white-space:nowrap; }
    #${WRAP_ID} .price-block{ margin-top:auto; padding-top:16px; display:flex; flex-direction:column; gap:4px; padding-right:56px; }
    #${WRAP_ID} .price-meta{ display:flex; align-items:center; gap:12px; }
    #${WRAP_ID} .price-old{ color:#6b7280; font-size:16px; font-weight:600; }
    #${WRAP_ID} .price-new{ font-weight:800; font-size:22px; color:#078851; }
    #${WRAP_ID} .price-new.plain{ color:#1f2937; }
    #${WRAP_ID} .disc{ font-size:13px; font-weight:700; color:#fff; background:#078851; padding:3px 10px 4px; border-radius:999px; line-height:1; }
    #${WRAP_ID} .heart{ position:absolute; top:12px; right:12px; width:28px; height:28px; display:grid; place-items:center; cursor:pointer; }
    #${WRAP_ID} .heart svg{ width:20px; height:20px; fill:none; stroke:#98a3b7; stroke-width:1.8px; stroke-linecap:round; stroke-linejoin:round; transition:stroke .2s ease, fill .2s ease; }
    #${WRAP_ID} .heart:hover svg{ stroke:#fb923c; }
    #${WRAP_ID} .heart.is-fav svg{ fill:#fb923c; stroke:#fb923c; }

    #${WRAP_ID} .add-btn{ position:absolute; bottom:16px; right:16px; width:44px; height:44px; border-radius:50%; border:none; background:#fff; display:grid; place-items:center; box-shadow:0 4px 10px rgba(15,23,42,0.12); cursor:pointer; transition:background .15s ease, box-shadow .15s ease; }
    #${WRAP_ID} .add-btn::after{ content:""; position:absolute; inset:0; border-radius:50%; box-shadow:0 0 0 1px rgba(15,23,42,0.08) inset; pointer-events:none; transition:opacity .15s ease; }
    #${WRAP_ID} .add-btn svg{ width:18px; height:18px; stroke:#0B73CE; stroke-width:2.2; fill:none; transition:stroke .15s ease; }
    #${WRAP_ID} .add-btn:hover{ background:#0B73CE; box-shadow:0 6px 14px rgba(15,23,42,0.18); }
    #${WRAP_ID} .add-btn:hover::after{ opacity:0; }
    #${WRAP_ID} .add-btn:hover svg{ stroke:#fff; }
    #${WRAP_ID} .add-btn:active{ background:#0B73CE; box-shadow:0 4px 10px rgba(15,23,42,0.18); }
    #${WRAP_ID} .nav-btn{ position:absolute; width:var(--nav-size); height:var(--nav-size); border-radius:50%; border:none; background:#fff; display:grid; place-items:center; cursor:pointer; box-shadow:0 3px 6px rgba(15,23,42,0.08); transition:none; }
    #${WRAP_ID} .nav-btn.prev{ left:0; }
    #${WRAP_ID} .nav-btn.next{ right:0; }
    #${WRAP_ID} .nav-btn::after{ content:""; position:absolute; inset:0; border-radius:50%; box-shadow:0 0 0 1px rgba(17,24,39,0.04) inset; pointer-events:none; }
    #${WRAP_ID} .nav-btn svg{ width:16px; height:16px; fill:none; stroke:#0f172a; stroke-width:2; stroke-linecap:round; stroke-linejoin:round; }
    #${WRAP_ID} .nav-btn:disabled{ opacity:.35; cursor:not-allowed; box-shadow:none; }
    #${WRAP_ID} .nav-btn:not(:disabled):hover{ transform:none; box-shadow:0 3px 6px rgba(15,23,42,0.08); }

    /* Responsive columns */
    @media (max-width: 1199.98px){ #${WRAP_ID}{max-width:1100px;} #${WRAP_ID}{ --col:3; --card-max:360px; --card-padding:18px; --card-min-h:340px; } }
    @media (max-width: 991.98px){  #${WRAP_ID}{max-width:920px;}  #${WRAP_ID} {--col:2; --card-max:340px; --card-padding:18px; --card-min-h:320px; } }
    @media (max-width: 767.98px){  #${WRAP_ID}{max-width:680px;}  #${WRAP_ID} {--col:2; --card-max:300px; --card-padding:14px; --card-min-h:300px; } }
    @media (max-width: 575.98px){  #${WRAP_ID}{max-width:480px;}  #${WRAP_ID} {--col:2; --card-max:260px; --card-padding:12px; --card-min-h:280px; } #${WRAP_ID} .name{ font-size:12px; } #${WRAP_ID} .rating .star{ font-size:13px; } #${WRAP_ID} .rating .count{ font-size:12px; } #${WRAP_ID} .price-block{ padding-right:48px; } #${WRAP_ID} .add-btn{ width:40px; height:40px; bottom:12px; right:12px; } #${WRAP_ID} .add-btn svg{ width:16px; height:16px; } #${WRAP_ID} .price-old{ font-size:13px; } #${WRAP_ID} .price-new{ font-size:19px; } #${WRAP_ID} .disc{ font-size:11px; padding:2px 7px 3px; } }
    @media (max-width: 575.98px){
      #${WRAP_ID}{ --nav-size:0px; --nav-gap:0px; }
      #${WRAP_ID} .ttl{ font-size:22px; }
      #${WRAP_ID} .viewport{ padding:0; }
      #${WRAP_ID} .nav-btn{ display:none; }
    }
    @media (max-width: 480px){
      #${WRAP_ID} .ttl{ font-size:20px; }
      #${WRAP_ID} .name{ font-size:11px; }
      #${WRAP_ID} .rating .star{ font-size:12px; }
      #${WRAP_ID} .rating .count{ font-size:11px; }
    }
    `;
    const st = make("style"); st.id = STYLE_ID; st.textContent = css; document.head.appendChild(st);
  }

  function priceHTML(p){
    const price = Number(p.price);
    const original = Number(p.original_price);
    const hasOriginal = Number.isFinite(original) && original > 0;
    const hasDiscount = hasOriginal && Number.isFinite(price) && price < original;

    if (!hasDiscount) {
      return `
      <div class="price-block">
        <div class="price-new plain">${fmtTL(price)}</div>
      </div>
      `;
    }


    const discPct = Math.max(0, Math.round((1 - (price / original)) * 100));
    return `
      <div class="price-block">
        <div class="price-meta">
          <span class="price-old">${fmtTL(original)}</span>
          ${discPct > 0 ? `<span class="disc">%${discPct}</span>` : ""}
        </div>
        <div class="price-new">${fmtTL(price)}</div>
      </div>
    `;
  }

  function fmtTL(n){
    // fiyat formarı
    try {
      const num = Number(n);
      return `${new Intl.NumberFormat("tr-TR", { minimumFractionDigits:2, maximumFractionDigits:2 }).format(num)} TL`;
    } catch {
      const num = Number(n);
      return `${num.toFixed(2)} TL`;
    }
  }

  function buildHTML(products, favSet){
    if (q(`#${WRAP_ID}`)) return;

    const wrap = make("section"); wrap.id = WRAP_ID;
    const hdr = make("div","hdr", `<div class="ttl">${TITLE_TEXT}</div>`);
    const viewport = make("div","viewport");
    const track = make("div","track");
    const prevBtn = make("button","nav-btn prev", `<svg viewBox="0 0 24 24"><path d="M15 19l-7-7 7-7"/></svg>`);
    prevBtn.type = "button";
    prevBtn.setAttribute("aria-label","Geri");
    const nextBtn = make("button","nav-btn next", `<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>`);
    nextBtn.type = "button";
    nextBtn.setAttribute("aria-label","İleri");

    products.forEach(p=>{
      const title = escapeHTML(p.brand ? `${p.brand} - ${p.name}` : p.name);
      const card = make("article","card",
        `
        <div class="heart${favSet.has(p.id) ? " is-fav" : ""}" data-id="${p.id}" aria-label="Favori"></div>
        <img class="img" src="${p.image}" alt="${p.name}">
        <div class="name">${title}</div>
        <div class="rating">
          <span class="stars">${STARS_HTML}</span>
          <span class="count">(10)</span>
        </div>
        ${priceHTML(p)}
        <button class="add-btn" type="button" aria-label="Sepete ekle">
          <svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </button>
        `
      );
      // kalp
      const heart = make("div"); heart.innerHTML = `<svg viewBox="0 0 24 24"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`;
      heart.firstElementChild && card.querySelector(".heart").appendChild(heart.firstElementChild);
      const addBtnEl = card.querySelector(".add-btn");
      addBtnEl?.addEventListener("click",(e)=>{ e.stopPropagation(); });

      // url yönlendirmesi (favori ve sepete ekle butonu dışındaki alanlar)
      card.addEventListener("click", (e)=>{
        const withinHeart = findHeart(e.target, card);
        if (withinHeart) return;
        if (e.target.closest?.(".add-btn")) return;
        if (p.url && p.url !== "#") window.open(p.url, "_blank", "noopener");
      });

      track.appendChild(card);
    });


    viewport.appendChild(track);
    const container = make("div","container ins-container");
    container.appendChild(hdr);
    container.appendChild(viewport);
    wrap.appendChild(container);
    wrap.appendChild(prevBtn);
    wrap.appendChild(nextBtn);
    syncNavPosition();
    requestAnimationFrame(syncNavPosition);

    const mount = findInsertPoint();
    // heronun arkasına
    if (mount && mount.firstElementChild && (mount.classList.contains("slick-slider") || /hero|banner|swiper/.test(mount.firstElementChild?.className || ""))) {
      mount.parentElement?.insertBefore(wrap, mount.nextSibling);
    } else {
      mount.appendChild(wrap);
    }
  }

  // kullanıcı etkileşimleri 
  function setEvents(){
    const wrap = q(`#${WRAP_ID}`); if (!wrap) return;
    if (wrap.dataset.bound === "1") return;
    wrap.dataset.bound = "1";
    const track = q(".track", wrap);
    const prev = q(".nav-btn.prev", wrap);
    const next = q(".nav-btn.next", wrap);

    const getGap = ()=>{
      const style = getComputedStyle(track);
      return parseFloat(style.gap || style.columnGap || "0") || 0;
    };

    const calcStep = ()=>{
      const firstCard = track.querySelector(".card");
      if (!firstCard) return track.clientWidth;
      const rect = firstCard.getBoundingClientRect();
      return rect.width + getGap();
    };

    let step = calcStep();
    const maxScroll = ()=>Math.max(0, track.scrollWidth - track.clientWidth);

    const snapScroll = ()=>{
      if (!step) return;
      const current = track.scrollLeft;
      let targetIndex = Math.round(current / step);
      const maxIdx = Math.floor(maxScroll() / step);
      if (targetIndex < 0) targetIndex = 0;
      if (targetIndex > maxIdx) targetIndex = maxIdx;
      const target = targetIndex * step;
      track.scrollTo({ left: target, behavior: "smooth" });
    };

    const syncDisabled = () => {
      const limit = Math.max(0, maxScroll() - 2);
      prev.disabled = track.scrollLeft <= 0;
      next.disabled = track.scrollLeft >= limit;
    };
    const scrollPrev = ()=>{ track.scrollBy({left: -step, behavior:"smooth"}); setTimeout(syncDisabled, 250); };
    const scrollNext = ()=>{ track.scrollBy({left:  step, behavior:"smooth"}); setTimeout(syncDisabled, 250); };
    prev.addEventListener("click", scrollPrev);
    next.addEventListener("click", scrollNext);
    track.addEventListener("scroll", syncDisabled);
    syncDisabled();

    const applyResize = ()=>{
      step = calcStep();
      syncNavPosition();
      snapScroll();
      syncDisabled();
    };
    let resizeTimer;
    window.addEventListener("resize", ()=>{
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(applyResize, 150);
    });

    // favori ekleme 
    const favSet = getFavorites();
    wrap.addEventListener("click", (e)=>{
      const btn = findHeart(e.target, wrap);
      if (!btn) return;
      const id = btn.getAttribute("data-id");
      if (!id) return;
      if (btn.classList.toggle("is-fav")) favSet.add(id); else favSet.delete(id);
      setFavorites(favSet);
      e.stopPropagation();
    });

    // mobilde swipe davranışı 
    let startX=0, startScroll=0, isDown=false, moved=false;
    track.addEventListener("pointerdown",(e)=>{
      if (findHeart(e.target, wrap)) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      isDown=true; moved=false; startX=e.clientX; startScroll=track.scrollLeft;
    });
    track.addEventListener("pointermove",(e)=>{
      if(!isDown) return;
      const dx=e.clientX-startX;
      if (!moved && Math.abs(dx) > 2) moved = true;
      if (moved) e.preventDefault();
      track.scrollLeft = startScroll - dx;
    });
    track.addEventListener("pointerup",()=>{ if(!isDown) return; isDown=false; if(moved) snapScroll(); moved=false; });
    track.addEventListener("pointercancel",()=>{ if(!isDown) return; isDown=false; if(moved) snapScroll(); moved=false; });

    let wheelTimeout;
    track.addEventListener("wheel",()=>{
      clearTimeout(wheelTimeout);
      wheelTimeout = setTimeout(()=>{ snapScroll(); }, 120);
    }, { passive:true });

    applyResize();
  }

  (async function init(){
    try{
      buildCSS();
      const products = await getProducts();
      const favs = getFavorites();
      buildHTML(products, favs);
      setEvents();
      console.log("[carousel] ready");
    }catch(err){
      console.error("[carousel] error:", err);
    }
  })();
})();

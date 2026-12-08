/*! ShopMy storefront embed. Renders a products file into a self-contained grid. */
(function () {
  "use strict";

  var CSS = [
    ":host{display:block;container-type:inline-size;font-family:inherit}",
    "*{box-sizing:border-box}",
    "[hidden]{display:none!important}",
    ".sf{--a:#b4532a;--on-a:#fff;--r:14px;color:var(--fg);font-size:15px;line-height:1.35;text-align:left}",
    ".sf[data-theme=light]{--fg:#1d1a17;--mut:#6f6a64;--card:#fff;--line:rgba(0,0,0,.1)}",
    ".sf[data-theme=dark]{--fg:#f4f1ec;--mut:#aaa49c;--card:#1c1b1a;--line:rgba(255,255,255,.14)}",
    ".filters{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin:0 0 18px}",
    ".filters button{font:inherit;font-size:.87em;line-height:1;padding:.6em 1.05em;border-radius:999px;border:1px solid var(--line);background:transparent;color:var(--fg);cursor:pointer}",
    ".filters button:hover{border-color:var(--a)}",
    ".filters button[aria-pressed=true]{background:var(--a);border-color:var(--a);color:var(--on-a)}",
    ".filters button:focus-visible,.card:focus-visible{outline:2px solid var(--a);outline-offset:2px}",
    ".grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}",
    "@container (min-width:560px){.grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}}",
    "@container (min-width:860px){.grid{grid-template-columns:repeat(4,minmax(0,1fr))}}",
    ".card{display:flex;flex-direction:column;background:var(--card);border:1px solid var(--line);border-radius:var(--r);overflow:hidden;color:inherit;text-decoration:none;transition:transform .18s ease,box-shadow .18s ease}",
    ".card:hover{transform:translateY(-2px);box-shadow:0 12px 26px -16px rgba(0,0,0,.5)}",
    ".pic{aspect-ratio:1/1;background:#fff;display:flex;align-items:center;justify-content:center;overflow:hidden}",
    ".pic img{width:100%;height:100%;object-fit:contain;padding:8%}",
    ".pic span{font-size:2.6em;font-weight:600;color:#cfc9c1}",
    ".body{display:flex;flex-direction:column;gap:4px;flex:1;padding:12px 12px 14px}",
    ".brand{font-size:.72em;font-weight:700;letter-spacing:.09em;text-transform:uppercase}",
    ".title{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;line-clamp:3;overflow:hidden}",
    ".shop{font-size:.82em;color:var(--mut)}",
    ".cta{margin-top:auto;padding-top:10px}",
    ".cta span{display:block;text-align:center;background:var(--a);color:var(--on-a);border-radius:calc(var(--r)*.6);padding:.6em;font-size:.9em;font-weight:600}",
    ".msg{margin:0;padding:24px;text-align:center;color:var(--mut)}",
    "@media (prefers-reduced-motion:reduce){.card{transition:none}.card:hover{transform:none}}",
  ].join("");

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function webUrl(value) {
    try {
      var url = new URL(String(value || ""), document.baseURI);
      return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
    } catch (error) {
      return "";
    }
  }

  function text(value) {
    return typeof value === "string" ? value.trim() : "";
  }

  // Dark text on light accents, white on dark ones.
  function textOn(hex) {
    var h = hex.slice(1);
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var r = parseInt(h.slice(0, 2), 16);
    var g = parseInt(h.slice(2, 4), 16);
    var b = parseInt(h.slice(4, 6), 16);
    return (r * 299 + g * 587 + b * 114) / 1000 > 165 ? "#1d1a17" : "#fff";
  }

  // "e.l.f. Lip Exfoliator" under an "e.l.f." brand line reads better as "Lip Exfoliator".
  function withoutBrand(title, brand) {
    if (brand && title.toLowerCase().indexOf(brand.toLowerCase() + " ") === 0) {
      var rest = title.slice(brand.length).replace(/^[\s\-–—:|]+/, "");
      if (rest) return rest;
    }
    return title;
  }

  // Carrd sets its fonts on each text element, not on the page, so inheriting is not
  // enough: use the font that most of the page's own text is written in.
  function pageFont(host) {
    var totals = {};
    var best = "";
    try {
      // Text nobody styled (hidden helper text, for example) is in the browser's own
      // default font, which is never the site's chosen one, so it does not count.
      var probe = document.createElement("span");
      probe.style.fontFamily = "initial";
      document.body.appendChild(probe);
      var unstyled = getComputedStyle(probe).fontFamily;
      document.body.removeChild(probe);
      var nodes = document.querySelectorAll("p,h1,h2,h3,h4,li,blockquote,a,span");
      var count = Math.min(nodes.length, 400);
      for (var i = 0; i < count; i++) {
        var node = nodes[i];
        if (host.contains(node)) continue;
        var length = 0;
        for (var child = node.firstChild; child; child = child.nextSibling) {
          if (child.nodeType === 3) length += child.nodeValue.trim().length;
        }
        if (!length) continue;
        var family = getComputedStyle(node).fontFamily;
        if (!family || family === unstyled) continue;
        totals[family] = (totals[family] || 0) + length;
        if (!best || totals[family] > totals[best]) best = family;
      }
    } catch (error) {
      return "";
    }
    return best;
  }

  function shell(host, options) {
    var root = host.shadowRoot || host.attachShadow({ mode: "open" });
    while (root.firstChild) root.removeChild(root.firstChild);
    root.appendChild(el("style", "", CSS));
    var wrap = el("div", "sf");
    wrap.setAttribute("data-theme", options.theme === "dark" ? "dark" : "light");
    if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(options.accent || "")) {
      wrap.style.setProperty("--a", options.accent);
      wrap.style.setProperty("--on-a", textOn(options.accent));
    }
    var font = pageFont(host);
    if (font) wrap.style.fontFamily = font;
    var radius = Number(options.radius);
    if (options.radius !== "" && options.radius != null && isFinite(radius)) {
      wrap.style.setProperty("--r", Math.max(0, Math.min(28, radius)) + "px");
    }
    root.appendChild(wrap);
    return wrap;
  }

  function message(host, options, words) {
    shell(host, options).appendChild(el("p", "msg", words));
  }

  function card(product) {
    var href = webUrl(product.url);
    var title = text(product.title);
    if (!href || !title) return null;
    var brand = text(product.brand);
    var shop = text(product.shop);

    var link = el("a", "card");
    link.href = href;
    link.target = "_blank";
    link.rel = "noopener sponsored";

    var pic = el("div", "pic");
    var placeholder = el("span", "", (brand || title).charAt(0).toUpperCase());
    placeholder.setAttribute("aria-hidden", "true");
    var src = webUrl(product.image);
    if (src) {
      var img = el("img");
      img.alt = "";
      img.loading = "lazy";
      img.decoding = "async";
      img.referrerPolicy = "no-referrer";
      img.onerror = function () {
        pic.replaceChild(placeholder, img);
      };
      img.src = src;
      pic.appendChild(img);
    } else {
      pic.appendChild(placeholder);
    }
    link.appendChild(pic);

    var body = el("div", "body");
    if (brand) body.appendChild(el("div", "brand", brand));
    body.appendChild(el("div", "title", withoutBrand(title, brand)));
    if (shop) body.appendChild(el("div", "shop", "at " + shop));
    var cta = el("div", "cta");
    cta.appendChild(el("span", "", "Shop"));
    body.appendChild(cta);
    link.appendChild(body);
    return link;
  }

  function render(host, data, options) {
    options = options || {};
    var products = data && Array.isArray(data.products) ? data.products : [];
    var cards = [];
    products.forEach(function (product) {
      if (!product || typeof product !== "object") return;
      var node = card(product);
      if (node) cards.push({ node: node, category: text(product.category) });
    });
    if (!cards.length) {
      message(host, options, "No products to show yet.");
      return;
    }

    var wrap = shell(host, options);
    var listed = data && Array.isArray(data.categories) ? data.categories.map(text) : [];
    var categories = [];
    listed
      .concat(
        cards.map(function (entry) {
          return entry.category;
        }),
      )
      .forEach(function (name) {
        var used = cards.some(function (entry) {
          return entry.category === name;
        });
        if (name && used && categories.indexOf(name) === -1) categories.push(name);
      });

    var grid = el("div", "grid");
    cards.forEach(function (entry) {
      grid.appendChild(entry.node);
    });

    if (categories.length > 1) {
      var bar = el("div", "filters");
      bar.setAttribute("role", "group");
      bar.setAttribute("aria-label", "Filter products by category");
      var buttons = [];
      var choose = function (name) {
        buttons.forEach(function (button) {
          button.node.setAttribute("aria-pressed", String(button.name === name));
        });
        cards.forEach(function (entry) {
          entry.node.hidden = name !== "" && entry.category !== name;
        });
      };
      [""].concat(categories).forEach(function (name) {
        var button = el("button", "", name || "All");
        button.type = "button";
        button.addEventListener("click", function () {
          choose(name);
        });
        buttons.push({ node: button, name: name });
        bar.appendChild(button);
      });
      choose("");
      wrap.appendChild(bar);
    }
    wrap.appendChild(grid);
  }

  function mount(host) {
    if (host.__shopmyStorefront) return;
    host.__shopmyStorefront = true;
    var options = {
      accent: host.getAttribute("data-accent") || "",
      theme: host.getAttribute("data-theme") || "light",
      radius: host.getAttribute("data-radius"),
    };
    var source = webUrl(host.getAttribute("data-products"));
    if (!source) {
      message(host, options, "The storefront has no products file address yet.");
      return;
    }
    fetch(source, { credentials: "omit" })
      .then(function (response) {
        if (!response.ok) throw new Error("HTTP " + response.status);
        return response.json();
      })
      .then(function (data) {
        render(host, data, options);
      })
      .catch(function () {
        message(host, options, "The products couldn't be loaded right now. Please try again later.");
      });
  }

  function init() {
    var hosts = document.querySelectorAll("#shopmy-storefront,[data-shopmy-storefront]");
    Array.prototype.forEach.call(hosts, mount);
  }

  window.ShopMyStorefront = { render: render, mount: mount, init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

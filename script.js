/* ==========================================================================
   Suliko Belucci — интерактив лендинга
   1. Шапка, прогресс прокрутки, кнопка «вверх»
   2. Появление блоков при прокрутке
   3. Мобильное меню
   4. Слайдер первого экрана
   5. Подсветка, следующая за курсором
   6. Меню: вкладки разделов и ассортимент с ценами
   7. Всплывающая галерея (лайтбокс)
   8. Форма бронирования
   9. Уведомление о куки
   ========================================================================== */

(function () {
  "use strict";

  var prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* ---------------------------------------------- ленивая загрузка фото --- */

  var lazyObserver = null;

  function loadLazyImage(img) {
    var src = img.getAttribute("data-src");
    if (!src) return;
    img.src = src;
    img.removeAttribute("data-src");
  }

  function initLazyImages(scope) {
    var imgs = $$("img.js-lazy[data-src]", scope || document);
    if (!imgs.length) return;

    if (!("IntersectionObserver" in window)) {
      imgs.forEach(loadLazyImage);
      return;
    }

    if (!lazyObserver) {
      lazyObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          lazyObserver.unobserve(entry.target);
          loadLazyImage(entry.target);
        });
      }, { rootMargin: "300px 0px" });
    }

    imgs.forEach(function (img) { lazyObserver.observe(img); });
  }

  initLazyImages();

  // страница всегда открывается с самого верха (кроме перехода по якорю #...)
  if ("scrollRestoration" in window.history) {
    try { window.history.scrollRestoration = "manual"; } catch (e) { /* старый браузер */ }
  }
  if (!window.location.hash) {
    window.scrollTo(0, 0);
    window.addEventListener("load", function () { window.scrollTo(0, 0); });
  }

  /* ------------------------------------------------- 1. шапка и прогресс --- */

  var header = $("#header");
  var progress = $("#progress");
  var toTop = $("#toTop");

  function onScroll() {
    var y = window.pageYOffset || document.documentElement.scrollTop;
    if (header) header.classList.toggle("is-scrolled", y > 20);

    if (progress) {
      var docH = document.documentElement.scrollHeight - window.innerHeight;
      var ratio = docH > 0 ? Math.min(y / docH, 1) : 0;
      progress.style.transform = "scaleX(" + ratio + ")";
    }

    if (toTop) toTop.hidden = y < 720;
  }

  var ticking = false;
  window.addEventListener("scroll", function () {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () {
      onScroll();
      ticking = false;
    });
  }, { passive: true });

  onScroll();

  if (toTop) {
    toTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: prefersReduced ? "auto" : "smooth" });
    });
  }

  /* --------------------------------------- 2. появление блоков при скролле --- */

  var revealItems = $$(".reveal");

  if (revealItems.length) {
    // задержка по порядку внутри группы — эффект «лесенки»
    revealItems.forEach(function (el) {
      var siblings = el.parentElement ? $$(".reveal", el.parentElement) : [];
      var index = siblings.indexOf(el);
      if (index > 0) el.style.setProperty("--delay", Math.min(index * 70, 280) + "ms");
    });

    if ("IntersectionObserver" in window && !prefersReduced) {
      var revealObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        });
      }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });

      revealItems.forEach(function (el) { revealObserver.observe(el); });
    } else {
      revealItems.forEach(function (el) { el.classList.add("is-visible"); });
    }
  }

  /* ------------------------------------------------- 3. мобильное меню --- */

  var burger = $("#burger");
  var drawer = $("#drawer");
  var drawerClose = $("#drawerClose");
  var lastFocused = null;

  function trapFocus(container, event) {
    var focusable = $$('a[href], button:not([disabled]), input, select, textarea', container)
      .filter(function (el) { return el.offsetParent !== null; });
    if (!focusable.length) return;

    var first = focusable[0];
    var last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function openDrawer() {
    if (!drawer || !burger) return;
    lastFocused = document.activeElement;
    drawer.hidden = false;
    window.requestAnimationFrame(function () { drawer.classList.add("is-open"); });
    burger.classList.add("is-open");
    burger.setAttribute("aria-expanded", "true");
    burger.setAttribute("aria-label", "Закрыть меню");
    drawer.setAttribute("aria-hidden", "false");
    document.body.classList.add("is-locked");

    var firstLink = $(".drawer__nav a", drawer);
    if (firstLink) window.setTimeout(function () { firstLink.focus(); }, 120);
  }

  function closeDrawer() {
    if (!drawer || !burger) return;
    drawer.classList.remove("is-open");
    drawer.setAttribute("aria-hidden", "true");
    burger.classList.remove("is-open");
    burger.setAttribute("aria-expanded", "false");
    burger.setAttribute("aria-label", "Открыть меню");
    document.body.classList.remove("is-locked");

    window.setTimeout(function () { drawer.hidden = true; }, 460);

    if (lastFocused && typeof lastFocused.focus === "function") lastFocused.focus();
  }

  if (burger) {
    burger.addEventListener("click", function () {
      var isOpen = burger.getAttribute("aria-expanded") === "true";
      if (isOpen) { closeDrawer(); } else { openDrawer(); }
    });
  }

  if (drawerClose) drawerClose.addEventListener("click", closeDrawer);

  if (drawer) {
    $$(".drawer__nav a", drawer).forEach(function (link) {
      link.addEventListener("click", closeDrawer);
    });

    drawer.addEventListener("keydown", function (event) {
      if (event.key === "Tab") trapFocus(drawer, event);
    });
  }

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && drawer && !drawer.hidden) closeDrawer();
  });

  window.addEventListener("resize", function () {
    if (window.innerWidth > 1080 && drawer && !drawer.hidden) closeDrawer();
  });

  /* -------------------------------------------- 4. слайдер первого экрана --- */

  var slides = $$(".hero__slide");
  var dots = $$(".hero__dot-btn");
  var slideIndex = 0;
  var slideTimer = null;

  // фоновые слайды 2–3 грузим после первой отрисовки, чтобы не тормозить первый экран
  var deferredSlides = $$(".hero__slide[data-bg]");

  function loadDeferredSlides() {
    deferredSlides.forEach(function (slide) {
      var src = slide.getAttribute("data-bg");
      if (src) slide.style.backgroundImage = "url('" + src + "')";
    });
  }

  if (deferredSlides.length) {
    if (document.readyState === "complete") {
      window.setTimeout(loadDeferredSlides, 400);
    } else {
      window.addEventListener("load", function () { window.setTimeout(loadDeferredSlides, 400); });
    }
  }

  function showSlide(next) {
    if (!slides.length) return;
    slideIndex = (next + slides.length) % slides.length;

    slides.forEach(function (slide, i) {
      slide.classList.toggle("is-active", i === slideIndex);
    });
    dots.forEach(function (dot, i) {
      dot.classList.toggle("is-active", i === slideIndex);
      dot.setAttribute("aria-selected", i === slideIndex ? "true" : "false");
    });
  }

  function startSlider() {
    if (prefersReduced || slides.length < 2) return;
    stopSlider();
    slideTimer = window.setInterval(function () {
      if (document.hidden) return;
      showSlide(slideIndex + 1);
    }, 6500);
  }

  function stopSlider() {
    if (slideTimer) { window.clearInterval(slideTimer); slideTimer = null; }
  }

  dots.forEach(function (dot) {
    dot.addEventListener("click", function () {
      showSlide(Number(dot.getAttribute("data-slide")) || 0);
      startSlider();
    });
  });

  startSlider();

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) { stopSlider(); } else { startSlider(); }
  });

  /* ------------------------------------ 5. подсветка за курсором в шапке --- */

  var hero = $(".hero");
  var heroGlow = $("#heroGlow");

  if (hero && heroGlow && finePointer && !prefersReduced) {
    hero.addEventListener("pointermove", function (event) {
      var rect = hero.getBoundingClientRect();
      var x = ((event.clientX - rect.left) / rect.width) * 100;
      var y = ((event.clientY - rect.top) / rect.height) * 100;
      heroGlow.style.setProperty("--gx", x + "%");
      heroGlow.style.setProperty("--gy", y + "%");
      hero.classList.add("has-pointer");
    });

    hero.addEventListener("pointerleave", function () {
      hero.classList.remove("has-pointer");
    });
  }

  /* -------------------------------------------------------------- 6. меню --- */

  var MENU = window.SULIKO_MENU;
  var menuTabs = $("#menuTabs");
  var menuPanel = $("#menuPanel");
  var menuActive = null;
  var menuSub = {};
  var menuTimer = null;

  function plural(n, one, few, many) {
    var n10 = n % 10;
    var n100 = n % 100;
    if (n10 === 1 && n100 !== 11) return one;
    if (n10 >= 2 && n10 <= 4 && (n100 < 10 || n100 >= 20)) return few;
    return many;
  }

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function num(value) {
    return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0");
  }

  function money(value) {
    return num(value) + "\u00a0₽";
  }

  function priceText(it) {
    // две цены — например, бутылка / бокал: «3 950 / 790 ₽»
    if (it.p2) return num(it.p) + " / " + num(it.p2) + "\u00a0₽";
    return money(it.p);
  }

  function menuMedia(sec) {
    return '<figure class="menu__media js-lb" data-src="' + esc(sec.image) + '" data-title="' + esc(sec.title) + '" data-caption="' + esc(sec.lead || "") + '">' +
      '<img class="js-lazy" data-src="' + esc(sec.image) + '" alt="' + esc(sec.title) + ' — фотография раздела" decoding="async">' +
      '<button class="menu__media-hit" type="button" aria-label="Открыть фотографию: ' + esc(sec.title) + '"></button>' +
      "</figure>";
  }

  function menuItem(it, i, withPhotoSlots) {
    var descr = it.d ? '<p class="menu-item__descr" title="' + esc(it.d) + '">' + esc(it.d) + "</p>" : "";
    var price = it.p ? '<span class="menu-item__price">' + priceText(it) + "</span>" : "";

    var thumb = "";
    if (it.img) {
      thumb = '<button class="menu-item__thumb js-lb" type="button" aria-label="Открыть фото: ' + esc(it.n) + '" data-src="' + esc(it.full || it.img) + '" data-title="' + esc(it.n) + '" data-caption="' + esc(it.d || "") + '">' +
        '<img class="js-lazy" data-src="' + esc(it.img) + '" alt="' + esc(it.n) + '" decoding="async">' +
        "</button>";
    } else if (withPhotoSlots) {
      thumb = '<span class="menu-item__thumb menu-item__thumb--empty" aria-hidden="true"></span>';
    }

    return '<li class="menu-item' + (thumb ? " menu-item--photo" : "") + '" style="--i:' + Math.min(i * 22, 420) + 'ms">' +
      thumb +
      '<div class="menu-item__body">' +
        '<div class="menu-item__head">' +
          '<span class="menu-item__name">' + esc(it.n) + "</span>" +
          '<span class="menu-item__line" aria-hidden="true"></span>' +
          price +
        "</div>" + descr +
      "</div></li>";
  }

  function panelList(sec, slug) {
    var groups = Array.isArray(sec.groups) ? sec.groups : null;
    var all = groups
      ? groups.reduce(function (acc, g) { return acc.concat(g.items); }, [])
      : sec.items;
    var hasPhotos = all.some(function (it) { return Boolean(it.img); });

    // подразделы (бар): «Вино», «Крепкий алкоголь», «Пиво», «Напитки», «Коктейли»
    var shown = groups;
    var subsHtml = "";
    if (groups && Array.isArray(sec.subs) && sec.subs.length) {
      var saved = menuSub[slug];
      var valid = sec.subs.some(function (s) { return s.k === saved; });
      var subKey = valid ? saved : sec.subs[0].k;

      shown = groups.filter(function (g) { return !g.s || g.s === subKey; });

      subsHtml = '<div class="menu__subs" role="tablist" aria-label="Подразделы: ' + esc(sec.title) + '">' +
        sec.subs.map(function (s) {
          var on = s.k === subKey;
          return '<button class="menu__subtab" type="button" role="tab" data-sub="' + esc(s.k) +
            '" aria-selected="' + (on ? "true" : "false") + '" tabindex="' + (on ? "0" : "-1") + '">' +
            esc(s.t) + "</button>";
        }).join("") +
      "</div>";
    }

    var count = groups
      ? (shown || groups).reduce(function (n, g) { return n + g.items.length; }, 0)
      : all.length;

    var body = "";
    if (groups) {
      var index = 0;
      body = (shown || groups).map(function (g) {
        var rows = g.items.map(function (it) {
          return menuItem(it, index++, hasPhotos);
        }).join("");
        return '<div class="menu-group">' +
          '<h4 class="menu-group__title">' +
            '<span class="menu-group__name">' + esc(g.t) + "</span>" +
            (g.note ? '<span class="menu-group__note">' + esc(g.note) + "</span>" : "") +
          "</h4>" +
          '<ul class="menu__list">' + rows + "</ul>" +
        "</div>";
      }).join("");
    } else {
      body = '<ul class="menu__list">' + sec.items.map(function (it, i) {
        return menuItem(it, i, hasPhotos);
      }).join("") + "</ul>";
    }

    return '<div class="menu__layout">' + menuMedia(sec) +
      '<div class="menu__body">' +
        '<h3 class="menu__title">' + esc(sec.title) + "</h3>" +
        (sec.lead ? '<p class="menu__lead">' + esc(sec.lead) + "</p>" : "") +
        '<p class="menu__count">' + count + " " + plural(count, "позиция", "позиции", "позиций") + "</p>" +
        subsHtml +
        body +
      "</div></div>";
  }

  function panelPhotos(sec) {
    var photos = sec.photos.map(function (ph) {
      return '<figure class="menu__photo js-lb" data-src="' + esc(ph.src) + '" data-title="Бар" data-caption="' + esc(ph.cap) + '">' +
        '<img class="js-lazy" data-src="' + esc(ph.src) + '" alt="' + esc(ph.cap) + '" decoding="async">' +
        '<button class="menu__photo-hit" type="button" aria-label="Открыть: ' + esc(ph.cap) + '"></button>' +
        '<figcaption class="menu__photo-cap">' + esc(ph.cap) + "</figcaption>" +
        "</figure>";
    }).join("");

    var pages = sec.photos.length;
    return '<div class="menu__layout">' + menuMedia(sec) +
      '<div class="menu__body">' +
        '<h3 class="menu__title">' + esc(sec.title) + "</h3>" +
        '<p class="menu__lead">' + esc(sec.lead) + "</p>" +
        '<p class="menu__count">' + pages + " " + plural(pages, "страница", "страницы", "страниц") + " барной карты</p>" +
        '<div class="menu__photos">' + photos + "</div>" +
      "</div></div>";
  }

  function panelLunch(sec) {
    var offers = sec.offers.map(function (o) {
      return '<div class="menu__offer">' +
        '<p class="menu__offer-t">' + esc(o.t) + "</p>" +
        '<p class="menu__offer-d">' + esc(o.d) + "</p>" +
        '<p class="menu__offer-p">' + money(o.p) + "</p>" +
        "</div>";
    }).join("");

    var days = sec.days.map(function (d) {
      return '<div class="menu__day">' +
        '<p class="menu__day-name">' + esc(d.day) + "</p>" +
        '<ul class="menu__day-dishes">' + d.dishes.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" +
        "</div>";
    }).join("");

    return '<div class="menu__layout">' + menuMedia(sec) +
      '<div class="menu__body">' +
        '<h3 class="menu__title">' + esc(sec.title) + "</h3>" +
        '<p class="menu__lead">' + esc(sec.lead) + "</p>" +
        '<p class="menu__note">' + esc(sec.note) + "</p>" +
        '<div class="menu__offers">' + offers + "</div>" +
        '<p class="menu__includes">' + esc(sec.includes) + "</p>" +
        '<p class="menu__count">Меню ланчей по дням недели</p>' +
        '<div class="menu__days">' + days + "</div>" +
      "</div></div>";
  }

  function menuRender(slug) {
    var sec = MENU.sections[slug];
    if (!sec) return "";
    if (sec.type === "photos") return panelPhotos(sec);
    if (sec.type === "lunch") return panelLunch(sec);
    return panelList(sec, slug);
  }

  function menuSetActive(slug, animate) {
    if (!MENU.sections[slug] || slug === menuActive) return;
    menuActive = slug;

    $$(".menu__tab", menuTabs).forEach(function (tab) {
      var on = tab.getAttribute("data-cat") === slug;
      tab.setAttribute("aria-selected", on ? "true" : "false");
      tab.tabIndex = on ? 0 : -1;

      // прокручиваем только саму полосу вкладок по горизонтали — страницу не двигаем
      if (on && menuTabs.scrollWidth > menuTabs.clientWidth + 1) {
        var tabRect = tab.getBoundingClientRect();
        var stripRect = menuTabs.getBoundingClientRect();
        var delta = (tabRect.left + tabRect.width / 2) - (stripRect.left + stripRect.width / 2);
        menuTabs.scrollTo({
          left: Math.max(0, menuTabs.scrollLeft + delta),
          behavior: prefersReduced || !animate ? "auto" : "smooth"
        });
      }
    });

    menuPanel.setAttribute("aria-labelledby", "tab-" + slug);
    menuPaint(slug, animate);
  }

  function menuPaint(slug, animate, focusSub) {
    var html = menuRender(slug);

    function apply() {
      menuPanel.innerHTML = html;
      initLazyImages(menuPanel);
      if (focusSub) {
        var active = $('.menu__subtab[aria-selected="true"]', menuPanel);
        if (active) active.focus();
      }
    }

    if (!animate || prefersReduced) {
      apply();
      return;
    }

    window.clearTimeout(menuTimer);
    menuPanel.classList.add("is-leaving");
    menuTimer = window.setTimeout(function () {
      apply();
      menuPanel.classList.remove("is-leaving");
      menuPanel.classList.add("is-entering");
      window.requestAnimationFrame(function () {
        window.requestAnimationFrame(function () {
          menuPanel.classList.remove("is-entering");
        });
      });
    }, 170);
  }

  if (MENU && MENU.sections && menuTabs && menuPanel) {
    menuTabs.innerHTML = MENU.order.map(function (slug) {
      var sec = MENU.sections[slug];
      return '<button class="menu__tab" type="button" role="tab" data-cat="' + slug + '" id="tab-' + slug +
        '" aria-controls="menuPanel" aria-selected="false" tabindex="-1">' + esc(sec.short) + "</button>";
    }).join("");

    menuTabs.addEventListener("click", function (event) {
      var tab = event.target.closest ? event.target.closest(".menu__tab") : null;
      if (!tab) return;
      menuSetActive(tab.getAttribute("data-cat"), true);
    });

    menuTabs.addEventListener("keydown", function (event) {
      var tabs = $$(".menu__tab", menuTabs);
      var current = tabs.indexOf(document.activeElement);
      if (current < 0) return;

      var next = null;
      if (event.key === "ArrowRight") next = (current + 1) % tabs.length;
      else if (event.key === "ArrowLeft") next = (current - 1 + tabs.length) % tabs.length;
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = tabs.length - 1;
      if (next === null) return;

      event.preventDefault();
      tabs[next].focus();
      menuSetActive(tabs[next].getAttribute("data-cat"), true);
    });

    menuPanel.addEventListener("click", function (event) {
      var btn = event.target.closest ? event.target.closest(".menu__subtab") : null;
      if (!btn || !menuActive) return;
      var key = btn.getAttribute("data-sub");
      if (!key || menuSub[menuActive] === key) return;
      menuSub[menuActive] = key;
      menuPaint(menuActive, true);
    });

    menuPanel.addEventListener("keydown", function (event) {
      var btn = event.target.closest ? event.target.closest(".menu__subtab") : null;
      if (!btn) return;

      var subs = $$(".menu__subtab", menuPanel);
      var i = subs.indexOf(btn);
      if (i < 0) return;

      var next = null;
      if (event.key === "ArrowRight") next = (i + 1) % subs.length;
      else if (event.key === "ArrowLeft") next = (i - 1 + subs.length) % subs.length;
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = subs.length - 1;
      if (next === null) return;

      event.preventDefault();
      menuSub[menuActive] = subs[next].getAttribute("data-sub");
      menuPaint(menuActive, true, true);
    });

    var lunchOpen = $("#lunchOpen");
    if (lunchOpen) {
      lunchOpen.addEventListener("click", function () {
        menuSetActive("bl", true);
        var anchor = $("#lunch");
        if (anchor && anchor.scrollIntoView) {
          anchor.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth", block: "start" });
        }
      });
    }

    menuSetActive(location.hash === "#lunch" ? "bl" : "coldeat", false);

    window.addEventListener("hashchange", function () {
      if (location.hash === "#lunch") menuSetActive("bl", true);
    });
  }

  /* --------------------------------------------------------- 7. лайтбокс --- */

  var lb = $("#lightbox");
  var lbImg = $("#lbImg");
  var lbTitle = $("#lbTitle");
  var lbText = $("#lbText");
  var lbCounter = $("#lbCounter");
  var lbItems = [];
  var lbIndex = 0;
  var lbLastFocused = null;
  var touchStartX = null;

  function lbData(index) {
    var el = lbItems[index];
    if (!el) return null;
    var img = $("img", el);
    return {
      src: el.getAttribute("data-src") || (img ? img.getAttribute("src") : ""),
      title: el.getAttribute("data-title") || "",
      caption: el.getAttribute("data-caption") || "",
      alt: img ? img.getAttribute("alt") || "" : ""
    };
  }

  function lbRender() {
    var data = lbData(lbIndex);
    if (!data) return;

    lbImg.src = data.src;
    lbImg.alt = data.alt;
    lbTitle.textContent = data.title;
    lbText.textContent = data.caption;
    lbTitle.hidden = !data.title;
    lbText.hidden = !data.caption;
    lbCounter.textContent = (lbIndex + 1) + " / " + lbItems.length;

    [lbIndex - 1, lbIndex + 1].forEach(function (offset) {
      var next = lbData((offset + lbItems.length) % lbItems.length);
      if (next && next.src) { var preload = new Image(); preload.src = next.src; }
    });
  }

  function lbOpen(index, trigger) {
    if (!lb || !lbItems.length) return;
    lbLastFocused = trigger || document.activeElement;
    lbIndex = index;
    lbRender();
    lb.hidden = false;
    window.requestAnimationFrame(function () { lb.classList.add("is-open"); });
    document.body.classList.add("is-locked");
    lb.setAttribute("aria-hidden", "false");

    var closeBtn = $(".lb__close", lb);
    if (closeBtn) window.setTimeout(function () { closeBtn.focus(); }, 80);
  }

  function lbClose() {
    if (!lb || lb.hidden) return;
    lb.classList.remove("is-open");
    document.body.classList.remove("is-locked");
    lb.setAttribute("aria-hidden", "true");
    window.setTimeout(function () { lb.hidden = true; }, 380);
    if (lbLastFocused && typeof lbLastFocused.focus === "function") lbLastFocused.focus();
  }

  function lbStep(dir) {
    if (!lbItems.length) return;
    lbIndex = (lbIndex + dir + lbItems.length) % lbItems.length;
    lbRender();
  }

  // триггеры собираются на лету: меню перерисовывается при смене раздела
  document.addEventListener("click", function (event) {
    if (event.target.closest && event.target.closest(".scheme-hot")) return;
    var trigger = event.target.closest ? event.target.closest(".js-lb") : null;
    if (!trigger || !lb) return;
    event.preventDefault();

    lbItems = $$(".js-lb");
    var index = lbItems.indexOf(trigger);
    if (index < 0) return;

    lbOpen(index, trigger);
  });

  if (lb) {
    $$("[data-lb-close]", lb).forEach(function (el) {
      el.addEventListener("click", lbClose);
    });
    $$("[data-lb-prev]", lb).forEach(function (el) {
      el.addEventListener("click", function () { lbStep(-1); });
    });
    $$("[data-lb-next]", lb).forEach(function (el) {
      el.addEventListener("click", function () { lbStep(1); });
    });

    lb.addEventListener("touchstart", function (event) {
      touchStartX = event.changedTouches[0].clientX;
    }, { passive: true });

    lb.addEventListener("touchend", function (event) {
      if (touchStartX === null) return;
      var delta = event.changedTouches[0].clientX - touchStartX;
      if (Math.abs(delta) > 55) lbStep(delta < 0 ? 1 : -1);
      touchStartX = null;
    }, { passive: true });

    lb.addEventListener("keydown", function (event) {
      if (event.key === "Tab") trapFocus(lb, event);
    });
  }

  document.addEventListener("keydown", function (event) {
    if (!lb || lb.hidden) return;
    if (event.key === "Escape") { lbClose(); }
    if (event.key === "ArrowLeft") { event.preventDefault(); lbStep(-1); }
    if (event.key === "ArrowRight") { event.preventDefault(); lbStep(1); }
  });

  /* ------------------------------------- 8. интерактивная схема залов --- */

  // Прямоугольники столов на схеме images/hall-scheme.webp (1063×1415),
  // в процентах от ширины и высоты картинки: x, y — левый верхний угол, w, h — размеры.
  // Для ручной подгонки откройте страницу с #calibrate и кликните по схеме —
  // в консоли браузера появится строка «[схема] x: …%, y: …%».
  var SCHEME_TABLES = [
    { id: "1", x: 28.32, y: 77.46, w: 8.65, h: 6.50 },
    { id: "2", x: 14.39, y: 74.28, w: 8.75, h: 9.61 },
    { id: "3", x: 27.75, y: 51.94, w: 8.65, h: 6.50 },
    { id: "4", x: 27.66, y: 62.40, w: 8.75, h: 6.43 },
    { id: "5", x: 63.59, y: 77.81, w: 8.65, h: 6.43 },
    { id: "6", x: 78.55, y: 74.63, w: 8.65, h: 9.61 },
    { id: "7", x: 78.36, y: 67.63, w: 8.75, h: 6.43 },
    { id: "8", x: 78.36, y: 60.57, w: 8.65, h: 6.50 },
    { id: "9", x: 78.36, y: 50.25, w: 8.75, h: 9.61 },
    { id: "10", x: 78.36, y: 38.73, w: 8.75, h: 9.61 },
    { id: "11", x: 78.36, y: 28.20, w: 8.65, h: 9.68 },
    { id: "12", x: 78.55, y: 20.35, w: 8.75, h: 6.50 },
    { id: "13", x: 58.14, y: 20.35, w: 8.65, h: 6.50 },
    { id: "14", x: 34.15, y: 20.49, w: 8.65, h: 6.50 },
    { id: "15", x: 34.15, y: 28.41, w: 8.65, h: 6.50 },
    { id: "16", x: 45.06, y: 35.55, w: 8.65, h: 6.50 },
    { id: "B1", x: 11.01, y: 86.93, w: 8.75, h: 9.61 },
    { id: "B2", x: 21.26, y: 87.00, w: 8.65, h: 9.61 },
    { id: "B3", x: 32.08, y: 86.93, w: 8.75, h: 9.61 },
    { id: "B4", x: 63.59, y: 86.93, w: 8.75, h: 9.61 },
    { id: "B5", x: 78.65, y: 86.93, w: 8.65, h: 9.61 }
  ];

  var schemeFrame = $(".booking__scheme-frame");
  var schemeStage = $(".scheme-stage");
  var schemeHots = $("#schemeHots");
  var schemePick = $("#schemePick");
  var schemePickTitle = $("#schemePickTitle");
  var schemeCopy = $("#schemeCopy");
  var schemeCopyStatus = $("#schemeCopyStatus");
  var schemeReset = $("#schemeReset");
  var schemeSelected = null;
  var schemeCopyTimer = null;

  function schemeSet(id) {
    schemeSelected = id;

    $$(".scheme-hot", schemeHots || document).forEach(function (btn) {
      var on = btn.getAttribute("data-id") === id;
      btn.classList.toggle("is-selected", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });

    if (!schemePick) return;

    if (id) {
      schemePickTitle.textContent = "Вы выбрали стол № " + id;
      schemeCopyStatus.textContent = "";
      if (schemeCopy) schemeCopy.textContent = "Скопировать номер стола";
      schemePick.hidden = false;
    } else {
      schemePick.hidden = true;
      schemeCopyStatus.textContent = "";
      if (schemeCopy) schemeCopy.textContent = "Скопировать номер стола";
    }
  }

  function schemeClear() { schemeSet(null); }

  function schemeCopyFallback(text) {
    var area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "-1000px";
    area.style.left = "-1000px";
    document.body.appendChild(area);
    area.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    document.body.removeChild(area);
    return ok;
  }

  if (schemeHots) {
    // небольшой запас вокруг рамки стола, чтобы было проще попасть пальцем
    var SCHEME_PAD = 0.3;

    SCHEME_TABLES.forEach(function (table) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "scheme-hot";
      btn.setAttribute("data-id", table.id);
      btn.setAttribute("aria-label", "Стол № " + table.id);
      btn.setAttribute("aria-pressed", "false");
      btn.style.left = (table.x - SCHEME_PAD) + "%";
      btn.style.top = (table.y - SCHEME_PAD) + "%";
      btn.style.width = (table.w + SCHEME_PAD * 2) + "%";
      btn.style.height = (table.h + SCHEME_PAD * 2) + "%";

      var badge = document.createElement("span");
      badge.className = "scheme-hot__num";
      badge.setAttribute("aria-hidden", "true");
      badge.textContent = "№ " + table.id;
      btn.appendChild(badge);

      btn.addEventListener("click", function () {
        schemeSet(schemeSelected === table.id ? null : table.id);
      });

      schemeHots.appendChild(btn);
    });
  }

  if (schemeCopy) {
    schemeCopy.addEventListener("click", function () {
      if (!schemeSelected) return;
      var text = "Стол № " + schemeSelected;

      function done(ok) {
        if (ok) {
          schemeCopyStatus.textContent = "Номер стола скопирован.";
          schemeCopy.textContent = "Скопировано";
          if (schemeCopyTimer) window.clearTimeout(schemeCopyTimer);
          schemeCopyTimer = window.setTimeout(function () {
            schemeCopy.textContent = "Скопировать номер стола";
          }, 2200);
        } else {
          schemeCopyStatus.textContent = "Не удалось скопировать автоматически — выделите номер и скопируйте вручную.";
          if (window.getSelection && schemePickTitle) {
            var range = document.createRange();
            range.selectNodeContents(schemePickTitle);
            var selection = window.getSelection();
            selection.removeAllRanges();
            selection.addRange(range);
          }
        }
      }

      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(function () {
          done(true);
        }, function () {
          done(schemeCopyFallback(text));
        });
      } else {
        done(schemeCopyFallback(text));
      }
    });
  }

  if (schemeReset) schemeReset.addEventListener("click", schemeClear);

  // Режим калибровки: страница с #calibrate, клик по схеме — координаты в консоль.
  // Хэш проверяется на каждый клик, поэтому режим включается и без перезагрузки.
  if (schemeFrame && schemeStage) {
    schemeFrame.addEventListener("click", function (event) {
      if (window.location.hash !== "#calibrate") return;
      var rect = schemeStage.getBoundingClientRect();
      var x = ((event.clientX - rect.left) / rect.width) * 100;
      var y = ((event.clientY - rect.top) / rect.height) * 100;
      if (x < 0 || x > 100 || y < 0 || y > 100) return;
      console.log("[схема] x: " + x.toFixed(2) + "%, y: " + y.toFixed(2) + "%");
      event.preventDefault();
      event.stopPropagation();
    }, true);
  }

  /* ------------------------------------------- 9. форма бронирования --- */

  var form = $("#reserveForm");
  var success = $("#formSuccess");
  var summary = $("#successSummary");
  var newBooking = $("#newBooking");

  if (form) {
    var nameInput = $("#f-name");
    var phoneInput = $("#f-phone");
    var dateInput = $("#f-date");
    var timeInput = $("#f-time");
    var guestsInput = $("#f-guests");
    var commentInput = $("#f-comment");
    var consentInput = $("#f-consent");

    // минимальная дата — сегодня
    var today = new Date();
    today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
    var todayISO = today.toISOString().slice(0, 10);
    if (dateInput) dateInput.setAttribute("min", todayISO);

    function maskPhone(raw) {
      var digits = raw.replace(/\D/g, "");
      if (!digits) return "";
      if (digits.charAt(0) === "8") digits = "7" + digits.slice(1);
      if (digits.charAt(0) !== "7") digits = "7" + digits;
      digits = digits.slice(0, 11);

      var p1 = digits.slice(1, 4);
      var p2 = digits.slice(4, 7);
      var p3 = digits.slice(7, 9);
      var p4 = digits.slice(9, 11);

      var out = "+7";
      if (p1) out += " (" + p1;
      if (p1.length === 3) out += ")";
      if (p2) out += " " + p2;
      if (p3) out += "-" + p3;
      if (p4) out += "-" + p4;
      return out;
    }

    if (phoneInput) {
      phoneInput.addEventListener("input", function () {
        var cursorEnd = phoneInput.selectionStart === phoneInput.value.length;
        phoneInput.value = maskPhone(phoneInput.value);
        if (cursorEnd) phoneInput.setSelectionRange(phoneInput.value.length, phoneInput.value.length);
      });

      phoneInput.addEventListener("focus", function () {
        if (!phoneInput.value) phoneInput.value = "+7 (";
      });

      phoneInput.addEventListener("blur", function () {
        var digits = phoneInput.value.replace(/\D/g, "");
        if (digits.length <= 1) phoneInput.value = "";
      });
    }

    function setError(input, message) {
      var field = input.closest(".field");
      var error = field ? $(".field__error", field) : null;
      if (field) field.classList.toggle("is-invalid", Boolean(message));
      if (error) error.textContent = message || "";
      input.setAttribute("aria-invalid", message ? "true" : "false");
    }

    function checkName() {
      var ok = nameInput.value.trim().length >= 2;
      setError(nameInput, ok ? "" : "Укажите имя");
      return ok;
    }

    function checkPhone() {
      var digits = phoneInput.value.replace(/\D/g, "");
      var ok = digits.length === 11 && digits.charAt(0) === "7";
      setError(phoneInput, ok ? "" : "Введите номер полностью");
      return ok;
    }

    function checkDate() {
      if (!dateInput.value) {
        setError(dateInput, "Выберите дату");
        return false;
      }
      if (dateInput.value < todayISO) {
        setError(dateInput, "Дата уже прошла");
        return false;
      }
      setError(dateInput, "");
      return true;
    }

    function checkTime() {
      var ok = Boolean(timeInput.value);
      setError(timeInput, ok ? "" : "Укажите время");
      return ok;
    }

    function checkConsent() {
      var ok = consentInput.checked;
      var label = consentInput.closest(".consent");
      var error = $("#err-consent");
      if (label) label.classList.toggle("is-invalid", !ok);
      if (error) error.textContent = ok ? "" : "Нужно согласие на обработку данных";
      consentInput.setAttribute("aria-invalid", ok ? "false" : "true");
      return ok;
    }

    nameInput.addEventListener("input", function () { if (nameInput.value.trim().length >= 2) setError(nameInput, ""); });
    phoneInput.addEventListener("input", checkPhone);
    dateInput.addEventListener("change", checkDate);
    timeInput.addEventListener("change", checkTime);
    consentInput.addEventListener("change", checkConsent);

    function formatDate(iso) {
      if (!iso) return "";
      var parts = iso.split("-");
      var d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
      return d.toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" });
    }

    function guestsText(value) {
      if (value === "9+") return "9 и больше";
      return value + " " + (value === "1" ? "гость" : "гостя");
    }

    function buildSummary() {
      if (!summary) return;
      summary.innerHTML = "";

      var rows = [
        ["Имя", nameInput.value.trim()],
        ["Телефон", phoneInput.value],
        ["Дата", formatDate(dateInput.value)],
        ["Время", timeInput.value],
        ["Гостей", guestsText(guestsInput.value)]
      ];

      if (commentInput && commentInput.value.trim()) {
        rows.push(["Пожелания", commentInput.value.trim()]);
      }

      rows.forEach(function (row) {
        var dt = document.createElement("dt");
        dt.textContent = row[0];
        var dd = document.createElement("dd");
        dd.textContent = row[1];
        summary.appendChild(dt);
        summary.appendChild(dd);
      });
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();

      var checks = [checkName(), checkPhone(), checkDate(), checkTime(), checkConsent()];
      var allValid = checks.every(Boolean);

      if (!allValid) {
        var firstInvalid = $(".field.is-invalid .field__input", form) ||
                           $(".consent.is-invalid .consent__input", form);
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      buildSummary();
      // TODO: здесь можно отправлять заявку на сервер (fetch) или в Telegram-бот.
      // Сейчас заявка показывается на странице, ничего не отправляя.
      form.hidden = true;
      if (success) {
        success.hidden = false;
        success.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth", block: "center" });
        var firstBtn = $(".btn", success);
        if (firstBtn) firstBtn.focus();
      }
    });

    if (newBooking) {
      newBooking.addEventListener("click", function () {
        form.reset();
        $$(".is-invalid", form).forEach(function (el) { el.classList.remove("is-invalid"); });
        $$(".field__error", form).forEach(function (el) { el.textContent = ""; });
        if (success) success.hidden = true;
        form.hidden = false;
        nameInput.focus();
      });
    }
  }

  /* -------------------------------------------------------- 10. куки --- */

  var cookie = $("#cookie");
  var cookieAccept = $("#cookieAccept");
  var COOKIE_KEY = "suliko-cookie-consent";

  function storageGet(key) {
    try { return window.localStorage.getItem(key); } catch (e) { return null; }
  }

  function storageSet(key, value) {
    try { window.localStorage.setItem(key, value); } catch (e) { /* приватный режим */ }
  }

  function revealCookie() {
    if (!cookie || cookie.getAttribute("data-shown") === "1") return;
    if (storageGet(COOKIE_KEY)) return;
    cookie.setAttribute("data-shown", "1");
    cookie.hidden = false;
    document.body.classList.add("has-cookie");
    window.requestAnimationFrame(function () { cookie.classList.add("is-visible"); });
  }

  if (cookie && !storageGet(COOKIE_KEY)) {
    if (window.innerWidth > 620) {
      window.setTimeout(revealCookie, 1500);
    } else {
      // на телефоне не закрываем первый экран: показываем при первом скролле
      var onFirstScroll = function () {
        if (window.pageYOffset > 120) {
          revealCookie();
          window.removeEventListener("scroll", onFirstScroll);
        }
      };
      window.addEventListener("scroll", onFirstScroll, { passive: true });
      window.setTimeout(revealCookie, 6000);
    }
  }

  if (cookieAccept) {
    cookieAccept.addEventListener("click", function () {
      if (!cookie) return;
      cookie.classList.remove("is-visible");
      document.body.classList.remove("has-cookie");
      storageSet(COOKIE_KEY, "1");
      window.setTimeout(function () { cookie.hidden = true; }, 450);
    });
  }

  /* ------------------------------------------------------------ год --- */

  var year = $("#year");
  if (year) year.textContent = String(new Date().getFullYear());
})();

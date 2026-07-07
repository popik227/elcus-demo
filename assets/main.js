/* ============================================================
   ЭЛКУС — интерактив нового дизайна.
   Чистый JavaScript без библиотек. Один файл на весь сайт.

   Содержание:
     1. прогресс-бар чтения + «сжатие» липкой шапки при скролле
     2. плавное проявление ленивых картинок
     3. кнопка «наверх»
     4. мобильное меню (бургер) и выпадашки-аккордеоны
     5. reveal-анимации появления блоков (IntersectionObserver)
     6. анимированные счётчики на главной
     7. лайтбокс — просмотр изображений поверх страницы
     8. кликабельные строки таблиц категорий

   Всё обёрнуто в IIFE, чтобы не сорить в глобальную область.
   Скрипт устойчив к отсутствию элементов: каждый блок проверяет,
   есть ли на текущей странице то, с чем он работает.
   ============================================================ */
(function () {
  "use strict";

  /* метка «JS работает» — на неё завязаны прогрессивные эффекты */
  document.documentElement.classList.add("js");

  var header = document.getElementById("siteHeader");
  var burger = document.getElementById("burger");
  var nav = document.getElementById("mainNav");
  var toTop = document.getElementById("toTop");

  /* ---------- тонкий прогресс-бар чтения ---------- */
  var progress = document.createElement("div");
  progress.className = "scroll-progress";
  document.body.appendChild(progress);

  /* ---------- липкая шапка: тень и сжатие при скролле ---------- */
  function onScroll() {
    var y = window.scrollY || document.documentElement.scrollTop;
    if (header) header.classList.toggle("scrolled", y > 8);
    if (toTop) toTop.classList.toggle("show", y > 600);
    var max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.width = max > 0 ? Math.min(y / max * 100, 100) + "%" : "0";
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- плавное проявление ленивых картинок ----------
     прячем только ещё не загруженные; страховочный таймер гарантирует,
     что картинка не останется невидимой ни при каком сценарии */
  Array.prototype.forEach.call(
    document.querySelectorAll('img[loading="lazy"]'),
    function (img) {
      if (img.complete) return;
      img.classList.add("lz");
      var show = function () { img.classList.add("ld"); };
      img.addEventListener("load", show, { once: true });
      img.addEventListener("error", show, { once: true });
      setTimeout(show, 2500);
    }
  );

  /* ---------- кнопка «наверх» ---------- */
  if (toTop) {
    toTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  /* ---------- мобильное меню ----------
     На экранах уже 920px навигация превращается в полноэкранную панель
     (CSS), а бургер открывает/закрывает её. Пока панель открыта,
     прокрутка страницы блокируется (body.overflow = hidden). */
  var mobile = function () { return window.matchMedia("(max-width: 920px)").matches; };

  if (burger && nav) {
    burger.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      burger.classList.toggle("open", open);
      burger.setAttribute("aria-expanded", open ? "true" : "false");
      /* body.overflow=hidden здесь НЕЛЬЗЯ: на iOS это «отклеивает»
         sticky-шапку и она улетает к началу документа вместе с кнопкой.
         Фоновый скролл сдерживает overscroll-behavior панели. */
    });
  }

  /* ---------- выпадашки: на мобиле — аккордеон, на десктопе hover уже в CSS;
       клик тоже поддерживаем (тач-планшеты) ---------- */
  Array.prototype.forEach.call(
    document.querySelectorAll(".nav-item > .nav-link"),
    function (btn) {
      if (btn.tagName !== "BUTTON") return;
      btn.addEventListener("click", function (e) {
        e.preventDefault();
        var item = btn.parentElement;
        var wasOpen = item.classList.contains("open");
        Array.prototype.forEach.call(
          document.querySelectorAll(".nav-item.open"),
          function (o) { if (o !== item) o.classList.remove("open"); }
        );
        item.classList.toggle("open", !wasOpen);
        btn.setAttribute("aria-expanded", !wasOpen ? "true" : "false");
      });
    }
  );
  document.addEventListener("click", function (e) {
    if (!e.target.closest(".nav-item") && !mobile()) {
      Array.prototype.forEach.call(
        document.querySelectorAll(".nav-item.open"),
        function (o) { o.classList.remove("open"); }
      );
    }
  });

  /* ---------- reveal-анимации при скролле ----------
     Элементы с классом .reveal изначально прозрачны и сдвинуты вниз (CSS).
     IntersectionObserver следит, когда элемент входит в видимую область,
     и добавляет класс .in — CSS-transition плавно «проявляет» его.
     Каждый элемент анимируется один раз (unobserve после срабатывания).
     threshold: 0 — важно: очень длинные блоки (галерея музея) иначе
     никогда не наберут нужную долю видимости. Если IntersectionObserver
     не поддерживается — просто показываем всё сразу. */
  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && reveals.length) {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add("in");
            io.unobserve(en.target);
          }
        });
      },
      /* threshold 0: очень длинные блоки (галерея музея) иначе никогда
         не набирают нужную долю видимости и остаются прозрачными */
      { rootMargin: "0px 0px -8% 0px", threshold: 0 }
    );
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------- счётчики в hero ----------
     Числа «35 лет», «193 изделия» набегают от 0 до значения из data-count,
     когда блок появляется на экране. Анимация на requestAnimationFrame
     с ease-out кубической кривой (быстро в начале, плавно в конце) —
     выглядит «дороже», чем линейный счёт. */
  var counters = document.querySelectorAll("[data-count]");
  if ("IntersectionObserver" in window && counters.length) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        cio.unobserve(en.target);
        var el = en.target;
        var target = parseInt(el.getAttribute("data-count"), 10);
        if (!target || target < 4) return;
        var t0 = null;
        var dur = 1400;
        function step(ts) {
          if (!t0) t0 = ts;
          var p = Math.min((ts - t0) / dur, 1);
          var eased = 1 - Math.pow(1 - p, 3);
          el.textContent = Math.round(target * eased);
          if (p < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      });
    }, { threshold: 0.4 });
    counters.forEach(function (el) { cio.observe(el); });
  }

  /* ---------- лайтбокс: картинки открываются поверх страницы ----------
     собираем и ссылки на изображения, и обычные <img> в контенте
     (фото плат, схемы) — всё смотрится на месте, без новых вкладок */
  var lbLinks = [];
  Array.prototype.forEach.call(document.querySelectorAll("a[href]"), function (a) {
    if (/\.(jpe?g|png|gif|webp)$/i.test(a.getAttribute("href"))) {
      a.classList.add("lb-link");
      a.dataset.lbSrc = a.getAttribute("href");
      var im = a.querySelector("img");
      a.dataset.lbCap = (im && im.alt) || "";
      lbLinks.push(a);
    }
  });
  Array.prototype.forEach.call(
    document.querySelectorAll("main article img, main .prose img"),
    function (img) {
      if (img.closest("a")) return; // уже внутри ссылки
      if (img.naturalWidth && img.naturalWidth < 60) return; // иконки
      img.classList.add("lb-link");
      img.dataset.lbSrc = img.getAttribute("src");
      img.dataset.lbCap = img.alt || "";
      lbLinks.push(img);
    }
  );

  if (lbLinks.length) {
    var lb = document.createElement("div");
    lb.className = "lightbox";
    lb.innerHTML =
      '<button class="lb-close" aria-label="Закрыть">&times;</button>' +
      '<button class="lb-prev" aria-label="Предыдущее">&#8249;</button>' +
      '<figure class="lb-figure"><img alt=""><figcaption></figcaption></figure>' +
      '<button class="lb-next" aria-label="Следующее">&#8250;</button>' +
      '<span class="lb-counter"></span>';
    document.body.appendChild(lb);

    var lbImg = lb.querySelector("img");
    var lbCap = lb.querySelector("figcaption");
    var lbCnt = lb.querySelector(".lb-counter");
    var cur = 0;

    function lbShow(i) {
      cur = (i + lbLinks.length) % lbLinks.length;
      var el = lbLinks[cur];
      lbImg.src = el.dataset.lbSrc;
      lbCap.textContent = el.dataset.lbCap || "";
      lbCnt.textContent = lbLinks.length > 1 ? (cur + 1) + " / " + lbLinks.length : "";
      /* лёгкий «pop» при смене кадра */
      lbImg.classList.remove("swap");
      void lbImg.offsetWidth;
      lbImg.classList.add("swap");
      lb.querySelector(".lb-prev").style.display =
        lb.querySelector(".lb-next").style.display =
          lbLinks.length > 1 ? "" : "none";
    }
    function lbOpen(i) {
      lbShow(i);
      lb.classList.add("open");
      document.body.style.overflow = "hidden";
    }
    function lbClose() {
      lb.classList.remove("open");
      document.body.style.overflow = "";
      lbImg.src = "";
    }

    lbLinks.forEach(function (a, i) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        lbOpen(i);
      });
    });
    lb.querySelector(".lb-close").addEventListener("click", lbClose);
    lb.querySelector(".lb-prev").addEventListener("click", function () { lbShow(cur - 1); });
    lb.querySelector(".lb-next").addEventListener("click", function () { lbShow(cur + 1); });
    lb.addEventListener("click", function (e) {
      if (e.target === lb) lbClose();
    });
    document.addEventListener("keydown", function (e) {
      if (!lb.classList.contains("open")) return;
      if (e.key === "Escape") lbClose();
      else if (e.key === "ArrowLeft") lbShow(cur - 1);
      else if (e.key === "ArrowRight") lbShow(cur + 1);
    });
  }

  /* ---------- тёмная тема ----------
     Ранний скрипт в <head> уже выставил data-theme (localStorage либо
     системная настройка) до отрисовки. Здесь — только переключатель. */
  var themeBtn = document.getElementById("themeToggle");
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem("theme", next); } catch (e) {}
    });
  }

  /* ---------- поиск по каталогу (Ctrl+K) ----------
     Индекс собирается генератором в assets/search-<lang>.json.
     Грузим его один раз при первом открытии, ищем на клиенте:
     совпадение в названии весит больше, чем в описании;
     совпадение с начала строки — больше, чем в середине. */
  var searchBtn = document.getElementById("searchBtn");
  if (searchBtn) {
    var sRoot = document.body.dataset.root || "";
    var sLang = document.body.dataset.lang || "ru";
    var sIndex = null;
    var sBox = document.createElement("div");
    var strings = {
      ru: { ph: "Название платы, интерфейс, категория…", empty: "Ничего не найдено", hint: "Esc — закрыть · ↑↓ — выбор · Enter — открыть" },
      en: { ph: "Board name, interface, category…", empty: "Nothing found", hint: "Esc — close · ↑↓ — select · Enter — open" }
    }[sLang === "en" ? "en" : "ru"];
    sBox.className = "search-box";
    sBox.innerHTML =
      '<div class="search-panel">' +
      '<div class="search-field"><svg viewBox="0 0 20 20" fill="none"><circle cx="9" cy="9" r="6" stroke="currentColor" stroke-width="2"/><path d="M13.5 13.5L18 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>' +
      '<input type="text" placeholder="' + strings.ph + '" autocomplete="off"></div>' +
      '<div class="search-results"></div>' +
      '<div class="search-hint">' + strings.hint + "</div></div>";
    document.body.appendChild(sBox);
    var sInput = sBox.querySelector("input");
    var sResults = sBox.querySelector(".search-results");
    var sActive = -1;

    function sOpen() {
      sBox.classList.add("open");
      document.body.style.overflow = "hidden";
      sInput.value = "";
      sResults.innerHTML = "";
      sActive = -1;
      sInput.focus();
      if (!sIndex) {
        fetch(sRoot + "assets/search-" + sLang + ".json")
          .then(function (r) { return r.json(); })
          .then(function (d) { sIndex = d; });
      }
    }
    function sClose() {
      sBox.classList.remove("open");
      document.body.style.overflow = "";
    }
    function score(item, q) {
      /* ранжирование: заголовок с начала > заголовок внутри >
         категория > описание */
      var t = item.t.toLowerCase(), s = (item.s || "").toLowerCase(),
          c = (item.c || "").toLowerCase();
      if (t.indexOf(q) === 0) return 100 - t.length * .1;
      if (t.indexOf(q) >= 0) return 70;
      if (c.indexOf(q) >= 0) return 40;
      if (s.indexOf(q) >= 0) return 20;
      return -1;
    }
    function render(list) {
      sResults.innerHTML = list.length
        ? list.map(function (it, i) {
            return '<a class="search-item' + (i === 0 ? " active" : "") + '" href="' + sRoot + it.u + '">' +
              "<div><b>" + it.t + "</b>" + (it.s ? "<span>" + it.s + "</span>" : "") + "</div>" +
              (it.c ? '<em>' + it.c + "</em>" : "") + "</a>";
          }).join("")
        : '<div class="search-empty">' + strings.empty + "</div>";
      sActive = list.length ? 0 : -1;
    }
    sInput.addEventListener("input", function () {
      var q = sInput.value.trim().toLowerCase();
      if (!q || !sIndex) { sResults.innerHTML = ""; return; }
      var found = sIndex
        .map(function (it) { return [score(it, q), it]; })
        .filter(function (p) { return p[0] >= 0; })
        .sort(function (a, b) { return b[0] - a[0]; })
        .slice(0, 12)
        .map(function (p) { return p[1]; });
      render(found);
    });
    searchBtn.addEventListener("click", sOpen);
    sBox.addEventListener("click", function (e) {
      if (e.target === sBox) sClose();
    });
    document.addEventListener("keydown", function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        sBox.classList.contains("open") ? sClose() : sOpen();
        return;
      }
      if (!sBox.classList.contains("open")) return;
      var items = sResults.querySelectorAll(".search-item");
      if (e.key === "Escape") sClose();
      else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        if (!items.length) return;
        sActive = (sActive + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
        items.forEach(function (el, i) { el.classList.toggle("active", i === sActive); });
        items[sActive].scrollIntoView({ block: "nearest" });
      } else if (e.key === "Enter" && sActive >= 0 && items[sActive]) {
        window.location.href = items[sActive].href;
      }
    });
  }

  /* ---------- строки категорийных таблиц кликабельны целиком ---------- */
  Array.prototype.forEach.call(
    document.querySelectorAll(".cat-table tbody tr"),
    function (tr) {
      var a = tr.querySelector("a[href]");
      if (!a) return;
      tr.style.cursor = "pointer";
      tr.addEventListener("click", function (e) {
        if (e.target.closest("a")) return;
        window.location.href = a.href;
      });
    }
  );
})();

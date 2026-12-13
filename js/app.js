/* ==========================================================================
   Safe&Quality - League of Legends Elo Boost
   Harici JavaScript Dosyasi (js/app.js)
   Guvenlik Kurali: Kullanici girdileri ve dinamik icerikler yalnizca
   createElement ve textContent ile olusturulur (innerHTML kullanilmaz).
   ========================================================================== */

const STORAGE_KEYS = {
  THEME: 'sq_theme',
  FAVORITES: 'sq_favorites',
  ORDER_DRAFT: 'sq_order_draft'
};

const RANK_NAMES = [
  'Iron',
  'Bronze',
  'Silver',
  'Gold',
  'Platinum',
  'Diamond',
  'Master',
  'Grandmaster',
  'Challenger'
];

const RANK_BASE_COSTS = [0, 120, 260, 440, 680, 1050, 1650, 2450, 3500];

const DEFAULT_SERVICE_PRICES = {
  'elo-boost': { title: 'Elo Boost', basePrice: 150 },
  'duo-boost': { title: 'Duo Boost', basePrice: 210 },
  'win-boost': { title: 'Win Boost', basePrice: 90 },
  'coaching-boost': { title: 'Koçluk Boost', basePrice: 180 },
  'placement-matches': { title: 'Yerleştirme Maçları', basePrice: 240 },
  'master-promo': { title: 'Ustalık & Üstatlık Özel', basePrice: 420 }
};

/* localStorage bazi ortamlarda (gizli sekme, engelli cerez vb.) hata firlatabilir;
   bu yardimcilar sayfanin geri kalaninin calismaya devam etmesini saglar. */
function safeStorageGet(key) {
  try {
    return localStorage.getItem(key);
  } catch (err) {
    return null;
  }
}

function safeStorageSet(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch (err) {
    // Depolama kullanilamiyorsa sessizce devam et
  }
}

let allServices = [];
let activeCategory = 'Tümü';
let searchQuery = '';
let recalculateOrderCallback = null;

/* --------------------------------------------------------------------------
   1. Tema (Karanlik / Aydinlik Mod) ve Mobil Menu Yonetimi (classList + localStorage)
   -------------------------------------------------------------------------- */
function initTheme() {
  const savedTheme = safeStorageGet(STORAGE_KEYS.THEME);
  const themeBtn = document.getElementById('theme-toggle');

  if (savedTheme === 'light') {
    document.body.classList.add('light-theme');
    if (themeBtn) themeBtn.textContent = 'Karanlık Mod';
  } else {
    if (themeBtn) themeBtn.textContent = 'Aydınlık Mod';
  }

  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const isLight = document.body.classList.toggle('light-theme');
      safeStorageSet(STORAGE_KEYS.THEME, isLight ? 'light' : 'dark');
      themeBtn.textContent = isLight ? 'Karanlık Mod' : 'Aydınlık Mod';
    });
  }
}

function initMobileMenu() {
  const menuBtn = document.getElementById('menu-toggle');
  const mainNav = document.getElementById('main-nav');

  if (!menuBtn || !mainNav) return;

  const navLinks = mainNav.querySelectorAll('.nav-link');

  function syncMenuAccessibility() {
    const isMobileViewport = window.innerWidth <= 768;
    const isMenuOpen = mainNav.classList.contains('active');
    const shouldHideFromFocus = isMobileViewport && !isMenuOpen;

    mainNav.inert = shouldHideFromFocus;
    mainNav.setAttribute('aria-hidden', String(shouldHideFromFocus));
    navLinks.forEach((link) => {
      if (shouldHideFromFocus) {
        link.setAttribute('tabindex', '-1');
      } else {
        link.removeAttribute('tabindex');
      }
    });
  }

  function closeMenu() {
    mainNav.classList.remove('active');
    menuBtn.setAttribute('aria-expanded', 'false');
    syncMenuAccessibility();
  }

  menuBtn.addEventListener('click', () => {
    const isOpen = mainNav.classList.toggle('active');
    menuBtn.setAttribute('aria-expanded', String(isOpen));
    syncMenuAccessibility();
  });

  navLinks.forEach((link) => {
    link.addEventListener('click', () => {
      closeMenu();
    });
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && mainNav.classList.contains('active')) {
      closeMenu();
      menuBtn.focus();
    }
  });

  window.addEventListener('resize', syncMenuAccessibility);
  syncMenuAccessibility();
}

/* --------------------------------------------------------------------------
   2. Favoriler ve Secilen Hizmet Taslagi Yonetimi (localStorage)
   -------------------------------------------------------------------------- */
function getFavorites() {
  try {
    const raw = safeStorageGet(STORAGE_KEYS.FAVORITES);
    return raw ? JSON.parse(raw) : [];
  } catch (err) {
    return [];
  }
}

function toggleFavorite(serviceId) {
  const favorites = getFavorites();
  const idx = favorites.indexOf(serviceId);
  if (idx === -1) {
    favorites.push(serviceId);
  } else {
    favorites.splice(idx, 1);
  }
  safeStorageSet(STORAGE_KEYS.FAVORITES, JSON.stringify(favorites));
}

function saveSelectedServiceToDraft(serviceId) {
  try {
    const currentDraft = JSON.parse(safeStorageGet(STORAGE_KEYS.ORDER_DRAFT) || '{}');
    currentDraft.serviceId = serviceId;
    if (serviceId === 'duo-boost') {
      currentDraft.mode = 'duo';
    }
    safeStorageSet(STORAGE_KEYS.ORDER_DRAFT, JSON.stringify(currentDraft));
  } catch (err) {
    // Depolama hatasi durumunda sessizce devam et
  }
}

/* --------------------------------------------------------------------------
   3. Veri Cekme (fetch + async/await) ve Yukleniyor / Hata Durumlari
   -------------------------------------------------------------------------- */
async function fetchServicesData() {
  const statusBox = document.getElementById('services-status');
  const statusText = document.getElementById('status-text');

  if (!statusBox) return;

  try {
    const response = await fetch('data.json');
    if (!response.ok) {
      throw new Error('HTTP Hatası: ' + response.status);
    }
    allServices = await response.json();
    statusBox.classList.add('hidden');
    syncServiceSelectOptions();
    renderCurrentPageServices();
    if (typeof recalculateOrderCallback === 'function') {
      recalculateOrderCallback();
    }
  } catch (error) {
    const fallbackServices = window.FALLBACK_SERVICES;
    const hasFallback = Array.isArray(fallbackServices) && fallbackServices.length > 0;

    // Hata durumu her zaman ekranda gosterilir
    statusBox.classList.remove('hidden');
    statusBox.classList.add('error');
    const spinner = statusBox.querySelector('.spinner');
    if (spinner) spinner.classList.add('hidden');

    if (hasFallback) {
      // index.html dosyasi dogrudan (file://) acildiginda fetch calismaz:
      // yerel yedek veri ile site yine de kullanilabilir kalir.
      statusText.textContent =
        'data.json okunamadı (' +
        error.message +
        '). Yerel yedek veri gösteriliyor; canlı veri için VS Code Live Server kullanın.';
      allServices = fallbackServices;
      syncServiceSelectOptions();
      renderCurrentPageServices();
      if (typeof recalculateOrderCallback === 'function') {
        recalculateOrderCallback();
      }
    } else if (statusText) {
      statusText.textContent =
        'Hizmet verileri yüklenemedi. Yerelde açıyorsanız lütfen VS Code Live Server kullanın. (' +
        error.message +
        ')';
    }
  }
}

function syncServiceSelectOptions() {
  const serviceSelectEl = document.getElementById('service-select');
  if (!serviceSelectEl || allServices.length === 0) return;

  const previousVal = serviceSelectEl.value;
  serviceSelectEl.replaceChildren();

  allServices.forEach((srv) => {
    const opt = document.createElement('option');
    opt.value = srv.id;
    opt.textContent = srv.title + ' (' + srv.basePrice + ' TL+)';
    serviceSelectEl.appendChild(opt);
  });

  if (previousVal) {
    serviceSelectEl.value = previousVal;
  }
}

/* --------------------------------------------------------------------------
   4. Dinamik Kart Olusturma (createElement & textContent - ZERO innerHTML)
   -------------------------------------------------------------------------- */
function createServiceCardElement(service) {
  const favorites = getFavorites();
  const isFav = favorites.includes(service.id);

  const article = document.createElement('article');
  article.classList.add('service-card');

  const img = document.createElement('img');
  img.src = service.image;
  img.alt = service.imageAlt;
  img.classList.add('service-card-img');
  article.appendChild(img);

  const body = document.createElement('div');
  body.classList.add('service-card-body');

  const topRow = document.createElement('div');
  topRow.classList.add('service-card-top');

  const badge = document.createElement('span');
  badge.classList.add('service-badge');
  badge.textContent = service.badge;
  topRow.appendChild(badge);

  const favBtn = document.createElement('button');
  favBtn.type = 'button';
  favBtn.classList.add('fav-btn');
  if (isFav) favBtn.classList.add('is-fav');
  favBtn.textContent = isFav ? '★ Favoride' : '☆ Favorile';
  favBtn.addEventListener('click', () => {
    toggleFavorite(service.id);
    renderCurrentPageServices();
  });
  topRow.appendChild(favBtn);

  body.appendChild(topRow);

  const title = document.createElement('h3');
  title.textContent = service.title;
  body.appendChild(title);

  const desc = document.createElement('p');
  desc.classList.add('service-desc');
  desc.textContent = service.description;
  body.appendChild(desc);

  const featureList = document.createElement('ul');
  featureList.classList.add('service-features');
  service.features.forEach((featText) => {
    const li = document.createElement('li');
    li.textContent = featText;
    featureList.appendChild(li);
  });
  body.appendChild(featureList);

  const footer = document.createElement('div');
  footer.classList.add('service-card-footer');

  const price = document.createElement('span');
  price.classList.add('service-price');
  price.textContent = service.basePrice + ' TL+';
  footer.appendChild(price);

  const actionLink = document.createElement('a');
  actionLink.href = 'services.html?service=' + encodeURIComponent(service.id) + '#calculator';
  actionLink.classList.add('btn', 'btn-primary');
  actionLink.textContent = 'Sipariş Ver';
  actionLink.addEventListener('click', () => {
    saveSelectedServiceToDraft(service.id);
    const serviceSelectEl = document.getElementById('service-select');
    if (serviceSelectEl) {
      serviceSelectEl.value = service.id;
      if (service.id === 'duo-boost') {
        const modeEl = document.getElementById('boost-mode');
        if (modeEl) modeEl.value = 'duo';
      }
      if (typeof recalculateOrderCallback === 'function') {
        recalculateOrderCallback();
      }
    }
  });
  footer.appendChild(actionLink);

  body.appendChild(footer);
  article.appendChild(body);

  return article;
}

function renderCurrentPageServices() {
  const featuredContainer = document.getElementById('featured-grid');
  const servicesContainer = document.getElementById('services-grid');

  if (featuredContainer) {
    featuredContainer.replaceChildren();
    allServices.slice(0, 3).forEach((service) => {
      featuredContainer.appendChild(createServiceCardElement(service));
    });
  }

  if (servicesContainer) {
    servicesContainer.replaceChildren();
    const favorites = getFavorites();

    const filtered = allServices.filter((item) => {
      const matchesCategory =
        activeCategory === 'Tümü'
          ? true
          : activeCategory === 'Favorilerim'
          ? favorites.includes(item.id)
          : item.category === activeCategory;

      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        q === '' ||
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);

      return matchesCategory && matchesSearch;
    });

    if (filtered.length === 0) {
      const emptyMsg = document.createElement('p');
      emptyMsg.classList.add('empty-grid-msg');
      emptyMsg.textContent = 'Arama veya filtre kriterinize uygun hizmet paketi bulunamadı.';
      servicesContainer.appendChild(emptyMsg);
      return;
    }

    filtered.forEach((service) => {
      servicesContainer.appendChild(createServiceCardElement(service));
    });
  }
}

/* --------------------------------------------------------------------------
   5. Arama ve Kategori Filtreleme Olaylari (input & click)
   -------------------------------------------------------------------------- */
function initServiceFilters() {
  const searchInput = document.getElementById('service-search');
  const filterBtns = document.querySelectorAll('.filter-btn');

  if (searchInput) {
    searchInput.addEventListener('input', (event) => {
      searchQuery = event.target.value;
      renderCurrentPageServices();
    });
  }

  if (filterBtns.length > 0) {
    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        filterBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        activeCategory = btn.getAttribute('data-category') || 'Tümü';
        renderCurrentPageServices();
      });
    });
  }
}

/* --------------------------------------------------------------------------
   6. Canli Elo Boost Hesaplayici ve Siparis Formu Dogrulama (change, submit)
   -------------------------------------------------------------------------- */
function getSelectedServiceInfo(serviceId) {
  const found = allServices.find((item) => item.id === serviceId);
  if (found) {
    return { title: found.title, basePrice: found.basePrice };
  }
  return DEFAULT_SERVICE_PRICES[serviceId] || DEFAULT_SERVICE_PRICES['elo-boost'];
}

function initOrderCalculator() {
  const orderForm = document.getElementById('order-form');
  if (!orderForm) return;

  const serviceSelectEl = document.getElementById('service-select');
  const currentRankEl = document.getElementById('current-rank');
  const desiredRankEl = document.getElementById('desired-rank');
  const serverEl = document.getElementById('server-select');
  const modeEl = document.getElementById('boost-mode');
  const summonerEl = document.getElementById('summoner-name');

  const errorRank = document.getElementById('error-rank');
  const errorSummoner = document.getElementById('error-summoner');
  const feedbackBox = document.getElementById('order-feedback');

  // localStorage uzerinden kayitli taslagi geri yukle
  try {
    const savedDraft = JSON.parse(safeStorageGet(STORAGE_KEYS.ORDER_DRAFT) || 'null');
    if (savedDraft) {
      if (savedDraft.serviceId) serviceSelectEl.value = savedDraft.serviceId;
      if (savedDraft.currentRank !== undefined) currentRankEl.value = savedDraft.currentRank;
      if (savedDraft.desiredRank !== undefined) desiredRankEl.value = savedDraft.desiredRank;
      if (savedDraft.server) serverEl.value = savedDraft.server;
      if (savedDraft.mode) modeEl.value = savedDraft.mode;
      if (savedDraft.summoner) summonerEl.value = savedDraft.summoner;
    }
  } catch (e) {
    // Taslak okunamazsa varsayilan degerlerle devam et
  }

  // URL parametresi (?service=...) varsa secimi dogrudan uygula
  const urlParams = new URLSearchParams(window.location.search);
  const queryServiceId = urlParams.get('service');
  if (queryServiceId && DEFAULT_SERVICE_PRICES[queryServiceId]) {
    serviceSelectEl.value = queryServiceId;
    if (queryServiceId === 'duo-boost') {
      modeEl.value = 'duo';
    }
  }

  function updateCalculation() {
    const selectedServiceId = serviceSelectEl.value || 'elo-boost';
    const serviceInfo = getSelectedServiceInfo(selectedServiceId);
    const curIdx = parseInt(currentRankEl.value, 10);
    const desIdx = parseInt(desiredRankEl.value, 10);
    const server = serverEl.value;
    const mode = modeEl.value;

    const summaryService = document.getElementById('summary-service');
    const summaryBasePrice = document.getElementById('summary-base-price');
    const summaryRankDiff = document.getElementById('summary-rank-diff');
    const summaryRoute = document.getElementById('summary-route');
    const summaryServer = document.getElementById('summary-server');
    const summaryDuration = document.getElementById('summary-duration');
    const summaryTotal = document.getElementById('summary-total');

    summaryService.textContent = serviceInfo.title;
    summaryBasePrice.textContent = serviceInfo.basePrice + ' TL';
    summaryRoute.textContent = RANK_NAMES[curIdx] + ' -> ' + RANK_NAMES[desIdx];
    summaryServer.textContent = server + ' - ' + (mode === 'duo' ? 'Duo Boost' : 'Solo Boost');

    // Taslagi localStorage'a kaydet
    safeStorageSet(
      STORAGE_KEYS.ORDER_DRAFT,
      JSON.stringify({
        serviceId: selectedServiceId,
        currentRank: currentRankEl.value,
        desiredRank: desiredRankEl.value,
        server: server,
        mode: mode,
        summoner: summonerEl.value
      })
    );

    if (desIdx <= curIdx) {
      summaryRankDiff.textContent = '-';
      summaryDuration.textContent = '-';
      summaryTotal.textContent = 'Geçersiz Lig Seçimi';
      return false;
    }

    const rankDiff = RANK_BASE_COSTS[desIdx] - RANK_BASE_COSTS[curIdx];
    let total = serviceInfo.basePrice + rankDiff;
    if (server === 'EUW') total = Math.round(total * 1.25);
    if (mode === 'duo') total = Math.round(total * 1.3);

    const days = desIdx - curIdx;
    summaryRankDiff.textContent = rankDiff + ' TL';
    summaryDuration.textContent = days + ' - ' + (days + 1) + ' Gün';
    summaryTotal.textContent = total + ' TL';
    return true;
  }

  recalculateOrderCallback = updateCalculation;

  serviceSelectEl.addEventListener('change', () => {
    if (serviceSelectEl.value === 'duo-boost') {
      modeEl.value = 'duo';
    }
    updateCalculation();
  });

  [currentRankEl, desiredRankEl, serverEl, modeEl].forEach((el) => {
    el.addEventListener('change', () => {
      errorRank.textContent = '';
      desiredRankEl.classList.remove('is-invalid');
      updateCalculation();
    });
  });

  summonerEl.addEventListener('input', () => {
    errorSummoner.textContent = '';
    summonerEl.classList.remove('is-invalid');
    updateCalculation();
  });

  updateCalculation();

  orderForm.addEventListener('submit', (event) => {
    event.preventDefault();
    let isValid = true;

    const curIdx = parseInt(currentRankEl.value, 10);
    const desIdx = parseInt(desiredRankEl.value, 10);
    const summonerVal = summonerEl.value.trim();

    if (desIdx <= curIdx) {
      errorRank.textContent = 'Hedef derece, mevcut derecenizden daha yüksek olmalıdır.';
      desiredRankEl.classList.add('is-invalid');
      isValid = false;
    } else {
      errorRank.textContent = '';
      desiredRankEl.classList.remove('is-invalid');
    }

    if (summonerVal.length < 3) {
      errorSummoner.textContent = 'Lütfen en az 3 karakterlik geçerli bir Sihirdar Adı giriniz.';
      summonerEl.classList.add('is-invalid');
      isValid = false;
    } else {
      errorSummoner.textContent = '';
      summonerEl.classList.remove('is-invalid');
    }

    if (!isValid) {
      feedbackBox.classList.add('hidden');
      return;
    }

    const serviceTitle = document.getElementById('summary-service').textContent;
    const totalText = document.getElementById('summary-total').textContent;
    feedbackBox.classList.remove('hidden');
    feedbackBox.textContent =
      'Sipariş talebiniz alındı! Paket: ' +
      serviceTitle +
      ' | Oyuncu: ' +
      summonerVal +
      ' | Rota: ' +
      RANK_NAMES[curIdx] +
      ' -> ' +
      RANK_NAMES[desIdx] +
      ' | Tahmini Tutar: ' +
      totalText +
      '. (Demo: sipariş gerçekte iletilmez.)';
  });
}

/* --------------------------------------------------------------------------
   7. Iletisim ve Booster Basvuru Formu Dogrulama (submit & input)
   -------------------------------------------------------------------------- */
function initContactForm() {
  const contactForm = document.getElementById('contact-form');
  if (!contactForm) return;

  const nameEl = document.getElementById('applicant-name');
  const emailEl = document.getElementById('applicant-email');
  const topicEl = document.getElementById('topic-select');
  const proofEl = document.getElementById('summoner-proof');
  const messageEl = document.getElementById('applicant-message');
  const charCounter = document.getElementById('char-counter');

  const errorName = document.getElementById('error-name');
  const errorEmail = document.getElementById('error-email');
  const errorProof = document.getElementById('error-proof');
  const errorMessage = document.getElementById('error-message');

  const feedbackBox = document.getElementById('contact-feedback');
  const submissionLog = document.getElementById('submission-log');

  if (messageEl && charCounter) {
    messageEl.addEventListener('input', () => {
      const len = messageEl.value.trim().length;
      charCounter.textContent = len + ' / 20 minimum karakter';
    });
  }

  contactForm.addEventListener('submit', (event) => {
    event.preventDefault();
    let isValid = true;

    const nameVal = nameEl.value.trim();
    const emailVal = emailEl.value.trim();
    const topicVal = topicEl.value;
    const proofVal = proofEl.value.trim();
    const messageVal = messageEl.value.trim();

    if (nameVal.length < 3) {
      errorName.textContent = 'Ad Soyad alanı en az 3 karakter olmalıdır.';
      nameEl.classList.add('is-invalid');
      isValid = false;
    } else {
      errorName.textContent = '';
      nameEl.classList.remove('is-invalid');
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(emailVal)) {
      errorEmail.textContent = 'Lütfen geçerli bir e-posta adresi giriniz.';
      emailEl.classList.add('is-invalid');
      isValid = false;
    } else {
      errorEmail.textContent = '';
      emailEl.classList.remove('is-invalid');
    }

    if (proofVal.length < 3) {
      errorProof.textContent = 'Lütfen sihirdar adınızı ve güncel liginizi belirtiniz.';
      proofEl.classList.add('is-invalid');
      isValid = false;
    } else {
      errorProof.textContent = '';
      proofEl.classList.remove('is-invalid');
    }

    if (messageVal.length < 20) {
      errorMessage.textContent = 'Mesajınız en az 20 karakter uzunluğunda olmalıdır.';
      messageEl.classList.add('is-invalid');
      isValid = false;
    } else {
      errorMessage.textContent = '';
      messageEl.classList.remove('is-invalid');
    }

    if (!isValid) {
      feedbackBox.classList.add('hidden');
      return;
    }

    feedbackBox.classList.remove('hidden');
    feedbackBox.textContent =
      'Teşekkürler ' +
      nameVal +
      '! "' +
      topicVal +
      '" konulu mesajınız alındı. (Demo: form verisi bir sunucuya gönderilmez.)';

    // Kullanici girdisini guvenli sekilde (textContent ile) ekrana ekle
    const logItem = document.createElement('div');
    logItem.classList.add('submission-item');

    const logTitle = document.createElement('strong');
    logTitle.textContent = topicVal + ' - ' + nameVal + ' (' + proofVal + ')';
    logItem.appendChild(logTitle);

    const logBody = document.createElement('p');
    logBody.classList.add('submission-item-body');
    logBody.textContent = messageVal;
    logItem.appendChild(logBody);

    submissionLog.prepend(logItem);
    contactForm.reset();
    if (charCounter) charCounter.textContent = '0 / 20 minimum karakter';
  });
}

/* --------------------------------------------------------------------------
   8. Sayfa Yuklendiginde Tum Modulleri Baslat
   -------------------------------------------------------------------------- */
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initMobileMenu();
  initServiceFilters();
  initOrderCalculator();
  fetchServicesData();
  initContactForm();
});

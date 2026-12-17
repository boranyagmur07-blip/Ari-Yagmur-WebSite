/**
 * ARI YAĞMUR Tarım — Kurumsal Web Sitesi Etkileşimleri
 * Sıfır bağımlılıklı, erişilebilir ve savunmacı Vanilla JavaScript.
 */
(function () {
  'use strict';

  // JS etkinleştirme sınıfını script yüklenir yüklenmez uygula
  document.documentElement.classList.add('js-ready');

  /**
   * 1. Kaydırma Görünürlük Animasyonları ([data-reveal])
   */
  function initScrollReveal() {
    const revealEls = document.querySelectorAll('[data-reveal]');
    if (!revealEls.length) {
      return;
    }

    const prefersReducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const revealAll = function () {
      revealEls.forEach(function (el) {
        el.classList.add('is-visible');
      });
    };

    if (prefersReducedMotion || typeof window.IntersectionObserver !== 'function') {
      revealAll();
      return;
    }

    const isInOrAboveViewport = function (el) {
      if (el.hidden || el.classList.contains('is-hidden')) {
        return false;
      }
      const rect = el.getBoundingClientRect();
      const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
      return rect.width > 0 && rect.height > 0 && rect.top <= viewportHeight * 0.96;
    };

    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.12,
        rootMargin: '0px 0px -40px 0px'
      }
    );

    const checkVisibleNow = function () {
      revealEls.forEach(function (el) {
        if (!el.classList.contains('is-visible') && isInOrAboveViewport(el)) {
          el.classList.add('is-visible');
          observer.unobserve(el);
        }
      });
    };

    revealEls.forEach(function (el) {
      if (isInOrAboveViewport(el)) {
        el.classList.add('is-visible');
      } else {
        observer.observe(el);
      }
    });

    // Görseller veya yazı tipleri yüklendikten sonra görünür alandaki öğeleri tekrar kontrol et
    window.addEventListener('load', checkVisibleNow, { once: true });
  }

  /**
   * 2. Yapışkan Üst Menü Gölgesi (#site-header) ve Aktif Bölüm Takibi (Scroll Spy)
   */
  function initHeaderAndScrollSpy() {
    const header = document.getElementById('site-header');
    const sections = Array.prototype.slice.call(
      document.querySelectorAll(
        '[id="hakkimizda"], [id="hizmetlerimiz"], [id="galeri"], [id="iletisim"]'
      )
    );
    const navLinks = Array.prototype.slice.call(
      document.querySelectorAll('.nav-link[href^="#"]')
    );

    let lastScrolledState = null;

    const updateHeaderShadow = function () {
      if (!header) {
        return;
      }
      const isScrolled = window.scrollY > 24;
      if (isScrolled !== lastScrolledState) {
        lastScrolledState = isScrolled;
        header.classList.toggle('is-scrolled', isScrolled);
      }
    };

    updateHeaderShadow();

    let activeSectionId = null;

    const setActiveNavLink = function (sectionId) {
      if (sectionId === activeSectionId) {
        return;
      }
      activeSectionId = sectionId;

      navLinks.forEach(function (link) {
        const href = link.getAttribute('href');
        const isMatch = Boolean(sectionId && href === '#' + sectionId);
        link.classList.toggle('is-active', isMatch);
        if (isMatch) {
          link.setAttribute('aria-current', 'location');
        } else {
          link.removeAttribute('aria-current');
        }
      });
    };

    const resolveActiveByPosition = function () {
      if (!sections.length) {
        return null;
      }

      const headerHeight = header ? header.offsetHeight : 80;
      const offset = headerHeight + 120;
      const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
      const docHeight = document.documentElement.scrollHeight;

      // Sayfanın en altına ulaşıldığında son bölümü etkinleştir
      if (window.scrollY > 120 && window.scrollY + viewportHeight >= docHeight - 24) {
        return sections[sections.length - 1].id;
      }

      // İlk gözlemlenen bölümün belirgin şekilde yukarısındaysak (Hero alanı) seçimi temizle
      if (sections[0].getBoundingClientRect().top > viewportHeight * 0.45) {
        return null;
      }

      let currentId = null;
      for (let i = 0; i < sections.length; i += 1) {
        if (sections[i].getBoundingClientRect().top <= offset) {
          currentId = sections[i].id;
        }
      }
      return currentId;
    };

    if (sections.length && navLinks.length) {
      const visibleSections = new Set();

      const syncActiveSection = function () {
        const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
        const docHeight = document.documentElement.scrollHeight;

        if (window.scrollY > 120 && window.scrollY + viewportHeight >= docHeight - 24) {
          setActiveNavLink(sections[sections.length - 1].id);
          return;
        }

        if (visibleSections.size > 0) {
          for (let i = 0; i < sections.length; i += 1) {
            if (visibleSections.has(sections[i].id)) {
              setActiveNavLink(sections[i].id);
              return;
            }
          }
        }

        setActiveNavLink(resolveActiveByPosition());
      };

      if (typeof window.IntersectionObserver === 'function') {
        const spyObserver = new IntersectionObserver(
          function (entries) {
            entries.forEach(function (entry) {
              if (entry.isIntersecting) {
                visibleSections.add(entry.target.id);
              } else {
                visibleSections.delete(entry.target.id);
              }
            });

            syncActiveSection();
          },
          {
            rootMargin: '-20% 0px -55% 0px',
            threshold: 0
          }
        );

        sections.forEach(function (section) {
          spyObserver.observe(section);
        });
      }

      navLinks.forEach(function (link) {
        link.addEventListener('click', function () {
          const href = link.getAttribute('href');
          if (href && href.length > 1) {
            setActiveNavLink(href.slice(1));
          }
        });
      });

      syncActiveSection();

      let scrollTicking = false;
      const handleScroll = function () {
        if (scrollTicking) {
          return;
        }
        scrollTicking = true;
        window.requestAnimationFrame(function () {
          scrollTicking = false;
          updateHeaderShadow();
          syncActiveSection();
        });
      };

      window.addEventListener('scroll', handleScroll, { passive: true });
      return;
    }

    if (header) {
      let headerTicking = false;
      const handleHeaderOnlyScroll = function () {
        if (headerTicking) {
          return;
        }
        headerTicking = true;
        window.requestAnimationFrame(function () {
          headerTicking = false;
          updateHeaderShadow();
        });
      };

      window.addEventListener('scroll', handleHeaderOnlyScroll, { passive: true });
    }
  }

  /**
   * 3. Mobil Menü Kontrolü (#nav-toggle, #mobile-nav)
   */
  function initMobileMenu(isLightboxOpen) {
    const navToggle = document.getElementById('nav-toggle');
    const mobileNav = document.getElementById('mobile-nav');
    const header = document.getElementById('site-header');

    if (!navToggle || !mobileNav) {
      return;
    }

    const openMenu = function () {
      mobileNav.hidden = false;
      navToggle.classList.add('is-open');
      navToggle.setAttribute('aria-expanded', 'true');
      navToggle.setAttribute('aria-label', 'Menüyü kapat');
    };

    const closeMenu = function (returnFocus) {
      if (mobileNav.hidden && !navToggle.classList.contains('is-open')) {
        return;
      }
      mobileNav.hidden = true;
      navToggle.classList.remove('is-open');
      navToggle.setAttribute('aria-expanded', 'false');
      navToggle.setAttribute('aria-label', 'Menüyü aç');

      if (returnFocus === true) {
        navToggle.focus();
      }
    };

    navToggle.addEventListener('click', function () {
      if (mobileNav.hidden) {
        openMenu();
      } else {
        closeMenu(false);
      }
    });

    mobileNav.addEventListener('click', function (event) {
      const target = event.target;
      if (target && typeof target.closest === 'function' && target.closest('.mobile-nav__link, a')) {
        closeMenu(false);
      }
    });

    document.addEventListener('click', function (event) {
      if (mobileNav.hidden) {
        return;
      }
      const target = event.target;
      if (header) {
        if (!header.contains(target)) {
          closeMenu(false);
        }
      } else if (!mobileNav.contains(target) && !navToggle.contains(target)) {
        closeMenu(false);
      }
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !mobileNav.hidden) {
        if (typeof isLightboxOpen === 'function' && isLightboxOpen()) {
          return;
        }
        event.preventDefault();
        closeMenu(true);
      }
    });

    const handleResize = function () {
      if (window.innerWidth >= 960 && !mobileNav.hidden) {
        closeMenu(false);
      }
    };

    window.addEventListener('resize', handleResize, { passive: true });
    handleResize();
  }

  /**
   * 4. Galeri Kategori Filtreleme (.filter-btn, .gallery-card)
   */
  function initGalleryFilters() {
    const filterButtons = document.querySelectorAll('.filter-btn[data-filter]');
    const galleryCards = document.querySelectorAll('.gallery-card[data-category]');

    if (!filterButtons.length || !galleryCards.length) {
      return;
    }

    const applyFilter = function (activeBtn) {
      const filter = activeBtn.dataset.filter || 'all';

      filterButtons.forEach(function (btn) {
        const isActive = btn === activeBtn;
        btn.classList.toggle('is-active', isActive);
        btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
      });

      galleryCards.forEach(function (card) {
        const matches = filter === 'all' || card.dataset.category === filter;
        if (matches) {
          card.hidden = false;
          card.classList.remove('is-hidden');
          card.classList.add('is-visible');
        } else {
          card.hidden = true;
          card.classList.add('is-hidden');
        }
      });
    };

    filterButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyFilter(btn);
      });
    });
  }

  /**
   * 5. Erişilebilir Tam Ekran Görsel Görüntüleyici (#lightbox)
   */
  function initLightbox() {
    const lightbox = document.getElementById('lightbox');
    const lightboxImg = document.getElementById('lightbox-img');

    if (!lightbox || !lightboxImg) {
      return {
        isOpen: function () {
          return false;
        }
      };
    }

    const captionEl = document.getElementById('lightbox-caption');
    const categoryEl = document.getElementById('lightbox-category');
    const counterEl = document.getElementById('lightbox-counter');
    const prevBtn = document.getElementById('lightbox-prev');
    const nextBtn = document.getElementById('lightbox-next');
    const zoomBtn = document.getElementById('lightbox-zoom');
    const closeBtn = document.getElementById('lightbox-close');
    const imgWrap = lightbox.querySelector('.lightbox__img-wrap');
    const stageEl = lightbox.querySelector('.lightbox__stage') || lightbox;
    const closeTriggers = lightbox.querySelectorAll('[data-lightbox-close]');

    let items = [];
    let currentIndex = 0;
    let isStandaloneMode = false;
    let isZoomed = false;
    let lastFocusedElement = null;
    let previousBodyOverflow = '';
    let justSwiped = false;

    const isOpen = function () {
      return !lightbox.hidden;
    };

    const extractItemData = function (triggerEl) {
      const card =
        typeof triggerEl.closest === 'function' ? triggerEl.closest('.gallery-card') : null;
      const thumbImg = triggerEl.querySelector('img');
      const cardCaption = card ? card.querySelector('.gallery-card__caption') : null;
      const cardTag = card ? card.querySelector('.gallery-card__tag') : null;

      const src =
        triggerEl.dataset.src ||
        (thumbImg ? thumbImg.getAttribute('src') : '') ||
        '';
      const caption =
        triggerEl.dataset.caption ||
        (cardCaption ? cardCaption.textContent.trim() : '') ||
        (thumbImg ? thumbImg.getAttribute('alt') || '' : '');
      const category =
        triggerEl.dataset.categoryLabel ||
        (cardTag ? cardTag.textContent.trim() : '') ||
        '';
      const alt =
        (thumbImg ? thumbImg.getAttribute('alt') : '') ||
        caption ||
        'ARI YAĞMUR görseli';
      const zoomable = triggerEl.dataset.zoomable === 'true';

      return {
        src: src,
        caption: caption,
        category: category,
        alt: alt,
        zoomable: zoomable
      };
    };

    const updateZoomButtonLabel = function (zoomed) {
      if (!zoomBtn) {
        return;
      }

      const labelText = zoomed ? 'Uzaklaştır' : 'Yakınlaştır';
      zoomBtn.setAttribute('aria-pressed', zoomed ? 'true' : 'false');
      zoomBtn.setAttribute('aria-label', labelText);
      zoomBtn.setAttribute('title', labelText);
      zoomBtn.classList.toggle('is-active', zoomed);

      // İçerideki SVG ikonunu koruyarak yalnızca metin etiketini güncelle
      const labelSpan = zoomBtn.querySelector('[data-zoom-label]');
      if (labelSpan) {
        labelSpan.textContent = labelText;
        return;
      }

      const childSpans = zoomBtn.querySelectorAll('span');
      for (let i = 0; i < childSpans.length; i += 1) {
        if (!childSpans[i].querySelector('svg') && childSpans[i].textContent.trim().length > 0) {
          childSpans[i].textContent = labelText;
          return;
        }
      }

      for (let i = 0; i < zoomBtn.childNodes.length; i += 1) {
        const node = zoomBtn.childNodes[i];
        if (node.nodeType === 3 && node.nodeValue.trim().length > 0) {
          node.nodeValue = ' ' + labelText;
          return;
        }
      }

      if (!zoomBtn.querySelector('svg')) {
        zoomBtn.textContent = labelText;
      }
    };

    const setZoom = function (nextZoomed) {
      isZoomed = Boolean(nextZoomed);
      if (imgWrap) {
        imgWrap.classList.toggle('is-zoomed', isZoomed);
        if (isZoomed) {
          window.requestAnimationFrame(function () {
            if (imgWrap && isZoomed) {
              imgWrap.scrollTop = 0;
              imgWrap.scrollLeft = Math.max(
                0,
                Math.round((imgWrap.scrollWidth - imgWrap.clientWidth) / 2)
              );
            }
          });
        } else {
          imgWrap.scrollTop = 0;
          imgWrap.scrollLeft = 0;
        }
      }
      updateZoomButtonLabel(isZoomed);
    };

    const preloadAdjacent = function () {
      if (items.length <= 1) {
        return;
      }
      const nextIdx = (currentIndex + 1) % items.length;
      const prevIdx = (currentIndex - 1 + items.length) % items.length;

      if (items[nextIdx] && items[nextIdx].src) {
        const nextPreload = new Image();
        nextPreload.src = items[nextIdx].src;
      }
      if (prevIdx !== nextIdx && items[prevIdx] && items[prevIdx].src) {
        const prevPreload = new Image();
        prevPreload.src = items[prevIdx].src;
      }
    };

    const renderSlide = function (index) {
      if (!items.length) {
        return;
      }

      currentIndex = ((index % items.length) + items.length) % items.length;
      const item = items[currentIndex];

      setZoom(false);

      lightboxImg.src = item.src;
      lightboxImg.alt = item.alt;

      if (captionEl) {
        captionEl.textContent = item.caption;
      }

      if (categoryEl) {
        categoryEl.textContent = item.category;
        categoryEl.hidden = !item.category;
      }

      const hasMultiple = items.length > 1;

      if (counterEl) {
        if (isStandaloneMode && !hasMultiple) {
          counterEl.textContent = '';
          counterEl.hidden = true;
        } else {
          counterEl.textContent = currentIndex + 1 + ' / ' + items.length;
          counterEl.hidden = false;
        }
      }

      if (prevBtn) {
        prevBtn.hidden = !hasMultiple;
      }
      if (nextBtn) {
        nextBtn.hidden = !hasMultiple;
      }

      if (zoomBtn) {
        zoomBtn.hidden = false;
        zoomBtn.classList.toggle('is-zoomable-highlight', item.zoomable);
      }

      preloadAdjacent();
    };

    const openLightbox = function (slideList, startIndex, triggerEl, standalone) {
      if (!slideList || !slideList.length) {
        return;
      }

      const wasClosed = !isOpen();
      if (wasClosed) {
        lastFocusedElement = triggerEl || document.activeElement;
        previousBodyOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
      }

      items = slideList;
      isStandaloneMode = Boolean(standalone);
      renderSlide(startIndex || 0);

      lightbox.hidden = false;
      lightbox.classList.add('is-open');

      if (closeBtn) {
        closeBtn.focus();
      } else {
        lightbox.setAttribute('tabindex', '-1');
        lightbox.focus();
      }
    };

    const closeLightbox = function () {
      if (!isOpen()) {
        return;
      }

      setZoom(false);
      lightbox.hidden = true;
      lightbox.classList.remove('is-open');
      document.body.style.overflow = previousBodyOverflow;

      lightboxImg.removeAttribute('src');
      lightboxImg.alt = '';

      if (
        lastFocusedElement &&
        typeof lastFocusedElement.focus === 'function' &&
        document.contains(lastFocusedElement)
      ) {
        lastFocusedElement.focus();
      }
      lastFocusedElement = null;
    };

    const getVisibleGalleryTriggers = function () {
      const allTriggers = Array.prototype.slice.call(
        document.querySelectorAll('[data-lightbox-item]')
      );
      return allTriggers.filter(function (el) {
        const card = typeof el.closest === 'function' ? el.closest('.gallery-card') : null;
        if (!card) {
          return !el.hidden;
        }
        return !card.hidden && !card.classList.contains('is-hidden');
      });
    };

    // Olay delegasyonu ile galeri ve bağımsız tetikleyicileri dinle
    document.addEventListener('click', function (event) {
      const target = event.target;
      if (!target || typeof target.closest !== 'function') {
        return;
      }

      const galleryItemTrigger = target.closest('[data-lightbox-item]');
      if (galleryItemTrigger) {
        event.preventDefault();
        const visibleTriggers = getVisibleGalleryTriggers();
        const slideList = visibleTriggers.map(extractItemData);
        const startIdx = visibleTriggers.indexOf(galleryItemTrigger);
        if (slideList.length && startIdx !== -1) {
          openLightbox(slideList, startIdx, galleryItemTrigger, false);
        } else {
          openLightbox([extractItemData(galleryItemTrigger)], 0, galleryItemTrigger, true);
        }
        return;
      }

      const standaloneTrigger = target.closest('[data-lightbox-trigger]');
      if (standaloneTrigger) {
        event.preventDefault();
        const data = extractItemData(standaloneTrigger);
        if (data.src) {
          openLightbox([data], 0, standaloneTrigger, true);
        }
      }
    });

    closeTriggers.forEach(function (el) {
      el.addEventListener('click', function () {
        closeLightbox();
      });
    });

    if (closeBtn && !closeBtn.hasAttribute('data-lightbox-close')) {
      closeBtn.addEventListener('click', function () {
        closeLightbox();
      });
    }

    if (prevBtn) {
      prevBtn.addEventListener('click', function () {
        if (items.length > 1) {
          renderSlide(currentIndex - 1);
        }
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', function () {
        if (items.length > 1) {
          renderSlide(currentIndex + 1);
        }
      });
    }

    if (zoomBtn) {
      zoomBtn.addEventListener('click', function () {
        setZoom(!isZoomed);
      });
    }

    lightboxImg.addEventListener('click', function () {
      if (justSwiped) {
        return;
      }
      setZoom(!isZoomed);
    });

    // Klavye kısayolları ve odak döngüsü (Focus Trap)
    document.addEventListener('keydown', function (event) {
      if (!isOpen()) {
        return;
      }

      if (event.key === 'Escape') {
        event.preventDefault();
        closeLightbox();
        return;
      }

      if (event.key === 'ArrowLeft' && items.length > 1) {
        event.preventDefault();
        renderSlide(currentIndex - 1);
        return;
      }

      if (event.key === 'ArrowRight' && items.length > 1) {
        event.preventDefault();
        renderSlide(currentIndex + 1);
        return;
      }

      if (event.key === 'Tab') {
        const focusable = Array.prototype.slice
          .call(
            lightbox.querySelectorAll(
              'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
            )
          )
          .filter(function (el) {
            return !el.hidden && el.offsetParent !== null;
          });

        if (!focusable.length) {
          return;
        }

        const firstEl = focusable[0];
        const lastEl = focusable[focusable.length - 1];

        if (event.shiftKey) {
          if (document.activeElement === firstEl || !lightbox.contains(document.activeElement)) {
            event.preventDefault();
            lastEl.focus();
          }
        } else if (document.activeElement === lastEl || !lightbox.contains(document.activeElement)) {
          event.preventDefault();
          firstEl.focus();
        }
      }
    });

    // Dokunmatik kaydırma (Swipe) desteği — yakınlaştırılmamış durumdayken
    let touchStartX = 0;
    let touchStartY = 0;
    let isTrackingSwipe = false;

    stageEl.addEventListener(
      'touchstart',
      function (event) {
        if (isZoomed || items.length <= 1 || !event.touches || event.touches.length !== 1) {
          isTrackingSwipe = false;
          return;
        }
        touchStartX = event.touches[0].clientX;
        touchStartY = event.touches[0].clientY;
        isTrackingSwipe = true;
      },
      { passive: true }
    );

    stageEl.addEventListener(
      'touchcancel',
      function () {
        isTrackingSwipe = false;
      },
      { passive: true }
    );

    stageEl.addEventListener(
      'touchend',
      function (event) {
        if (!isTrackingSwipe || isZoomed || items.length <= 1) {
          isTrackingSwipe = false;
          return;
        }
        isTrackingSwipe = false;

        const touch = event.changedTouches && event.changedTouches[0];
        if (!touch) {
          return;
        }

        const deltaX = touch.clientX - touchStartX;
        const deltaY = touch.clientY - touchStartY;

        if (Math.abs(deltaX) >= 50 && Math.abs(deltaX) > Math.abs(deltaY) * 1.2) {
          justSwiped = true;
          window.setTimeout(function () {
            justSwiped = false;
          }, 300);

          if (deltaX < 0) {
            renderSlide(currentIndex + 1);
          } else {
            renderSlide(currentIndex - 1);
          }
        }
      },
      { passive: true }
    );

    return {
      isOpen: isOpen
    };
  }

  /**
   * 6. Adres Kopyalama Yardımcısı (#copy-address-btn, #copy-feedback)
   */
  function initCopyAddress() {
    const copyBtn = document.getElementById('copy-address-btn');
    const copyFeedback = document.getElementById('copy-feedback');

    if (!copyBtn) {
      return;
    }

    let feedbackTimer = null;

    const showFeedback = function (message, isSuccess) {
      if (feedbackTimer) {
        window.clearTimeout(feedbackTimer);
      }

      if (copyFeedback) {
        copyFeedback.textContent = message;
        copyFeedback.classList.toggle('is-visible', Boolean(message));
      }

      copyBtn.classList.toggle('is-copied', Boolean(isSuccess));

      feedbackTimer = window.setTimeout(function () {
        if (copyFeedback) {
          copyFeedback.textContent = '';
          copyFeedback.classList.remove('is-visible');
        }
        copyBtn.classList.remove('is-copied');
        feedbackTimer = null;
      }, 2500);
    };

    const focusSafely = function (el) {
      if (!el || typeof el.focus !== 'function') {
        return;
      }
      try {
        el.focus({ preventScroll: true });
      } catch (err) {
        el.focus();
      }
    };

    const fallbackCopyText = function (text) {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.top = '-9999px';
      textarea.style.left = '-9999px';
      textarea.style.opacity = '0';

      document.body.appendChild(textarea);
      focusSafely(textarea);
      textarea.select();
      textarea.setSelectionRange(0, text.length);

      let copied = false;
      try {
        copied = document.execCommand('copy');
      } catch (err) {
        copied = false;
      }

      document.body.removeChild(textarea);
      focusSafely(copyBtn);
      return copied;
    };

    const copyText = function (text) {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        return navigator.clipboard.writeText(text).then(
          function () {
            return true;
          },
          function () {
            return fallbackCopyText(text);
          }
        );
      }
      return Promise.resolve(fallbackCopyText(text));
    };

    copyBtn.addEventListener('click', function () {
      const addressText = (copyBtn.dataset.copyText || '').trim();
      if (!addressText) {
        return;
      }

      copyText(addressText).then(function (ok) {
        if (ok) {
          showFeedback('Adres kopyalandı!', true);
        } else {
          showFeedback('Kopyalama desteklenmiyor, adresi seçebilirsiniz.', false);
        }
      });
    });
  }

  /**
   * Tüm modülleri başlat
   */
  function init() {
    initScrollReveal();
    initHeaderAndScrollSpy();
    const lightboxApi = initLightbox();
    initMobileMenu(lightboxApi.isOpen);
    initGalleryFilters();
    initCopyAddress();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();

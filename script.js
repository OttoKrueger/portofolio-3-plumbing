/* ═══════════════════════════════════════════════════════════
   CALDWELL PLUMBING & HEATING — SCRIPTS
   script.js
   ═══════════════════════════════════════════════════════════ */

'use strict';

/* ─── UTILITY ───────────────────────────────────────────── */
const qs  = (sel, ctx = document) => ctx.querySelector(sel);
const qsa = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];


/* ─── 1. FOOTER YEAR ────────────────────────────────────── */
const yearEl = qs('#footerYear');
if (yearEl) yearEl.textContent = new Date().getFullYear();


/* ─── 2. EMERGENCY BANNER ───────────────────────────────── */
(function initBanner() {
  const banner   = qs('#emergencyBanner');
  const closeBtn = qs('#closeBanner');
  const header   = qs('#header');

  if (!banner || !closeBtn || !header) return;

  let dismissed = false;
  let bannerH   = banner.offsetHeight; // cached; updated on resize

  // Keep header flush under the banner as it scrolls off screen.
  // Once scrollY >= bannerH the header is naturally at top:0.
  // While dismissed the header always stays at top:0.
  function updateHeaderTop() {
    if (dismissed) {
      header.style.top = '0';
      return;
    }
    const top = Math.max(0, bannerH - window.scrollY);
    header.style.top = top + 'px';
  }

  // Set initial position before first paint
  updateHeaderTop();

  // Scroll: drive header position — no CSS transition needed here (JS-linked)
  window.addEventListener('scroll', updateHeaderTop, { passive: true });

  // Resize: re-measure banner height (text may reflow)
  window.addEventListener('resize', () => {
    if (!dismissed) {
      bannerH = banner.offsetHeight;
      updateHeaderTop();
    }
  }, { passive: true });

  // Dismiss: slide banner up; animate header to top:0 using a temporary class
  // so the top transition never fires during scroll-linked movement.
  closeBtn.addEventListener('click', () => {
    dismissed = true;
    banner.classList.add('is-hidden');
    header.classList.add('is-dismissing-banner');
    header.style.top = '0';

    // Remove the transition class once the top animation completes
    function onHeaderTransitionEnd(e) {
      if (e.propertyName === 'top') {
        header.classList.remove('is-dismissing-banner');
        header.removeEventListener('transitionend', onHeaderTransitionEnd);
      }
    }
    header.addEventListener('transitionend', onHeaderTransitionEnd);

    // Hide banner from accessibility tree after it collapses
    banner.addEventListener('transitionend', () => {
      banner.setAttribute('hidden', '');
    }, { once: true });
  });
})();


/* ─── 3. STICKY HEADER ──────────────────────────────────── */
(function initHeader() {
  const header = qs('#header');
  if (!header) return;

  let lastScroll = 0;

  function onScroll() {
    const y = window.scrollY;
    header.classList.toggle('scrolled', y > 60);
    lastScroll = y;
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll(); // run on load
})();


/* ─── 4. MOBILE MENU ────────────────────────────────────── */
(function initMobileMenu() {
  const hamburger = qs('#hamburger');
  const menu      = qs('#mobileMenu');
  if (!hamburger || !menu) return;

  let isOpen = false;

  function openMenu() {
    isOpen = true;
    hamburger.classList.add('is-active');
    hamburger.setAttribute('aria-expanded', 'true');
    hamburger.setAttribute('aria-label', 'Close navigation menu');
    menu.removeAttribute('hidden');
    document.body.style.overflow = 'hidden';
    // focus first link
    const firstLink = qs('.mobile-menu__link', menu);
    if (firstLink) setTimeout(() => firstLink.focus(), 50);
  }

  function closeMenu() {
    isOpen = false;
    hamburger.classList.remove('is-active');
    hamburger.setAttribute('aria-expanded', 'false');
    hamburger.setAttribute('aria-label', 'Open navigation menu');
    menu.setAttribute('hidden', '');
    document.body.style.overflow = '';
  }

  hamburger.addEventListener('click', () => {
    isOpen ? closeMenu() : openMenu();
  });

  // Close on nav link click
  qsa('.mobile-menu__link', menu).forEach(link => {
    link.addEventListener('click', closeMenu);
  });

  // Close on Escape
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && isOpen) closeMenu();
  });

  // Close on outside click
  menu.addEventListener('click', e => {
    if (e.target === menu) closeMenu();
  });
})();


/* ─── 5. SCROLL REVEAL ──────────────────────────────────── */
(function initReveal() {
  const elements = qsa('.reveal');
  if (!elements.length) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
  );

  elements.forEach(el => observer.observe(el));
})();


/* ─── 6. COUNTER ANIMATION ──────────────────────────────── */
(function initCounters() {
  const statNumbers = qsa('.stat__number[data-target]');
  if (!statNumbers.length) return;

  function animateCounter(el) {
    const target      = parseInt(el.dataset.target, 10);
    const isDecimal   = el.classList.contains('stat__number--decimal');
    const duration    = 1800; // ms
    const startTime   = performance.now();

    // Easing: ease-out cubic
    function easeOut(t) {
      return 1 - Math.pow(1 - t, 3);
    }

    function tick(now) {
      const elapsed  = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const value    = Math.round(easeOut(progress) * target);

      if (isDecimal) {
        // target 49 → display as 4.9
        el.textContent = (value / 10).toFixed(1);
      } else {
        el.textContent = value.toLocaleString('en-GB');
      }

      if (progress < 1) requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.5 }
  );

  statNumbers.forEach(el => observer.observe(el));
})();


/* ─── 7. FAQ ACCORDION ──────────────────────────────────── */
(function initFAQ() {
  const questions = qsa('.faq-question');
  if (!questions.length) return;

  questions.forEach(btn => {
    btn.addEventListener('click', () => {
      const isExpanded = btn.getAttribute('aria-expanded') === 'true';
      const answerId   = btn.getAttribute('aria-controls');
      const answer     = qs('#' + answerId);

      if (!answer) return;

      // Close all others
      questions.forEach(otherBtn => {
        if (otherBtn !== btn) {
          otherBtn.setAttribute('aria-expanded', 'false');
          const otherId     = otherBtn.getAttribute('aria-controls');
          const otherAnswer = qs('#' + otherId);
          if (otherAnswer) {
            otherAnswer.setAttribute('hidden', '');
            otherAnswer.style.maxHeight = '';
          }
        }
      });

      // Toggle current
      if (isExpanded) {
        btn.setAttribute('aria-expanded', 'false');
        answer.setAttribute('hidden', '');
      } else {
        btn.setAttribute('aria-expanded', 'true');
        answer.removeAttribute('hidden');
      }
    });
  });
})();


/* ─── 8. TESTIMONIAL CAROUSEL ───────────────────────────── */
(function initCarousel() {
  const track    = qs('#testimonialsTrack');
  const prevBtn  = qs('#carouselPrev');
  const nextBtn  = qs('#carouselNext');
  const dotsWrap = qs('#carouselDots');

  if (!track || !prevBtn || !nextBtn || !dotsWrap) return;

  const cards      = qsa('.testimonial-card', track);
  const total      = cards.length;
  let   current    = 0;
  let   autoTimer  = null;

  // Determine how many cards are visible at current viewport
  function visibleCount() {
    const w = window.innerWidth;
    if (w >= 1100) return 3;
    if (w >= 700)  return 2;
    return 1;
  }

  // Build dots
  function buildDots() {
    dotsWrap.innerHTML = '';
    const pages = Math.ceil(total / visibleCount());
    for (let i = 0; i < pages; i++) {
      const dot = document.createElement('button');
      dot.className  = 'carousel-dot' + (i === 0 ? ' is-active' : '');
      dot.setAttribute('role', 'tab');
      dot.setAttribute('aria-label', `Go to reviews page ${i + 1}`);
      dot.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
      dot.dataset.index = i;
      dot.addEventListener('click', () => goTo(i));
      dotsWrap.appendChild(dot);
    }
  }

  // Update dot states
  function updateDots() {
    const page = Math.floor(current / visibleCount());
    qsa('.carousel-dot', dotsWrap).forEach((dot, i) => {
      dot.classList.toggle('is-active', i === page);
      dot.setAttribute('aria-selected', i === page ? 'true' : 'false');
    });
  }

  // Move to card index
  function goTo(pageIndex) {
    const vc     = visibleCount();
    current      = Math.min(pageIndex * vc, total - vc);
    current      = Math.max(current, 0);

    // Calculate card width including gap
    const card    = cards[0];
    const gap     = 24; // 1.5rem in px
    const offset  = (card.offsetWidth + gap) * current;

    track.style.transform = `translateX(-${offset}px)`;
    updateDots();
    updateArrows();
  }

  function updateArrows() {
    const vc = visibleCount();
    prevBtn.disabled = current === 0;
    nextBtn.disabled = current >= total - vc;
    prevBtn.style.opacity = current === 0          ? '0.4' : '1';
    nextBtn.style.opacity = current >= total - vc  ? '0.4' : '1';
  }

  function goNext() {
    const vc = visibleCount();
    if (current < total - vc) {
      goTo(Math.floor(current / vc) + 1);
    } else {
      goTo(0); // wrap
    }
  }

  function goPrev() {
    const vc = visibleCount();
    if (current > 0) {
      goTo(Math.floor(current / vc) - 1);
    } else {
      goTo(Math.ceil(total / vc) - 1); // wrap
    }
  }

  // Auto-play
  function startAuto() {
    autoTimer = setInterval(goNext, 5500);
  }

  function stopAuto() {
    clearInterval(autoTimer);
  }

  prevBtn.addEventListener('click', () => { stopAuto(); goPrev(); startAuto(); });
  nextBtn.addEventListener('click', () => { stopAuto(); goNext(); startAuto(); });

  // Swipe support
  let touchStartX = 0;
  track.addEventListener('touchstart', e => {
    touchStartX = e.touches[0].clientX;
  }, { passive: true });

  track.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(dx) > 50) {
      stopAuto();
      dx < 0 ? goNext() : goPrev();
      startAuto();
    }
  });

  // Keyboard nav
  track.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft')  { stopAuto(); goPrev(); startAuto(); }
    if (e.key === 'ArrowRight') { stopAuto(); goNext(); startAuto(); }
  });

  // Pause on hover/focus
  track.addEventListener('mouseenter', stopAuto);
  track.addEventListener('mouseleave', startAuto);

  // Rebuild on resize
  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      buildDots();
      goTo(0);
    }, 200);
  });

  // Init
  buildDots();
  goTo(0);
  startAuto();
})();


/* ─── 9. CONTACT FORM ───────────────────────────────────── */
(function initContactForm() {
  const form    = qs('#contactForm');
  const success = qs('#formSuccess');
  if (!form || !success) return;

  function showError(input, msg) {
    input.style.borderColor = '#e53e3e';
    input.setAttribute('aria-invalid', 'true');
    // Remove existing error if any
    const existing = input.parentElement.querySelector('.field-error');
    if (existing) existing.remove();
    const err = document.createElement('span');
    err.className  = 'field-error';
    err.style.cssText = 'display:block;font-size:0.78rem;color:#e53e3e;margin-top:0.25rem;';
    err.textContent = msg;
    input.parentElement.appendChild(err);
  }

  function clearErrors() {
    qsa('[aria-invalid]', form).forEach(el => {
      el.style.borderColor = '';
      el.removeAttribute('aria-invalid');
    });
    qsa('.field-error', form).forEach(el => el.remove());
  }

  function validate() {
    let valid = true;

    const name    = qs('#contactName', form);
    const phone   = qs('#contactPhone', form);
    const email   = qs('#contactEmail', form);
    const service = qs('#contactService', form);

    if (!name.value.trim()) {
      showError(name, 'Please enter your name.');
      valid = false;
    }

    if (!phone.value.trim()) {
      showError(phone, 'Please enter a phone number.');
      valid = false;
    }

    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email.value.trim() || !emailRe.test(email.value)) {
      showError(email, 'Please enter a valid email address.');
      valid = false;
    }

    if (!service.value) {
      showError(service, 'Please select a service.');
      valid = false;
    }

    return valid;
  }

  form.addEventListener('submit', e => {
    e.preventDefault();
    clearErrors();

    if (!validate()) return;

    // Simulate async submission
    const submitBtn = qs('[type="submit"]', form);
    submitBtn.disabled   = true;
    submitBtn.textContent = 'Sending…';

    setTimeout(() => {
      form.setAttribute('hidden', '');
      success.removeAttribute('hidden');
      success.focus();
    }, 900);
  });

  // Live validation on blur
  qsa('input, select, textarea', form).forEach(field => {
    field.addEventListener('blur', () => {
      if (field.hasAttribute('required') && !field.value.trim()) {
        // light warning on blur, cleared on next submit attempt
      }
      // Clear red border once the user starts typing
      field.addEventListener('input', () => {
        field.style.borderColor = '';
        field.removeAttribute('aria-invalid');
        const err = field.parentElement.querySelector('.field-error');
        if (err) err.remove();
      }, { once: true });
    });
  });
})();


/* ─── 10. HERO QUICK FORM ───────────────────────────────── */
(function initHeroForm() {
  const form = qs('.hero__form');
  if (!form) return;

  form.addEventListener('submit', e => {
    e.preventDefault();
    const btn = qs('[type="submit"]', form);
    btn.disabled    = true;
    btn.textContent = 'Sending…';

    setTimeout(() => {
      btn.textContent  = '✓ We\'ll call you shortly!';
      btn.style.background = '#22c55e';
      btn.style.borderColor = '#22c55e';
      setTimeout(() => {
        btn.textContent   = 'Request a Callback →';
        btn.style.background = '';
        btn.style.borderColor = '';
        btn.disabled = false;
        form.reset();
      }, 3500);
    }, 800);
  });
})();


/* ─── 11. SMOOTH SCROLL FOR ANCHOR LINKS ────────────────── */
(function initSmoothScroll() {
  document.addEventListener('click', e => {
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;

    const id = link.getAttribute('href').slice(1);
    if (!id) return;

    const target = qs('#' + id);
    if (!target) return;

    e.preventDefault();

    const header     = qs('#header');
    const headerH    = header ? header.offsetHeight : 0;
    const targetTop  = target.getBoundingClientRect().top + window.scrollY - headerH - 16;

    window.scrollTo({ top: targetTop, behavior: 'smooth' });

    // Update focus for accessibility
    target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
    target.addEventListener('blur', () => target.removeAttribute('tabindex'), { once: true });
  });
})();


/* ─── 12. ACTIVE NAV LINK ON SCROLL ─────────────────────── */
(function initActiveNav() {
  const sections = qsa('main section[id]');
  const navLinks = qsa('.nav__link');

  if (!sections.length || !navLinks.length) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const id = entry.target.id;
          navLinks.forEach(link => {
            const href = link.getAttribute('href').slice(1);
            link.classList.toggle('is-active', href === id);
            // subtle styling for active link — class hooks into CSS
          });
        }
      });
    },
    {
      rootMargin: '-30% 0px -60% 0px',
      threshold: 0
    }
  );

  sections.forEach(s => observer.observe(s));
})();

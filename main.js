/* ============================
   AURUM STUDIO – main.js
   ============================ */

// ── Header: scroll effect ──────────────────────────────────
const header = document.getElementById('header');
window.addEventListener('scroll', () => {
  header.classList.toggle('scrolled', window.scrollY > 40);
}, { passive: true });

// ── Mobile hamburger ───────────────────────────────────────
const hamburger = document.getElementById('hamburger');
const nav = document.querySelector('.nav');

hamburger.addEventListener('click', () => {
  const isOpen = hamburger.classList.toggle('open');
  nav.classList.toggle('open', isOpen);
  hamburger.setAttribute('aria-expanded', String(isOpen));
  document.body.style.overflow = isOpen ? 'hidden' : '';
});

// Close nav when a link is clicked
nav.querySelectorAll('.nav__link, .btn').forEach(link => {
  link.addEventListener('click', () => {
    hamburger.classList.remove('open');
    nav.classList.remove('open');
    hamburger.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  });
});

// ── Particle generator ─────────────────────────────────────
(function createParticles() {
  const container = document.getElementById('particles');
  if (!container) return;
  const COUNT = 28;
  for (let i = 0; i < COUNT; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    p.style.cssText = `
      left: ${Math.random() * 100}%;
      top: ${40 + Math.random() * 55}%;
      width: ${1 + Math.random() * 3}px;
      height: ${1 + Math.random() * 3}px;
      --dur: ${4 + Math.random() * 8}s;
      --delay: ${Math.random() * 6}s;
      opacity: 0;
    `;
    container.appendChild(p);
  }
})();

// ── Scroll reveal ──────────────────────────────────────────
(function initReveal() {
  // Add reveal class to elements we want to animate
  const selectors = [
    '.about__image-wrap',
    '.about__text',
    '.portfolio-card',
    '.review-card',
    '.contact__info',
    '.contact__form',
    '.section-header',
  ];

  selectors.forEach((sel, si) => {
    document.querySelectorAll(sel).forEach((el, i) => {
      el.classList.add('reveal');
      const delayClass = ['', 'reveal--delay-1', 'reveal--delay-2', 'reveal--delay-3'][i % 4];
      if (delayClass) el.classList.add(delayClass);
    });
  });

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

  document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
})();

// ── FAQ: close others when one opens ──────────────────────
document.querySelectorAll('.faq-item').forEach(item => {
  item.addEventListener('toggle', function () {
    if (this.open) {
      document.querySelectorAll('.faq-item').forEach(other => {
        if (other !== this) other.removeAttribute('open');
      });
    }
  });
});

// ── Toast helper ───────────────────────────────────────────
function showToast(message, type = 'success') {
  const existing = document.getElementById('form-toast');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.id = 'form-toast';
  toast.setAttribute('role', 'alert');
  toast.style.cssText = `
    position: fixed;
    bottom: 2rem; right: 2rem;
    z-index: 9999;
    padding: 1rem 1.5rem;
    border-radius: 8px;
    font-family: var(--ff-ui, sans-serif);
    font-size: 0.9rem;
    font-weight: 500;
    color: #fff;
    background: ${type === 'success'
      ? 'linear-gradient(135deg,#2e7d32,#4caf50)'
      : 'linear-gradient(135deg,#b71c1c,#e53935)'};
    box-shadow: 0 8px 32px rgba(0,0,0,0.4);
    display: flex; align-items: center; gap: 0.6rem;
    transform: translateY(20px); opacity: 0;
    transition: transform 0.4s cubic-bezier(0.34,1.56,0.64,1), opacity 0.3s ease;
  `;
  toast.innerHTML = `<span>${type === 'success' ? '✓' : '✕'}</span> ${message}`;
  document.body.appendChild(toast);

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      toast.style.transform = 'translateY(0)';
      toast.style.opacity = '1';
    });
  });

  setTimeout(() => {
    toast.style.transform = 'translateY(20px)';
    toast.style.opacity = '0';
    setTimeout(() => toast.remove(), 400);
  }, 5000);
}

// ── Contact form: Formspree real submit ────────────────────
const form = document.getElementById('contact-form');
const submitBtn = document.getElementById('form-submit');

if (form) {
  form.addEventListener('submit', async function (e) {
    e.preventDefault();

    // ── Field validation ────────────────────────────────────
    let valid = true;
    ['name', 'email', 'message'].forEach(fieldId => {
      const el = document.getElementById(fieldId);
      el.style.borderColor = '';
      if (!el.value.trim()) {
        el.style.borderColor = '#e05c5c';
        el.focus();
        valid = false;
        setTimeout(() => (el.style.borderColor = ''), 2500);
      }
    });
    if (!valid) {
      showToast('필수 항목을 모두 입력해주세요.', 'error');
      return;
    }

    // ── Loading state ───────────────────────────────────────
    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.innerHTML = `
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
           stroke="currentColor" stroke-width="2.5" stroke-linecap="round"
           style="animation:spin 0.8s linear infinite;flex-shrink:0">
        <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83
                 M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
      </svg>
      전송 중…`;

    // Inject spinner keyframe once
    if (!document.getElementById('spin-kf')) {
      const s = document.createElement('style');
      s.id = 'spin-kf';
      s.textContent = '@keyframes spin { to { transform: rotate(360deg); } }';
      document.head.appendChild(s);
    }

    // ── Determine endpoint ──────────────────────────────────
    // Read from data-formspree attribute, or fall back to env constant
    const endpoint =
      form.dataset.formspree ||
      'https://formspree.io/f/YOUR_FORM_ID';   // ← 여기에 본인 ID를 붙여넣으세요

    // ── Helper: save inquiry to localStorage ───────────────
    function saveSubmission(fields) {
      const key = 'aurum_submissions';
      const list = JSON.parse(localStorage.getItem(key) || '[]');
      list.unshift({
        id: Date.now(),
        date: new Date().toLocaleString('ko-KR'),
        status: 'new',
        ...fields,
      });
      localStorage.setItem(key, JSON.stringify(list.slice(0, 200))); // keep newest 200
    }

    if (endpoint.includes('YOUR_FORM_ID')) {
      // Demo mode: save locally and show success anyway
      await new Promise(r => setTimeout(r, 1000));
      saveSubmission({
        name: form.querySelector('#name')?.value || '',
        email: form.querySelector('#email')?.value || '',
        phone: form.querySelector('#phone')?.value || '',
        service: form.querySelector('#service')?.value || '',
        message: form.querySelector('#message')?.value || '',
      });
      form.reset();
      showToast('문의가 접수됐습니다! (데모 모드 – 관리자 페이지에서 확인 가능) 🙏');
      submitBtn.innerHTML = '✓ 전송 완료';
      submitBtn.style.background = 'linear-gradient(135deg,#2e7d32,#4caf50)';
      submitBtn.style.color = '#fff';
      setTimeout(() => {
        submitBtn.disabled = false;
        submitBtn.style.background = '';
        submitBtn.style.color = '';
        submitBtn.innerHTML = originalText;
      }, 5000);
      return;
    }

    // ── Actual fetch POST ───────────────────────────────────
    try {
      const data = new FormData(form);
      const res = await fetch(endpoint, {
        method: 'POST',
        body: data,
        headers: { Accept: 'application/json' },
      });

      if (res.ok) {
        form.reset();
        showToast('문의가 성공적으로 접수됐습니다! 빠른 시일 내에 연락드리겠습니다. 🙏');
        submitBtn.innerHTML = '✓ 전송 완료';
        submitBtn.style.background = 'linear-gradient(135deg,#2e7d32,#4caf50)';
        submitBtn.style.color = '#fff';
        setTimeout(() => {
          submitBtn.disabled = false;
          submitBtn.style.background = '';
          submitBtn.style.color = '';
          submitBtn.innerHTML = originalText;
        }, 5000);
      } else {
        const json = await res.json().catch(() => ({}));
        const msg = json?.errors?.map(e => e.message).join(', ') || '전송에 실패했습니다.';
        throw new Error(msg);
      }
    } catch (err) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalText;
      showToast(`오류: ${err.message}`, 'error');
    }
  });
}

// ── Smooth active nav highlight ────────────────────────────
(function initActiveNav() {
  const sections = document.querySelectorAll('section[id]');
  const navLinks = document.querySelectorAll('.nav__link');

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        navLinks.forEach(link => {
          link.style.color = '';
          if (link.getAttribute('href') === '#' + entry.target.id) {
            link.style.color = 'var(--gold)';
          }
        });
      }
    });
  }, { threshold: 0.4 });

  sections.forEach(s => observer.observe(s));
})();

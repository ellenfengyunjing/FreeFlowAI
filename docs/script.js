const menuButton = document.querySelector('.menu-toggle');
const navLinks = document.querySelectorAll('.nav-links a');

menuButton?.addEventListener('click', () => {
  const open = document.body.classList.toggle('menu-open');
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? '关闭导航' : '打开导航');
});

navLinks.forEach((link) => link.addEventListener('click', () => {
  document.body.classList.remove('menu-open');
  menuButton?.setAttribute('aria-expanded', 'false');
}));

const revealItems = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const delay = Number(entry.target.dataset.delay || 0);
      window.setTimeout(() => entry.target.classList.add('is-visible'), delay);
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -30px' });
  revealItems.forEach((item) => observer.observe(item));
} else {
  revealItems.forEach((item) => item.classList.add('is-visible'));
}

const progress = document.querySelector('.scroll-progress');
const updateProgress = () => {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  const ratio = max > 0 ? window.scrollY / max : 0;
  progress.style.width = `${Math.min(100, Math.max(0, ratio * 100))}%`;
};
window.addEventListener('scroll', updateProgress, { passive: true });
window.addEventListener('resize', updateProgress);
updateProgress();

// 企业培训案例：四个一屏，支持按钮、滚轮、键盘和触屏横向滑动。
const trainingTrack = document.getElementById('training-track');
const trainingCards = trainingTrack ? [...trainingTrack.querySelectorAll('.training-card')] : [];
const trainingPrev = document.querySelector('[data-training-prev]');
const trainingNext = document.querySelector('[data-training-next]');
const trainingCount = document.getElementById('training-count');
const trainingBar = document.getElementById('training-progress-bar');

const getTrainingMetrics = () => {
  if (!trainingTrack || !trainingCards.length) return { step: 1, visible: 1, first: 0, max: 0 };
  const gap = parseFloat(getComputedStyle(trainingTrack).columnGap) || 0;
  const step = trainingCards[0].getBoundingClientRect().width + gap;
  const visible = Math.max(1, Math.round((trainingTrack.clientWidth + gap) / step));
  const first = Math.min(trainingCards.length - 1, Math.max(0, Math.round(trainingTrack.scrollLeft / step)));
  const max = Math.max(0, trainingTrack.scrollWidth - trainingTrack.clientWidth);
  return { step, visible, first, max };
};

const updateTraining = () => {
  if (!trainingTrack) return;
  const { visible, first, max } = getTrainingMetrics();
  const end = Math.min(trainingCards.length, first + visible);
  trainingCount.textContent = `${String(first + 1).padStart(2, '0')}—${String(end).padStart(2, '0')} / ${trainingCards.length}`;
  trainingPrev.disabled = trainingTrack.scrollLeft <= 2;
  trainingNext.disabled = trainingTrack.scrollLeft >= max - 2;
  const progressRatio = max > 0 ? (trainingTrack.scrollLeft + trainingTrack.clientWidth) / trainingTrack.scrollWidth : 1;
  trainingBar.style.width = `${Math.max(visible / trainingCards.length, progressRatio) * 100}%`;
};

const moveTraining = (direction) => {
  const { step, visible } = getTrainingMetrics();
  trainingTrack.scrollBy({ left: direction * step * visible, behavior: 'smooth' });
};
trainingPrev?.addEventListener('click', () => moveTraining(-1));
trainingNext?.addEventListener('click', () => moveTraining(1));
trainingTrack?.addEventListener('scroll', updateTraining, { passive: true });
trainingTrack?.addEventListener('wheel', (event) => {
  if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
  const { max } = getTrainingMetrics();
  const forward = event.deltaY > 0;
  const canMove = forward ? trainingTrack.scrollLeft < max - 2 : trainingTrack.scrollLeft > 2;
  if (!canMove) return;
  event.preventDefault();
  trainingTrack.scrollBy({ left: event.deltaY * 1.15, behavior: 'auto' });
}, { passive: false });
trainingTrack?.addEventListener('keydown', (event) => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  moveTraining(event.key === 'ArrowRight' ? 1 : -1);
});
window.addEventListener('resize', updateTraining);
updateTraining();

// 年度会员：仅演示前端付款和知识库解锁，不发生真实扣款。
const paymentModal = document.getElementById('payment-modal');
const paymentStep = document.getElementById('payment-step');
const unlockStep = document.getElementById('unlock-step');
const openPaymentButton = document.querySelector('[data-open-payment]');
const closePaymentButton = document.querySelector('[data-close-payment]');
const demoPayButton = document.getElementById('demo-pay');
const copyKnowledgeButton = document.getElementById('copy-knowledge');
const toast = document.getElementById('toast');
let memberUnlocked = false;
let toastTimer;

const openPayment = () => {
  paymentStep.hidden = memberUnlocked;
  unlockStep.hidden = !memberUnlocked;
  document.body.classList.add('modal-open');
  if (typeof paymentModal.showModal === 'function') paymentModal.showModal();
  else paymentModal.setAttribute('open', '');
};
const closePayment = () => {
  if (typeof paymentModal.close === 'function') paymentModal.close();
  else paymentModal.removeAttribute('open');
  document.body.classList.remove('modal-open');
};
openPaymentButton?.addEventListener('click', openPayment);
closePaymentButton?.addEventListener('click', closePayment);
paymentModal?.addEventListener('close', () => document.body.classList.remove('modal-open'));
paymentModal?.addEventListener('click', (event) => {
  if (event.target === paymentModal) closePayment();
});
document.querySelectorAll('.payment-method button').forEach((button) => {
  button.addEventListener('click', () => {
    document.querySelectorAll('.payment-method button').forEach((item) => item.classList.remove('selected'));
    button.classList.add('selected');
  });
});
demoPayButton?.addEventListener('click', () => {
  demoPayButton.disabled = true;
  demoPayButton.textContent = '正在确认前端演示状态…';
  window.setTimeout(() => {
    memberUnlocked = true;
    paymentStep.hidden = true;
    unlockStep.hidden = false;
    demoPayButton.disabled = false;
    demoPayButton.innerHTML = '模拟付款并解锁知识库 <span>↗</span>';
  }, 650);
});

const showToast = (message) => {
  toast.textContent = message;
  toast.classList.add('show');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove('show'), 2400);
};
const copyText = async (text) => {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const input = document.createElement('textarea');
  input.value = text;
  input.style.position = 'fixed';
  input.style.opacity = '0';
  document.body.appendChild(input);
  input.select();
  document.execCommand('copy');
  input.remove();
};
copyKnowledgeButton?.addEventListener('click', async () => {
  const link = document.getElementById('knowledge-link').href;
  const password = document.getElementById('knowledge-password').textContent;
  try {
    await copyText(`FreeFlow AI 实战知识库\n链接：${link}\n访问密码：${password}`);
    showToast('已复制知识库链接与访问密码');
  } catch {
    showToast('复制失败，请手动复制链接与密码');
  }
});

// 客户案例与企业培训图片：点击放大，点击空白处或 Esc 返回。
const lightbox = document.getElementById('image-lightbox');
const lightboxImage = document.getElementById('lightbox-image');
const lightboxCaption = document.getElementById('lightbox-caption');
const lightboxClose = document.querySelector('.lightbox-close');
const zoomableImages = document.querySelectorAll('.case-media img, .mini-case > img, .training-card > img');

const closeLightbox = () => {
  if (!lightbox) return;
  if (typeof lightbox.close === 'function') lightbox.close();
  else lightbox.removeAttribute('open');
  document.body.classList.remove('lightbox-open');
};

const openLightbox = (image) => {
  if (!lightbox || !lightboxImage) return;
  const article = image.closest('article');
  const title = article?.querySelector('h3')?.textContent?.trim();
  lightboxImage.src = image.currentSrc || image.src;
  lightboxImage.alt = image.alt || '案例素材大图';
  lightboxCaption.textContent = title || image.alt || '真实案例素材';
  document.body.classList.add('lightbox-open');
  if (typeof lightbox.showModal === 'function') lightbox.showModal();
  else lightbox.setAttribute('open', '');
};

zoomableImages.forEach((image) => {
  image.classList.add('zoomable-image');
  image.tabIndex = 0;
  image.setAttribute('role', 'button');
  image.setAttribute('aria-label', `放大查看：${image.alt || '案例素材'}`);
  image.title = '点击放大查看';
  image.addEventListener('click', () => openLightbox(image));
  image.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    openLightbox(image);
  });
});

lightboxClose?.addEventListener('click', closeLightbox);
lightbox?.addEventListener('click', (event) => {
  if (event.target !== lightboxImage && event.target !== lightboxClose) closeLightbox();
});
lightbox?.addEventListener('close', () => {
  document.body.classList.remove('lightbox-open');
  if (lightboxImage) lightboxImage.src = '';
});

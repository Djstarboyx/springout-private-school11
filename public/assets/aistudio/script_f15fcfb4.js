const toggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('.nav-links');
const header = document.querySelector('.site-header');

function closeMenu() {
  if (!toggle || !nav) return;
  nav.classList.remove('open');
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-label', 'Open navigation menu');
}

toggle?.addEventListener('click', () => {
  const isOpen = nav.classList.toggle('open');
  toggle.setAttribute('aria-expanded', String(isOpen));
  toggle.setAttribute('aria-label', isOpen ? 'Close navigation menu' : 'Open navigation menu');
});
nav?.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
window.addEventListener('resize', () => { if (window.innerWidth > 760) closeMenu(); });

const updateHeader = () => header?.classList.toggle('scrolled', window.scrollY > 8);
window.addEventListener('scroll', updateHeader, { passive: true });
updateHeader();

const revealItems = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -35px 0px' });
  revealItems.forEach(item => observer.observe(item));
} else {
  revealItems.forEach(item => item.classList.add('in-view'));
}

document.getElementById('year').textContent = new Date().getFullYear();


// Staff gallery upload demo. Password is client-side only; use a real backend for production security.
const galleryLoginBtn = document.getElementById('galleryLoginBtn');
const uploadPanel = document.getElementById('uploadPanel');
const galleryFileInput = document.getElementById('galleryFileInput');
const galleryGrid = document.getElementById('galleryGrid');
const galleryLogoutBtn = document.getElementById('galleryLogoutBtn');
let gallerySessionUrls = [];

galleryLoginBtn?.addEventListener('click', () => {
  const password = window.prompt('Enter the staff gallery password:');
  if (password === null) return;
  if (password !== '123') {
    window.alert('Incorrect password. Please try again.');
    return;
  }
  uploadPanel.hidden = false;
  galleryLoginBtn.hidden = true;
  uploadPanel.scrollIntoView({ behavior: 'smooth', block: 'center' });
});

galleryLogoutBtn?.addEventListener('click', () => {
  uploadPanel.hidden = true;
  galleryLoginBtn.hidden = false;
  if (galleryFileInput) galleryFileInput.value = '';
});

galleryFileInput?.addEventListener('change', () => {
  const files = Array.from(galleryFileInput.files || []);
  files.forEach(file => {
    if (!file.type.startsWith('image/') && !file.type.startsWith('video/')) return;
    const url = URL.createObjectURL(file);
    gallerySessionUrls.push(url);
    const figure = document.createElement('figure');
    figure.className = 'gallery-card';
    let media;
    if (file.type.startsWith('video/')) {
      media = document.createElement('video');
      media.controls = true;
      media.preload = 'metadata';
    } else {
      media = document.createElement('img');
      media.alt = file.name;
    }
    media.src = url;
    const caption = document.createElement('figcaption');
    caption.textContent = file.name;
    figure.append(media, caption);
    galleryGrid?.prepend(figure);
  });
  galleryFileInput.value = '';
});

'use strict';
const root = document.documentElement;
const theme = document.querySelector('.theme');
const motion = document.querySelector('.motion');
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
function setTheme(light) {
  root.dataset.theme = light ? 'light' : 'dark';
  theme.title = light ? 'Gunakan tema gelap' : 'Gunakan tema terang';
  theme.setAttribute('aria-label', theme.title);
  document.querySelector('meta[name="theme-color"]').content = light ? '#f8faff' : '#080c16';
  window.dispatchEvent(new Event('portfolio:change'));
}
function setMotion(off) {
  root.classList.toggle('paused', off);
  motion.title = off ? 'Putar animasi' : 'Jeda animasi';
  motion.setAttribute('aria-label',motion.title);
  window.dispatchEvent(new Event('portfolio:change'));
}
setTheme(root.dataset.theme === 'light');
setMotion(reduced.matches);
theme.addEventListener('click', () => {
  setTheme(root.dataset.theme !== 'light');
  try { localStorage.setItem('riziq-theme',root.dataset.theme); } catch {}
});
motion.addEventListener('click', () => setMotion(!root.classList.contains('paused')));
reduced.addEventListener('change', () => setMotion(reduced.matches));

const flipButton = document.querySelector('.flip');
const pendant = document.querySelector('.pendant');
const badge = document.querySelector('.badge');
const front = badge.querySelector('.front');
const reverse = badge.querySelector('.reverse');
function flipCard(){
  const flipped = badge.classList.toggle('flipped');
  if (reverse.contains(document.activeElement)) flipButton.focus({preventScroll:true});
  front.inert = flipped;
  reverse.inert = !flipped;
  flipButton.setAttribute('aria-pressed',String(flipped));
  flipButton.querySelector('span').textContent = flipped ? 'Lihat foto' : 'Balik kartu';
  document.querySelector('#orientation').textContent = flipped ? 'Sisi kontak Riziq Hilmi Santoso.' : 'Foto Riziq Hilmi Santoso.';
  if (flipped && flipButton.matches(':focus-visible')) reverse.querySelector('a').focus({preventScroll:true});
}
flipButton.addEventListener('click',flipCard);
pendant.addEventListener('click',event => {
  if (!event.target.closest('a') && !pendant.hasAttribute('data-dragged')) flipCard();
});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape' && badge.classList.contains('flipped') && !document.querySelector('dialog[open]')) flipCard();
});

const serverText = [
  'Saya menggunakan cPanel untuk mengelola hosting dan situs web.',
  'Saya menggunakan Control Web Panel (CWP) untuk mengelola server dan layanan hosting.',
  'Saya mengelola server berbasis Linux dengan distribusi AlmaLinux.'
];
const serverButtons = [...document.querySelectorAll('.server-tabs button')];
serverButtons.forEach((button,i) => button.addEventListener('click', () => {
  serverButtons.forEach(item=>item.setAttribute('aria-pressed',String(button===item)));
  document.querySelector('#server-copy').textContent=serverText[i];
  window.dispatchEvent(new CustomEvent('portfolio:server',{detail:i}));
}));

const menu = document.querySelector('.menu');
const nav = document.querySelector('nav');
const closeMenu = (open = false) => {
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Tutup menu' : 'Buka menu');
  nav.classList.toggle('open', open);
};
menu.addEventListener('click', () => closeMenu(!nav.classList.contains('open')));
document.addEventListener('click',event => {
  if (!menu.contains(event.target) && nav.classList.contains('open')) closeMenu();
});
document.addEventListener('keydown',event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    closeMenu();
    menu.focus();
  }
});
document.addEventListener('focusin',event => {
  if (!event.target.closest('header') && nav.classList.contains('open')) closeMenu();
});
matchMedia('(max-width:980px)').addEventListener('change', () => closeMenu());

const links = [...document.querySelectorAll('nav a,.contact-btn')];
const sections = links.map(a => document.querySelector(a.hash));
let ticking = false;
function updateNavigation() {
  const offset = document.querySelector('header').offsetHeight + 36;
  let index = 0;
  sections.forEach((section,i) => {
    if(section.getBoundingClientRect().top <= offset) index = i;
  });
  if (scrollY + innerHeight >= document.documentElement.scrollHeight - 5) index = links.length - 1;
  links.forEach((link,i) => {
    if(i === index)link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  });
  ticking = false;
}
function scheduleUpdate(){
  if(!ticking) requestAnimationFrame(updateNavigation);
  ticking = true;
}
window.addEventListener('scroll', scheduleUpdate, {passive:true});
window.addEventListener('resize', scheduleUpdate);
window.addEventListener('pageshow', scheduleUpdate);

const filters = document.querySelectorAll('[data-filter]');
const cards = document.querySelectorAll('.project');
filters.forEach(button => {
  button.addEventListener('click', () => {
    const filter = button.dataset.filter;
    let count = 0;
    filters.forEach(other => other.setAttribute('aria-pressed', String(button === other)));
    cards.forEach(card => {
      card.hidden = filter !== 'all' && !card.dataset.category.split(' ').includes(filter);
      if(!card.hidden) count++;
    });
    document.getElementById('matches').textContent = count + ' proyek ditampilkan';
    scheduleUpdate();
  });
});

const dialog = document.getElementById('details');
const visual = dialog.querySelector('.detail-visual');
const visit = document.getElementById('visit');
const save = document.getElementById('save');
const printBtn = document.getElementById('print');
function showDetails(card) {
  const isCert = card.classList.contains('cert');
  const name = card.querySelector('h3').textContent.trim();
  const url = card.dataset.url;
  const original = isCert || card.dataset.original === 'true';
  dialog.classList.toggle('full', original);
  dialog.querySelector('#detail-type').textContent = isCert ? 'Sertifikat · '+card.querySelector('.small').textContent : card.dataset.type;
  dialog.querySelector('#detail-title').textContent = name;
  dialog.querySelector('#detail-description').textContent = isCert ? card.querySelector('p').textContent : card.dataset.info;
  visual.src = isCert ? 'assets/'+card.dataset.file : card.querySelector('img').dataset.preview;
  visual.alt = isCert ? 'Sertifikat '+name : card.querySelector('img').alt.replace('Ilustrasi','Dokumentasi');
  save.hidden = printBtn.hidden = !isCert;
  visit.hidden = !url;
  if(url)visit.href = url;
  if(isCert)save.href = visual.src;
  dialog.showModal();
  dialog.scrollTop = 0;
}
document.querySelectorAll('.project button,.cert button').forEach(btn => {
  btn.addEventListener('click', () => showDetails(btn.closest('article')));
});
dialog.querySelector('.close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {if(event.target === dialog)dialog.close()});
printBtn.addEventListener('click', async () => { await visual.decode(); window.print() });


// The project covers are lightweight local illustrations. Load the full
// screenshots only on demand, including when opening a filtered result.
document.querySelectorAll('.cert').forEach(card => {
  card.append(document.querySelector('.project-caption .icon').cloneNode(true));
});
document.querySelectorAll('.project').forEach(card => {
  const category=document.createElement('span');
  category.className='project-kind';
  category.textContent=card.dataset.type.split(' · ')[0];
  card.querySelector('.cover').after(category);
});
const entrance = new IntersectionObserver(entries => {
  for (const {target,isIntersecting} of entries) {
    if (!isIntersecting) continue;
    if (!root.classList.contains('paused') && target.getBoundingClientRect().top > 0) {
      target.animate([{opacity:0,transform:'translateY(18px)'},{opacity:1,transform:'none'}],
        {duration:480,easing:'cubic-bezier(.2,.85,.25,1)'});
    }
    entrance.unobserve(target);
  }
},{rootMargin:'0px 0px -4% 0px'});
document.querySelectorAll('.bio, .job, .project, .cert, .servers, .skill-list, .channels').forEach(el=>entrance.observe(el));

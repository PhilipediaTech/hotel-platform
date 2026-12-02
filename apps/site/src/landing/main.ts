// The Noventra landing page (T-184). Everything works without this script; it adds the menu on
// phones, sections easing in as they scroll into view, and the 3D hotel where it is welcome.
import { wants3d } from './config.ts';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

// The phone menu.
const toggle = document.querySelector<HTMLButtonElement>('[data-menu-toggle]');
const menu = document.getElementById('menu');
if (toggle && menu) {
  const setOpen = (open: boolean) => {
    toggle.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('menu-open', open);
  };
  toggle.addEventListener('click', () => {
    setOpen(toggle.getAttribute('aria-expanded') !== 'true');
  });
  menu.addEventListener('click', (event) => {
    if ((event.target as HTMLElement).closest('a')) setOpen(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') setOpen(false);
  });
}

// The bar at the top gets a backing once the page scrolls.
const bar = document.querySelector('.topbar');
const onScroll = () => bar?.classList.toggle('scrolled', window.scrollY > 12);
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

// Sections ease in once, as they arrive.
const reveals = document.querySelectorAll('[data-reveal]');
if (!reducedMotion.matches && 'IntersectionObserver' in window) {
  document.documentElement.classList.add('reveal-ready');
  const seen = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target as HTMLElement;
        // Cards in a row arrive one after another; the delay goes once they have arrived, so
        // it never slows the hover effects.
        const index = el.parentElement ? [...el.parentElement.children].indexOf(el) : 0;
        el.style.transitionDelay = `${(index % 3) * 0.08}s`;
        el.classList.add('revealed');
        setTimeout(() => el.style.removeProperty('transition-delay'), 1200);
        seen.unobserve(el);
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.12 },
  );
  reveals.forEach((el) => seen.observe(el));
}

// The 3D hotel: loaded after the page is up, only where it costs the visitor little.
function hasWebgl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

interface NetworkInformation {
  saveData?: boolean;
  effectiveType?: string;
}

const stage = document.querySelector<HTMLElement>('[data-stage]');
const stage3d = document.querySelector<HTMLElement>('[data-stage-3d]');
const hero = document.querySelector<HTMLElement>('.hero');
if (stage && stage3d && hero) {
  const connection = (navigator as Navigator & { connection?: NetworkInformation }).connection;
  const device = {
    reducedMotion: reducedMotion.matches,
    saveData: connection?.saveData === true,
    connection: connection?.effectiveType,
    webgl: hasWebgl(),
  };
  if (wants3d(device)) {
    const start = () => {
      import('./scene.ts')
        .then(({ startHeroScene }) => {
          startHeroScene(stage3d, {
            pointerArea: hero,
            onReady: () => stage.classList.add('live'),
            onLost: () => stage.classList.remove('live'),
          });
        })
        .catch(() => {
          // The still picture stays; nothing else depends on the scene.
        });
    };
    if ('requestIdleCallback' in window) window.requestIdleCallback(start, { timeout: 1500 });
    else setTimeout(start, 300);
  }
}

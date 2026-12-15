// Pointing at, focusing, or tapping a file takes its paper out of the folder.
// The paper stays on the desk until another one is chosen (Esc puts it back).
const files = [...document.querySelectorAll('.file')];
const intro = document.getElementById('intro');
const still = matchMedia('(prefers-reduced-motion: reduce)');
let current = null;
let timer = null;

const paperFor = file => document.getElementById(file.getAttribute('aria-controls'));

function takeOut(file) {
  if (file === current) return;
  if (current) {
    paperFor(current).hidden = true;
    current.setAttribute('aria-pressed', 'false');
  }
  current = file;
  intro.hidden = true;

  const from = file.querySelector('.sheet').getBoundingClientRect();
  file.setAttribute('aria-pressed', 'true');
  const paper = paperFor(file);
  paper.hidden = false;
  if (still.matches) return;

  // Start the paper where the sheet sits in the folder, lift it out, then lay it on the desk.
  paper.getAnimations().forEach(a => a.cancel());
  const to = paper.getBoundingClientRect();
  const dx = from.left - to.left;
  const dy = from.top - to.top;
  const s = from.width / to.width;
  paper.animate([
    { transform: `translate(${dx}px, ${dy}px) scale(${s})`, opacity: .6 },
    { transform: `translate(${dx}px, ${dy - 90}px) scale(${s}) rotate(-4deg)`, opacity: 1, offset: .35 },
    { transform: 'none', opacity: 1 }
  ], { duration: 650, easing: 'cubic-bezier(.3, .7, .2, 1)' });
}

function putBack() {
  if (!current) return;
  paperFor(current).hidden = true;
  current.setAttribute('aria-pressed', 'false');
  current = null;
  intro.hidden = false;
}

files.forEach(file => {
  // A short pause, so sweeping the mouse across the folder doesn't pull every file.
  file.addEventListener('pointerenter', e => {
    if (e.pointerType === 'mouse') timer = setTimeout(() => takeOut(file), 140);
  });
  file.addEventListener('pointerleave', () => clearTimeout(timer));
  file.addEventListener('focus', () => takeOut(file));
  file.addEventListener('click', () => {
    takeOut(file);
    // On narrow screens the paper sits below the folder.
    if (matchMedia('(max-width: 860px)').matches) {
      document.querySelector('.desk').scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'start' });
    }
  });
});
addEventListener('keydown', e => { if (e.key === 'Escape') putBack(); });

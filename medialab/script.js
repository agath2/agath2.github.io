// Clicking or tapping a file takes its paper out of the folder. It stays on the desk until another
// is chosen, or goes back when you click its empty slot, click the blank background, or press Esc.
const files = [...document.querySelectorAll('.file')];
const intro = document.getElementById('intro');
const still = matchMedia('(prefers-reduced-motion: reduce)');
let current = null;
let returning = null; // a paper on its way back into the folder

const paperFor = file => document.getElementById(file.getAttribute('aria-controls'));

// Keyframe that lays the paper exactly over a sheet in the folder.
function overSheet(paper, rect) {
  const at = paper.getBoundingClientRect();
  return { dx: rect.left - at.left, dy: rect.top - at.top, s: rect.width / at.width };
}

// Finish any "put back" that is still animating.
function settle() {
  if (!returning) return;
  const { animation, done } = returning;
  returning = null;
  animation.cancel();
  done();
}

function takeOut(file) {
  if (file === current) return;
  settle();
  if (current) {
    paperFor(current).hidden = true;
    current.setAttribute('aria-pressed', 'false');
    current.removeAttribute('title');
  }
  current = file;
  intro.hidden = true;

  const from = file.querySelector('.sheet').getBoundingClientRect();
  file.setAttribute('aria-pressed', 'true');
  file.title = 'Put back';
  const paper = paperFor(file);
  paper.hidden = false;
  if (still.matches) return;

  // Start the paper where the sheet sits in the folder, lift it out, then lay it on the desk.
  paper.getAnimations().forEach(a => a.cancel());
  const { dx, dy, s } = overSheet(paper, from);
  paper.animate([
    { transform: `translate(${dx}px, ${dy}px) scale(${s})`, opacity: .6 },
    { transform: `translate(${dx}px, ${dy - 90}px) scale(${s}) rotate(-4deg)`, opacity: 1, offset: .35 },
    { transform: 'none', opacity: 1 }
  ], { duration: 650, easing: 'cubic-bezier(.3, .7, .2, 1)' });
}

function putBack() {
  if (!current) return;
  settle();
  const file = current;
  const paper = paperFor(file);
  current = null;

  const done = () => {
    paper.hidden = true;
    file.setAttribute('aria-pressed', 'false');
    file.removeAttribute('title');
    intro.hidden = false;
  };
  if (still.matches) return done();

  // The reverse of taking it out: lift off the desk, then slide down into its slot.
  paper.getAnimations().forEach(a => a.cancel());
  const { dx, dy, s } = overSheet(paper, file.querySelector('.sheet').getBoundingClientRect());
  const animation = paper.animate([
    { transform: 'none', opacity: 1 },
    { transform: `translate(${dx}px, ${dy - 90}px) scale(${s}) rotate(-4deg)`, opacity: 1, offset: .65 },
    { transform: `translate(${dx}px, ${dy}px) scale(${s})`, opacity: 0 }
  ], { duration: 500, easing: 'cubic-bezier(.4, 0, .3, 1)', fill: 'forwards' });
  returning = { animation, done };
  // A timer, not the finish event: that event can stall when the tab isn't being drawn.
  setTimeout(() => { if (returning?.animation === animation) settle(); }, 500);
}

files.forEach(file => {
  // Hovering only nudges the sheet up (see style.css). A click, tap, Enter or Space takes it out.
  file.addEventListener('click', () => {
    if (file === current) return putBack(); // clicking the empty slot
    takeOut(file);
    // On narrow screens the paper sits below the folder.
    if (matchMedia('(max-width: 860px)').matches) {
      document.querySelector('.desk').scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'start' });
    }
  });
});
// Esc closes an open enlarged photo first (the browser handles that); otherwise it puts the paper back.
addEventListener('keydown', e => { if (e.key === 'Escape' && !document.querySelector('dialog[open]')) putBack(); });

// Photos on a paper open larger in a dialog.
const box = document.getElementById('lightbox');
const boxImg = document.getElementById('lightbox-img');
document.querySelectorAll('.zoom').forEach(btn => {
  btn.addEventListener('click', () => {
    boxImg.src = btn.dataset.full;
    boxImg.alt = btn.dataset.alt;
    setActual(false);
    box.showModal();
  });
});
box.addEventListener('click', e => { if (e.target === box) box.close(); }); // the dimmed backdrop

// Click the enlarged image to see it at its real pixel size (and scroll around it); click again to fit.
const boxZoom = document.getElementById('lightbox-zoom');
function setActual(on) {
  box.classList.toggle('actual', on);
  boxZoom.setAttribute('aria-label', on ? 'Fit to window' : 'Show at full size');
  if (!on) box.querySelector('.lightbox-scroll').scrollTo(0, 0);
}
boxZoom.addEventListener('click', () => setActual(!box.classList.contains('actual')));
// A click on the blank background (not the paper, the folder itself, or a link) puts it back too.
addEventListener('click', e => {
  if (!e.target.closest('.paper, .file, .back, .divider, .front, dialog, a')) putBack();
});

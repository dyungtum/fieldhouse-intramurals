// Smooth and quiet. Motion only follows something a person did or a number that changed, and it never plays
// with "reduce motion" on. Nothing is ever left hidden: a block is only see-through while its short fade runs.
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.hidden;
const ease = 'cubic-bezier(.2,.75,.25,1)';

const strips = '.tour-tabs, .league-tabs, .match-menu, .gd-tabs, [data-tabs]';
function rise(element, delay = 0) {
  // A moving box would carry its absolutely placed children along, so a tab strip only fades.
  const from = element.matches(strips) ? {opacity: .15} : {opacity: .15, transform: 'translateY(12px)'};
  element.animate?.([from, from.transform ? {opacity: 1, transform: 'none'} : {opacity: 1}], {duration: 320, delay, easing: ease, fill: 'backwards'});
}
// Below the fold, a block fades up the first time it scrolls into view.
const later = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(entries => {
  for (const {isIntersecting, target} of entries) if (isIntersecting) { later.unobserve(target); if (!calm()) rise(target); }
}, {rootMargin: '0px 0px 40px 0px'});

// Go through plain wrappers until there is more than one block to stagger.
function blocks(root) {
  let list = [...root.children];
  while (list.length === 1 && list[0].children.length && !list[0].matches('.card, .gd-panel, .rows, form, table')) list = [...list[0].children];
  return list.flatMap(block => block.matches('.gd-layout, .gd-game, .grid, .league-panel, .tour-panel, [data-stagger]') && !block.matches('.card') && block.children.length ? [...block.children] : [block]);
}

/* Call after a screen is drawn. `page` names the screen and `section` the tab inside it.
   A new screen fades up as a whole. A new section leaves the heading and the tabs where they are. */
let shown;
export function enter(root, page, section = '') {
  const before = shown;
  shown = {page, section};
  if (before?.page === page && before.section === section || calm()) return;
  let list = blocks(root);
  if (before?.page === page) {
    const strip = root.querySelector(strips);
    const after = [];
    for (let next = strip?.nextElementSibling; next; next = next.nextElementSibling) if (!next.matches('.more')) after.push(next);
    if (!after.length) for (let next = strip?.parentElement?.nextElementSibling; next; next = next.nextElementSibling) after.push(next);
    if (after.length) list = after.length === 1 ? blocks({children: after}) : after;
  }
  later?.disconnect();
  let turn = 0;
  for (const block of list) {
    if (!block.getClientRects().length) continue;
    if (block.getBoundingClientRect().top < innerHeight) rise(block, Math.min(turn++, 7) * 34);
    else later?.observe(block);
  }
}

/* The orange underline and the raised segment slide to the new choice.
   Strips are matched by their label, because a redraw can replace the element. */
const places = new Map();
const chosen = ':is([aria-current=page], [aria-selected=true], [aria-pressed=true])';
export function slide(root = document) {
  const seen = new Set();
  for (const strip of root.querySelectorAll('#nav, [data-tabs], .tour-tabs, .league-tabs, .match-tabs, .gd-tabs, .seg')) {
    const marks = [...strip.children].filter(child => child.matches(chosen));
    if (marks.length !== 1 || !strip.getClientRects().length) continue;
    const mark = marks[0], key = strip.id || strip.getAttribute('aria-label') || strip.getAttribute('aria-labelledby') || strip.className + strip.children[0].textContent;
    if (seen.has(key)) continue;
    seen.add(key);
    const to = {left: mark.offsetLeft, top: mark.offsetTop, width: mark.offsetWidth, name: mark.textContent.trim()};
    const from = places.get(key);
    places.set(key, to);
    if (!from || from.name === to.name || from.top !== to.top || !to.width || calm()) continue;
    const underline = !strip.matches('.seg');
    mark.animate?.([{transform: `translateX(${from.left - to.left + (from.width - to.width) / 2}px) scaleX(${from.width / to.width})`}, {transform: 'none'}],
      {duration: 240, easing: ease, pseudoElement: underline ? '::after' : '::before'});
  }
}

/* A number that changed ticks over: the new one rises into place. */
export function tick(element) {
  if (calm()) return;
  element.animate?.([{transform: 'translateY(.32em)', opacity: .25}, {transform: 'translateY(-.04em)', opacity: 1, offset: .7}, {transform: 'none', opacity: 1}], {duration: 380, easing: 'ease-out'});
}

/* A closing dialog fades out as a picture of itself, so the page underneath is ready at once. */
export function fadeAway(overlay) {
  if (calm() || !overlay.animate || overlay.querySelector('video, canvas, iframe')) return;
  const copy = overlay.cloneNode(true);
  for (const element of [copy, ...copy.querySelectorAll('*')]) for (const {name} of [...element.attributes]) {
    if (/^(id|name|for|role|data-|aria-)/.test(name)) element.removeAttribute(name);
  }
  copy.className = 'modal-out';
  copy.inert = true;
  copy.setAttribute('aria-hidden', 'true');
  copy.firstElementChild?.classList.remove('opening');
  const position = overlay.firstElementChild?.scrollTop || 0;
  document.body.append(copy);
  if (copy.firstElementChild) copy.firstElementChild.scrollTop = position;
  copy.firstElementChild?.animate({transform: 'translateY(6px)'}, {duration: 140, easing: 'ease-in', fill: 'forwards'});
  copy.animate({opacity: 0}, {duration: 140, easing: 'ease-in', fill: 'forwards'}).finished.finally(() => copy.remove());
}

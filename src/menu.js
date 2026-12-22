// A More menu keeps the actions people need less often one tap away.
// On a computer it drops down from its button. On a phone it slides up from the bottom of the screen.
import {icon} from './identity.js';

const esc = text => String(text ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const attributes = data => Object.entries(data || {}).filter(([, value]) => value !== undefined && value !== null && value !== false)
  .map(([key, value]) => ` ${key}="${esc(value === true ? '' : value)}"`).join('');

/* One action: {act, id, label, icon, hint, danger, on, href, disabled, attrs}.
   `on` (true or false) makes it a choice with a check mark. `attrs` holds any other attributes. '-' draws a line between groups. */
function menuItem(item) {
  if (item === '-') return '<i role="separator"></i>';
  const tag = item.href ? 'a' : 'button';
  const choice = typeof item.on === 'boolean';
  return `<${tag} ${item.href ? `href="${esc(item.href)}"` : 'type="button"'} role="${choice ? 'menuitemradio' : 'menuitem'}" tabindex="-1"${choice ? ` aria-checked="${item.on}"` : ''}${
    item.danger ? ' class="dan-item"' : ''}${attributes({'data-act': item.act, 'data-id': item.id, disabled: item.disabled, ...item.attrs})}>${
    item.icon ? icon(item.icon) : ''}<span>${esc(item.label)}${item.hint ? `<small>${esc(item.hint)}</small>` : ''}</span>${choice && item.on ? icon('check') : ''}</${tag}>`;
}

/* Returns the button and its hidden actions. `label` shows on the button, `name` is the full name for screen readers
   and heads the sheet on a phone. `look` holds the button classes. Without a label it is a three-dot button. */
export function moreMenu(items, {label = '', name = label || 'More actions', look = 'btn', iconName = 'more', id = ''} = {}) {
  const actions = items.filter(Boolean).filter((item, index, all) => item !== '-' || (index && index < all.length - 1 && all[index - 1] !== '-'));
  if (!actions.length) return '';
  return `<span class="more"><button type="button" class="${look} more-btn${label ? '' : ' more-dots'}" data-menu${id ? ` id="${esc(id)}"` : ''} aria-haspopup="menu" aria-expanded="false"${
    name === label ? '' : ` aria-label="${esc(name)}"`}>${iconName ? icon(iconName) : ''}${label ? `<span>${esc(label)}</span>` : ''}</button><span class="more-items" hidden data-name="${esc(name)}">${actions.map(menuItem).join('')}</span></span>`;
}

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let layer, trigger;
const originals = new WeakMap();

export function closeMenu({focus = true, instantly = false} = {}) {
  if (!layer) return;
  const old = layer, button = trigger;
  layer = trigger = undefined;
  button.setAttribute('aria-expanded', 'false');
  if (focus && button.isConnected) button.focus({preventScroll: true});
  old.inert = true;
  if (instantly || calm() || !old.animate) return old.remove();
  const phone = old.classList.contains('from-below');
  old.firstChild.animate({opacity: phone ? 1 : 0, transform: phone ? 'translateY(100%)' : 'translateY(-4px)'}, {duration: 130, easing: 'ease-in', fill: 'forwards'});
  old.animate({backgroundColor: 'transparent'}, {duration: 130, fill: 'forwards'}).finished.finally(() => old.remove());
}

function place(menu, button) {
  const box = button.getBoundingClientRect(), gap = 6, edge = 10;
  const {offsetWidth: width, offsetHeight: height} = menu;
  const left = Math.min(Math.max(edge, box.right - width > edge ? box.right - width : box.left), innerWidth - width - edge);
  const below = box.bottom + gap + height <= innerHeight - edge || box.top < height + gap + edge;
  menu.style.left = left + 'px';
  menu.style.top = Math.max(edge, below ? Math.min(box.bottom + gap, innerHeight - height - edge) : box.top - gap - height) + 'px';
  menu.style.transformOrigin = `${box.right - width > edge ? 'right' : 'left'} ${below ? 'top' : 'bottom'}`;
}

function openMenu(button, last = false) {
  const source = button.nextElementSibling;
  if (!source?.matches('.more-items')) return;
  closeMenu({focus: false, instantly: true});
  trigger = button;
  layer = document.createElement('div');
  layer.className = 'menu-layer';
  const phone = matchMedia('(max-width: 680px)').matches;
  layer.classList.toggle('from-below', phone);
  const menu = document.createElement('div');
  menu.className = 'menu';
  menu.setAttribute('role', 'menu');
  menu.setAttribute('aria-label', source.dataset.name);
  menu.innerHTML = source.innerHTML;
  for (const element of menu.querySelectorAll('[id]')) element.removeAttribute('id');
  [...menu.children].forEach((item, index) => originals.set(item, source.children[index]));
  if (phone) menu.insertAdjacentHTML('afterbegin', `<b class="menu-name" aria-hidden="true">${esc(source.dataset.name)}</b>`);
  layer.append(menu);
  // Everything outside an open <dialog> is inert, so a menu that belongs to one goes inside it.
  (button.closest('dialog[open]') || document.body).append(layer);
  // The top layer keeps the menu above an open dialog.
  if (layer.showPopover) { layer.popover = 'manual'; layer.showPopover(); }
  if (!phone) place(menu, button);
  button.setAttribute('aria-expanded', 'true');
  const choices = options();
  (menu.querySelector('[aria-checked=true]') || choices.at(last ? -1 : 0))?.focus({preventScroll: true});
}
const options = () => [...layer.querySelectorAll('[role^=menuitem]:not(:disabled, [hidden])')];

// The menu takes the first turn, so a choice runs with the menu closed and focus back on its button.
// Unit tests load this module without a page.
if (typeof document !== 'undefined') {
document.addEventListener('click', event => {
  const button = event.target.closest?.('[data-menu]');
  if (button) {
    event.stopPropagation();
    event.preventDefault();
    if (button === trigger) closeMenu(); else openMenu(button);
    return;
  }
  if (!layer) return;
  const inside = event.target.closest?.('.menu');
  const item = inside && event.target.closest('[role^=menuitem]');
  if (item) {
    // Press the real button, so every kind of handler on the page works. If a live update removed it, use this one.
    const real = originals.get(item);
    closeMenu();
    if (real?.isConnected) { event.preventDefault(); event.stopPropagation(); real.click(); }
    return;
  }
  if (!inside && layer.contains(event.target)) { event.stopPropagation(); closeMenu(); }
}, true);
document.addEventListener('keydown', event => {
  const button = event.target.closest?.('[data-menu]');
  if (!layer) {
    if (button && ['ArrowDown', 'ArrowUp'].includes(event.key)) { event.preventDefault(); openMenu(button, event.key === 'ArrowUp'); }
    return;
  }
  if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeMenu(); return; }
  if (event.key === 'Tab') { event.preventDefault(); event.stopPropagation(); closeMenu(); return; }
  const list = options(), index = list.indexOf(document.activeElement);
  const next = {ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: list.length - 1}[event.key];
  if (next === undefined) return;
  event.preventDefault();
  event.stopPropagation();
  list.at(next % list.length)?.focus({preventScroll: false});
}, true);
addEventListener('resize', () => closeMenu({focus: false, instantly: true}));
// A menu follows its button while the page moves, and closes when the button leaves the screen.
addEventListener('scroll', event => {
  if (!layer || layer.contains(event.target) || layer.classList.contains('from-below')) return;
  const {top, bottom} = trigger.getBoundingClientRect();
  if (bottom < 0 || top > innerHeight) closeMenu({focus: false}); else place(layer.firstChild, trigger);
}, {capture: true, passive: true});
addEventListener('popstate', () => closeMenu({focus: false, instantly: true}));
}

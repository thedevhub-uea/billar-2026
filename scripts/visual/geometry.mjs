/**
 * Runs inside the page and describes what a person would see wrong: parts cut off with no way to scroll to them,
 * text outside its box, controls on top of each other or covered, and letters too small to read.
 * A control can pass every click test and still fail here.
 */
export function inspect({ smallest = 11, touch = 24 } = {}) {
  const problems = [];
  const modal = [...document.querySelectorAll('dialog[open]')].at(-1);
  const root = modal ?? document.querySelector('#pocket') ?? document.body;
  const page = document.scrollingElement;
  const name = (el) =>
    el.tagName.toLowerCase() +
    (el.id ? '#' + el.id : el.classList.length ? '.' + el.classList[0] : '') +
    ' «' +
    (el.innerText ?? el.value ?? '').trim().replace(/\s+/g, ' ').slice(0, 28) +
    '»';
  const add = (rule, el, detail) => problems.push(`${rule}: ${name(el)} ${detail}`);
  const shown = (el) => el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  const round = (n) => Math.round(n * 10) / 10;
  const styles = new Map();
  const style = (el) => styles.get(el) ?? (styles.set(el, getComputedStyle(el)), styles.get(el));
  const locks = (value) => value === 'hidden' || value === 'clip';
  const locked = (axis) =>
    locks(style(document.documentElement)['overflow' + axis]) ||
    locks(style(document.body)['overflow' + axis]);

  /** Pixels of `box` nobody can reach, following every ancestor that clips. */
  function lost(el, box, inside = false) {
    const cut = { top: 0, left: 0, right: 0, bottom: 0 };
    const reach = (side, amount) => (cut[side] = Math.max(cut[side], amount));
    let fixed = false;
    for (let up = el; up && up !== document.documentElement; up = up.parentElement) {
      const s = style(up);
      if ((up !== el || inside) && up !== document.body && s.overflow !== 'visible') {
        const r = up.getBoundingClientRect();
        // A scrolled box hides its content on purpose. Only the start side can be out of reach.
        const x = locks(s.overflowX),
          y = locks(s.overflowY);
        reach('left', r.left - box.left - (x ? 0 : up.scrollLeft));
        reach('top', r.top - box.top - (y ? 0 : up.scrollTop));
        if (x) reach('right', box.right - r.right);
        if (y) reach('bottom', box.bottom - r.bottom);
        if (!x || !y) {
          // From here on, what matters is whether the scroller itself can be reached.
          box = {
            left: x ? box.left : Math.max(box.left, r.left),
            right: x ? box.right : Math.min(box.right, r.right),
            top: y ? box.top : Math.max(box.top, r.top),
            bottom: y ? box.bottom : Math.min(box.bottom, r.bottom),
          };
        }
      }
      if (s.position === 'fixed' || up.matches('dialog[open]')) {
        fixed = true;
        break;
      }
    }
    const still = (axis) => fixed || locked(axis);
    reach('left', -(box.left + (still('X') ? 0 : scrollX)));
    reach('top', -(box.top + (still('Y') ? 0 : scrollY)));
    reach(
      'right',
      box.right + (still('X') ? 0 : scrollX) - (still('X') ? innerWidth : page.scrollWidth),
    );
    reach(
      'bottom',
      box.bottom + (still('Y') ? 0 : scrollY) - (still('Y') ? innerHeight : page.scrollHeight),
    );
    return cut;
  }
  const texts = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const el = node.parentElement;
    if (!node.data.trim() || el.closest('option,script,style') || !shown(el)) continue;
    if (el.closest('details:not([open])') && !el.closest('summary')) continue;
    if (el.closest('[data-transient],.call,.points,.rain,.ripple')) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    for (const r of range.getClientRects())
      if (r.width > 1 && r.height > 1) texts.push({ el, r, words: node.data.trim() });
  }
  /** Labels must not split their words. The names of players may. */
  function broken(el, words) {
    if (!el.closest('button,summary,legend,label,dt,th:first-child')) return false;
    const node = [...el.childNodes].find((n) => n.nodeType === 3 && n.data.trim() === words);
    if (!node) return false;
    return [...node.data.matchAll(/[\p{L}]+/gu)].some((m) => {
      const range = document.createRange();
      range.setStart(node, m.index);
      range.setEnd(node, m.index + m[0].length);
      return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size > 1;
    });
  }
  const seen = new Set();
  const report = (rule, el, detail) => {
    seen.add(el);
    add(rule, el, detail);
  };
  for (const { el, r, words } of texts) {
    if (seen.has(el)) continue;
    const cut = lost(el, r, true);
    const sides = Object.entries(cut).filter(([, n]) => n > 1.5);
    if (sides.length)
      report('cut', el, sides.map(([side, n]) => side + ' ' + round(n) + 'px').join(', '));
    if (/[a-z]/i.test(words) && broken(el, words))
      report('broken word', el, 'splits a word between two lines');
    const box = el.closest('button,.choices span,select,summary,.metrics div,.onlineRow');
    if (box) {
      const b = box.getBoundingClientRect();
      const out = Math.max(b.left - r.left, r.right - b.right, b.top - r.top, r.bottom - b.bottom);
      if (out > 1.5) report('spill', el, round(out) + 'px outside its box');
    }
    const size = parseFloat(style(el).fontSize);
    // The number on a ball is part of the drawing, and the ball has a readable name of its own.
    if (size < (el.closest('.orb') ? 8 : smallest)) report('small', el, round(size) + 'px');
  }
  const controls = [...root.querySelectorAll('button,select,input,summary,a[href]')].filter(shown);
  const area = (el) =>
    (el.matches('.choices input') ? el.nextElementSibling : el).getBoundingClientRect();
  for (const el of controls) {
    const r = area(el);
    const sides = Object.entries(lost(el, r)).filter(([, n]) => n > 1.5);
    if (sides.length)
      add(
        'cut',
        el,
        'control, ' + sides.map(([side, n]) => side + ' ' + round(n) + 'px').join(', '),
      );
    if (r.width < touch || r.height < touch)
      if (!el.matches('[type=checkbox],[type=range]') || Math.min(r.width, r.height) < 12)
        add('target', el, round(r.width) + '×' + round(r.height));
    const x = r.left + r.width / 2,
      y = r.top + r.height / 2;
    if (x > 0 && y > 0 && x < innerWidth && y < innerHeight) {
      const hit = document.elementFromPoint(x, y);
      const scroller = el.closest('#options,dialog');
      const outside = scroller && !within(scroller.getBoundingClientRect(), x, y);
      if (
        hit &&
        !outside &&
        !el.contains(hit) &&
        !hit.contains(el) &&
        !hit.closest('label')?.contains(el)
      )
        add('covered', el, 'by ' + name(hit));
    }
  }
  function within(r, x, y) {
    return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  }
  const overlap = (a, b) =>
    Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 &&
    Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2;
  for (const [i, a] of controls.entries())
    for (const b of controls.slice(i + 1)) {
      if (a.contains(b) || b.contains(a)) continue;
      if (a.closest('#options') !== b.closest('#options')) continue;
      if (overlap(area(a), area(b))) add('overlap', a, 'and ' + name(b));
    }
  // Letters over letters. The logo is tilted, so its two lines and the bar are judged by the menu rule.
  const free = texts.filter((t) => !t.el.closest('.brand,.orb'));
  const pairs = new Set();
  for (const [i, a] of free.entries())
    for (const b of free.slice(i + 1)) {
      if (a.el === b.el || a.el.closest('#options') !== b.el.closest('#options')) continue;
      const shorter = Math.min(a.r.height, b.r.height);
      const y = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
      const x = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
      const key = name(a.el) + name(b.el);
      if (x <= 2 || y <= shorter * 0.35 || pairs.has(key)) continue;
      pairs.add(key);
      add('text overlap', a.el, 'and ' + name(b.el));
    }
  if (!modal && page.scrollWidth > innerWidth + 1)
    problems.push('sideways scroll: ' + (page.scrollWidth - innerWidth) + 'px');
  const lobby = document.querySelector('.lobby');
  const brand = lobby?.querySelector('.brand');
  if (!modal && brand && shown(brand)) {
    const box = (s) => lobby.querySelector(s).getBoundingClientRect();
    const [studio, title, rail, deck] = ['.studio', 'h1', '.rail', '.deck'].map(box);
    const middle = (r) => (r.top + r.bottom) / 2;
    if (!(middle(studio) < middle(title) && middle(title) < middle(rail)))
      add('logo', brand, 'is not stacked: studio, title and bar');
    for (const [part, r] of Object.entries({ studio, title, rail }))
      if (r.top + scrollY < 0 || r.left < 0 || r.right > innerWidth + 1)
        add('logo', brand, part + ' leaves the screen');
    if (overlap(title, deck)) add('logo', brand, 'covers the menu');
    const size = (s) => parseFloat(getComputedStyle(lobby.querySelector(s)).fontSize);
    if (size('h1') < 1.2 * size('h2')) add('logo', brand, 'is no bigger than the headings');
  }
  for (const button of root.querySelectorAll('#menu > button:has(small)')) {
    if (!shown(button)) continue;
    const small = button.querySelector('small').getBoundingClientRect();
    const range = document.createRange();
    range.selectNode(button.firstChild);
    const title = range.getBoundingClientRect();
    if (small.top < title.bottom - 3) add('menu', button, 'has its description beside the title');
    if (Math.abs(small.left - title.left) > 2) add('menu', button, 'does not align its two lines');
  }
  return problems;
}

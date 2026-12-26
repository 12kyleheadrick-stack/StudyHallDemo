'use strict';
// Objective, in-page UX probes. Run against whatever screen the simulated student is looking at.
// They use only generic DOM checks, so they survive redesigns of the app.
module.exports.probe = async function (page, { phone }) {
  return page.evaluate(({ phone }) => {
    const vis = e => { if (e.closest('details:not([open])') && !e.closest('summary')) return false; const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && r.bottom > 0 && r.top < 1e5; };
    const out = {};
    out.horizontalOverflow = document.documentElement.scrollWidth > innerWidth + 1;
    const ctl = [...document.querySelectorAll('button, a[href], input:not([type=hidden]), select, textarea, [role=button], summary, [onclick]')].filter(vis);
    out.controls = ctl.length;
    out.smallTargets = phone ? ctl.filter(e => { const r = e.getBoundingClientRect(); return Math.min(r.width, r.height) < 40 && !Array.from(e.labels || []).some(l => { const box = l.getBoundingClientRect(); return vis(l) && Math.min(box.width, box.height) >= 40; }); }).slice(0, 12).map(e => (e.innerText || e.getAttribute('aria-label') || e.getAttribute('aria-labelledby') || e.id || e.tagName).trim().slice(0, 30)) : [];
    const name = e => (e.getAttribute('aria-label') || e.getAttribute('aria-labelledby') || e.textContent || e.innerText || e.value || e.title || '').trim() || (e.id && document.querySelector('label[for="' + e.id + '"]') ? 'x' : '') || e.getAttribute('placeholder') || '';
    out.unnamedControls = ctl.filter(e => !name(e) && !(e.type === 'checkbox' && e.closest('label'))).slice(0, 10).map(e => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (e.className ? '.' + String(e.className).split(' ')[0] : ''));
    out.inputsWithoutLabel = [...document.querySelectorAll('input:not([type=hidden]):not([type=checkbox]), textarea, select')].filter(vis).filter(e => !(e.getAttribute('aria-label') || e.getAttribute('aria-labelledby') || (e.id && document.querySelector('label[for="' + e.id + '"]')) || e.closest('label'))).length;
    out.unlabeledDetail = [...document.querySelectorAll('input:not([type=hidden]):not([type=checkbox]), textarea, select')].filter(vis).filter(e => !(e.getAttribute('aria-label') || e.getAttribute('aria-labelledby') || (e.id && document.querySelector('label[for="' + e.id + '"]')) || e.closest('label'))).slice(0, 3).map(e => e.outerHTML.slice(0, 120));
    out.imagesNoAlt = [...document.images].filter(i => !i.hasAttribute('alt')).length;
    // contrast (WCAG ratio) of up to 120 visible text nodes' parents; alpha backgrounds are walked upward.
    const lum = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * b; };
    const parse = s => { const m = s.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(',').map(Number); return { c: p.slice(0, 3), a: p.length > 3 ? p[3] : 1 }; };
    const bgOf = e => { while (e) { const p = parse(getComputedStyle(e).backgroundColor); if (p && p.a > .5) return p.c; e = e.parentElement; } return [255, 255, 255]; };
    const bad = new Set(); let checked = 0;
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (w.nextNode() && checked < 120) { const n = w.currentNode; if (!n.textContent.trim()) continue; const e = n.parentElement; if (!e || !vis(e) || ['SCRIPT', 'STYLE'].includes(e.tagName)) continue; checked++;
      const fg = parse(getComputedStyle(e).color); if (!fg) continue; const L1 = lum(fg.c), L2 = lum(bgOf(e)); const ratio = (Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05);
      const size = parseFloat(getComputedStyle(e).fontSize); if (ratio < (size >= 24 ? 3 : 4.5)) bad.add(n.textContent.trim().slice(0, 28) + ' (' + ratio.toFixed(1) + ':1)'); }
    out.lowContrast = [...bad].slice(0, 8);
    out.minFontPx = Math.min(...[...document.querySelectorAll('body *')].filter(e => vis(e) && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())).map(e => parseFloat(getComputedStyle(e).fontSize)).concat([99]));
    out.visibleTextChars = document.body.innerText.length;
    out.focusStyleNone = [...document.querySelectorAll('button, a[href], input')].filter(vis).slice(0, 5).length ? undefined : undefined;
    return out;
  }, { phone });
};

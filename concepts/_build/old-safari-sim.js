// Makes a Playwright WebKit context behave like an old iPhone's Safari (around iOS 12): the newer CSS and script features
// the site uses are taken away, so the site's fallbacks are what's left. It's a simulation, not a real old phone.
// Used by old-iphone.js (the check) and old-iphone-video.js (the recording).

// Removes from the stylesheet what old Safari doesn't understand, the way old Safari would ignore it.
const oldCss = css => css
  .replace(/@supports not \(aspect-ratio: 1 \/ 1\)/g, '@media all')
  .replace(/@supports \(animation-timeline: scroll\(\)\)/g, '@supports (x-old-safari: none)')
  .replace(/(^|[;{])\s*[-a-z]+\s*:[^;{}]*(clamp\(|cqi|aspect-ratio)[^;{}]*(?=[;}])/g, '$1')
  .replace(/(^|[;{])\s*aspect-ratio\s*:[^;{}]*(?=[;}])/g, '$1')
  .replace(/(^|[;{])\s*overflow-x:\s*clip\s*(?=[;}])/g, '$1')
  .replace(/(^|[;{])\s*(inset|clip-path|offset-[a-z]+|container-type)\s*:[^;{}]*(?=[;}])/g, '$1');

async function simulateOldSafari(ctx) {
  await ctx.addInitScript(() => {
    const orig = CSS.supports.bind(CSS);
    CSS.supports = (a, v) => /offset-path|aspect-ratio|animation-timeline|container/.test(a + ' ' + (v || '')) ? false : (v === undefined ? orig(a) : orig(a, v));
    Object.defineProperty(MediaQueryList.prototype, 'addEventListener', { value: undefined, configurable: true });
    Element.prototype.animate = undefined;
  });
  await ctx.route('**/*', async r => {
    const u = r.request().url();
    if (u.endsWith('.webp')) return r.abort(); // no WebP before iOS 14
    if (u.endsWith('.css') || u.endsWith('/') || u.endsWith('.html')) {
      const res = await r.fetch(); let t = await res.text();
      t = u.endsWith('.css') ? oldCss(t) : t.replace(/<source[^>]*type="image\/webp"[^>]*>/g, '');
      return r.fulfill({ response: res, body: t });
    }
    return r.continue();
  });
}

module.exports = { simulateOldSafari, oldCss };

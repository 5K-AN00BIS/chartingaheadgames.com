// Three mechanical touches to the finished stylesheet for older iPhones and iPads, so the source CSS stays readable:
//   - a plain size before every clamp(), which Safari only knows from 13.1 (iOS 13.4). The plain size is clamp's smallest value,
//     which is also what phones get anyway. Card titles use cqi units too, which need Safari 16, so they fall back the same way.
//   - inset spelled out as top/right/bottom/left (inset needs Safari 14.1)
//   - -webkit-clip-path beside clip-path (Safari before 13.1 only knows the prefixed one)
// Newer browsers read the later declaration and ignore the earlier one, so nothing changes for them.

function firstArgs(v) { // clamp(a, b, c) -> a, for every clamp in a value
  let out = '', i = 0;
  for (;;) {
    const k = v.indexOf('clamp(', i);
    if (k < 0) return out + v.slice(i);
    out += v.slice(i, k);
    let depth = 0, j = k + 6, start = j; const args = [];
    for (; j < v.length; j++) {
      const ch = v[j];
      if (ch === '(') depth++;
      else if (ch === ')') { if (!depth) break; depth--; }
      else if (ch === ',' && !depth) { args.push(v.slice(start, j)); start = j + 1; }
    }
    args.push(v.slice(start, j));
    out += args[0].trim(); i = j + 1;
  }
}

function oldSafari(css) {
  // a declaration: after { or ;, a property name, a value with no ; { or } in it
  css = css.replace(/([{;]\s*)([-a-z]+)(\s*:\s*)([^;{}]*clamp\([^;{}]*?)(\s*)(?=[;}])/g,
    (m, pre, prop, colon, val, sp) => `${pre}${prop}${colon}${firstArgs(val)}; ${prop}${colon}${val}${sp}`);
  css = css.replace(/([{;]\s*)inset:\s*([^;{}]+?)(\s*)(?=[;}])/g, (m, pre, val, sp) => {
    const [t, r = t, b = t, l = r] = val.trim().split(/\s+/);
    return `${pre}top: ${t}; right: ${r}; bottom: ${b}; left: ${l}${sp}`;
  });
  css = css.replace(/([{;]\s*)clip-path:\s*([^;{}]+?)(\s*)(?=[;}])/g, (m, pre, val, sp) => `${pre}-webkit-clip-path: ${val}; clip-path: ${val}${sp}`);
  return css;
}

module.exports = { oldSafari, firstArgs };

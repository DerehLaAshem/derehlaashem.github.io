/* סימון מילות החיפוש בדף שנפתח מתוצאות החיפוש */
(function(){
  if (window.__hl) return; window.__hl = true;
  const me = document.currentScript;
  const url = new URL((me && me.dataset.url) || location.href, location.href);
  const fromHash = (url.hash.match(/&hl=([^&]+)/) || [])[1];
  const q = (me && me.dataset.q) || url.searchParams.get('hl') || (fromHash && decodeURIComponent(fromHash));
  if (!q) return;

  // בלי הבדל בין אותיות גדולות/קטנות, ё/е, ניקוד וטעמים
  function norm(s){
    let out = ''; const map = [];
    for (let i = 0; i < s.length; i++){
      if (/[\u0591-\u05BD\u05BF-\u05C7\u0301]/.test(s[i])) continue;
      let c = s[i].toLowerCase()[0]; if (c === 'ё') c = 'е'; if (/\s/.test(c)) c = ' ';
      if (c === ' ' && out.endsWith(' ')) continue;
      out += c; map.push(i);
    }
    return {out, map};
  }
  const words = norm(q).out.split(' ').filter(Boolean);
  if (!words.length) return;

  const style = document.createElement('style');
  style.textContent = 'mark.hl-s{background:#ffe45c;color:#000;padding:0;border-radius:2px}';
  document.head.append(style);

  const BLOCK = 'p,div,li,h1,h2,h3,h4,h5,h6,td,th,section,article,blockquote,summary,details,main,body';
  function mark(){
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: n => n.parentElement.closest('script,style,noscript,template,textarea,mark.hl-s')
        ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
    });
    const groups = []; let last = null;
    while (walker.nextNode()){
      const n = walker.currentNode, block = n.parentElement.closest(BLOCK);
      if (block !== last){ groups.push([]); last = block; }
      groups[groups.length - 1].push(n);
    }
    groups.forEach(nodes => {
      const text = nodes.map(n => n.nodeValue).join('');
      const {out, map} = norm(text);
      const phrase = words.join(' ');
      const terms = out.includes(phrase) ? [phrase] : words;
      const ranges = [];
      terms.forEach(w => {
        for (let i = out.indexOf(w); i >= 0; i = out.indexOf(w, i + w.length)){
          const end = i + w.length < map.length ? map[i + w.length] : text.length;
          ranges.push([map[i], end]);
        }
      });
      if (!ranges.length) return;
      let start = 0;
      nodes.forEach(node => {
        const len = node.nodeValue.length;
        const parts = ranges
          .map(([a, b]) => [Math.max(a - start, 0), Math.min(b - start, len)])
          .filter(([a, b]) => a < b)
          .sort((x, y) => y[0] - x[0]);
        start += len;
        let limit = len;
        parts.forEach(([a, b]) => {           // מהסוף להתחלה
          if (b > limit) return;
          limit = a;
          const piece = node.splitText(a); piece.splitText(b - a);
          const m = document.createElement('mark'); m.className = 'hl-s';
          piece.replaceWith(m); m.append(piece);
        });
      });
    });
  }

  // גלילה לסימון הראשון (בחומש: בתוך הפסוק שנמצא)
  let scrolled = false;
  function scroll(){
    if (scrolled) return;
    const v = url.hash.match(/&v=(\d+):(\d+)/);
    let scope = document.body;
    if (v){
      scope = document.querySelector(`.v[data-ch="${v[1]}"][data-v="${v[2]}"]`);
      if (scope && url.hash.includes('&c=')) scope = scope.querySelector('.coms');
    }
    const m = scope && scope.querySelector('mark.hl-s');
    if (!m) return;
    for (let d = m.closest('details'); d; d = d.parentElement.closest('details')) d.open = true;
    if (!m.getClientRects().length) return;
    scrolled = true;
    setTimeout(() => m.scrollIntoView({block: 'center'}), 300);
  }

  // תוכן שנטען מאוחר יותר (פסוקים, פרשנים, פרקים) מסומן גם הוא
  let timer;
  const observer = new MutationObserver(() => { clearTimeout(timer); timer = setTimeout(run, 200); });
  function run(){
    observer.disconnect();
    mark(); scroll();
    observer.observe(document.body, {childList: true, subtree: true});
  }
  run();
})();

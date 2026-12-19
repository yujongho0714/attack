(function(){const ro=new ResizeObserver(es=>{for(const e of es){const w=e.target.clientWidth;if(w)e.target.style.setProperty('--ls',(w*.822/220).toFixed(4))}});
const seen=new WeakSet();function scan(r){(r.querySelectorAll?r:document).querySelectorAll('.case').forEach(c=>{if(!seen.has(c)){seen.add(c);ro.observe(c)}});if(r.classList&&r.classList.contains('case')&&!seen.has(r)){seen.add(r);ro.observe(r)}}
new MutationObserver(ms=>{for(const m of ms)m.addedNodes.forEach(n=>{if(n.nodeType===1)scan(n)})}).observe(document.documentElement,{childList:true,subtree:true});scan(document)})();

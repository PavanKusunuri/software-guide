const $=s=>document.querySelector(s);
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait=ms=>sleep(reduce?0:ms);

/* syntax highlight: code stays plain text in the page, tokens are wrapped here */
document.querySelectorAll('pre[data-code]').forEach(p=>{
  const re=/(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(`[^`]*`|"[^"\n]*"|'[^'\n]*')|\b(const|let|var|function|return|if|else|throw|new|import|export|async|await|from|try|catch|for|of|while|true|false|null|await)\b|\b([A-Z]\w+(?=\.)|require|console|process|fs|app|res|req|next)\b|\b(\d+)\b/g;
  p.innerHTML=esc(p.textContent).replace(re,(m,c,s,k,f,n)=>c?`<span class="c">${c}</span>`:s?`<span class="s">${s}</span>`:k?`<span class="k">${k}</span>`:f?`<span class="f">${f}</span>`:`<span class="n">${n}</span>`);
});

/* chapter rail */
(function(){const rail=$('#rail');const secs=[...document.querySelectorAll('section.ch')];
 secs.forEach((s,i)=>{const a=document.createElement('a');a.href='#'+s.id;a.innerHTML=`<b>${String(i+1).padStart(2,'0')}</b>${s.dataset.t}`;a.dataset.id=s.id;rail.appendChild(a)});
 const back=document.createElement('a');back.className='back';back.href='/';back.textContent='← Back to ScaleLab';rail.appendChild(back);
 const io=new IntersectionObserver(es=>{es.forEach(e=>{if(e.isIntersecting)rail.querySelectorAll('a[data-id]').forEach(a=>a.classList.toggle('on',a.dataset.id===e.target.id))})},{rootMargin:'-20% 0px -70% 0px'});
 secs.forEach(s=>io.observe(s));})();

/* flip-card question bank: reads the global Q = [[topic, question, answerHtml], ...] */
function initCards(Q,storeKey){
 const topics=['All',...new Set(Q.map(q=>q[0]))];let cur='All';let order=Q.map((_,i)=>i);
 let known=new Set();try{known=new Set(JSON.parse(localStorage.getItem(storeKey)||'[]'))}catch(e){}
 const save=()=>{try{localStorage.setItem(storeKey,JSON.stringify([...known]))}catch(e){}};
 const chips=$('#kchips'),grid=$('#kcards');
 topics.forEach(t=>{const b=document.createElement('button');b.textContent=t;b.className=t==='All'?'on':'';b.onclick=()=>{cur=t;[...chips.children].forEach(c=>c.classList.toggle('on',c===b));draw()};chips.appendChild(b)});
 function prog(){const n=known.size;$('#kcount').textContent=`${n} / ${Q.length} known`;$('#kbar').style.width=(n/Q.length*100)+'%'}
 function draw(){grid.innerHTML='';order.filter(i=>cur==='All'||Q[i][0]===cur).forEach(i=>{const q=Q[i];
  const c=document.createElement('div');c.className='fc'+(known.has(i)?' known':'');c.setAttribute('role','button');c.tabIndex=0;c.setAttribute('aria-label','Flip card: '+q[1]);
  c.innerHTML=`<div class="in"><div class="f"><small>${q[0]}</small><p>${q[1]}</p></div><div class="b">${q[2]}<div class="row" style="margin-top:10px"><button data-k>${known.has(i)?'Unmark':'I knew it'}</button></div></div></div>`;
  c.onclick=e=>{if(e.target.closest('[data-k]')){e.stopPropagation();known.has(i)?known.delete(i):known.add(i);save();c.classList.toggle('known',known.has(i));e.target.textContent=known.has(i)?'Unmark':'I knew it';prog();return}c.classList.toggle('flip')};
  c.onkeydown=e=>{if(e.target===c&&(e.key==='Enter'||e.key===' ')){e.preventDefault();c.classList.toggle('flip')}};
  grid.appendChild(c)})}
 $('#kshuf').onclick=()=>{order.sort(()=>Math.random()-.5);draw()};
 $('#kreset2').onclick=()=>{known.clear();save();order=Q.map((_,i)=>i);prog();draw()};
 prog();draw()}

/* little helper: pipeline stepper used by the "mental model" chapter */
function stepper(pipeEl,descEl,steps,start){
 steps.forEach((x,i)=>{const b=document.createElement('button');b.className='pstep '+x[2];b.innerHTML=`<b>${i+1}. ${x[0]}</b><small>${x[1]}</small>`;b.onclick=()=>sel(i);pipeEl.appendChild(b)});
 function sel(i){[...pipeEl.children].forEach((c,j)=>c.classList.toggle('on',i===j));descEl.innerHTML=steps[i][3]}
 sel(start||0)}

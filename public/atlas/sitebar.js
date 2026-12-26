(function(){var s=document.createElement('style');s.textContent="\n/* site bar */\n.sitebar{position:sticky;top:0;z-index:30;height:48px;display:flex;align-items:center;gap:12px;padding:0 16px;background:#0b1020f2;backdrop-filter:blur(10px);border-bottom:1px solid var(--line)}\n.sitebar button,.sitebar a{font:600 14px var(--body);color:var(--ink);text-decoration:none}\n.sb-back,.sb-menu{background:var(--panel);border:1px solid var(--line);border-radius:99px;padding:6px 14px;cursor:pointer}\n.sb-back:hover,.sb-menu:hover{border-color:var(--cyan)}\n.sb-menu{margin-left:auto}\n.sb-panel{position:absolute;right:12px;top:52px;width:min(760px,calc(100vw - 24px));max-height:calc(100vh - 70px);overflow:auto;display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:6px 18px;padding:16px;background:var(--panel);border:1px solid var(--line);border-radius:16px;box-shadow:0 20px 50px #000a}\n.sb-panel[hidden]{display:none}\n.sb-panel h4{margin:6px 0 4px;font:700 11px var(--mono);letter-spacing:.1em;text-transform:uppercase;color:var(--mute)}\n.sb-panel a{display:flex;gap:10px;align-items:center;padding:7px 8px;border-radius:8px;font-weight:500;color:var(--ink)}\n.sb-panel a:hover,.sb-panel a.on{background:var(--panel2)}\n.sb-panel a.on{box-shadow:inset 2px 0 var(--cyan)}\n@media (max-width:520px){.sb-menu span{display:none}.sb-home b{font-size:14px}}\n\nnav.rail{top:48px!important}\n@media (min-width:861px){nav.rail{height:calc(100vh - 48px)!important}}\n";document.head.appendChild(s)})();
/* site bar: Back button, ScaleLab home and a menu of every guide, shared by all atlases */
(function(){
 const G=[
  ['Interview Prep',[['/interview','🧭','Interview Prep'],['/realtime','🚨','Real-Time Questions'],['/qa','🎤','Interview Q&A'],['/practice','🏋️','Practice Hub'],['/cheatsheet','🖨️','Cheat Sheets']]],
  ['React & JavaScript',[['/react','⚛️','React Deep Dive'],['/reactbuild','🛠️','React Machine Coding'],['/react-atlas/index.html','⚛️','React Atlas'],['/js','🟨','JavaScript Deep Dive'],['/jsprep','🎯','JavaScript Interviews'],['/jslab','🟨','JavaScript Interview Labs']]],
  ['Node.js',[['/node','🟢','Node.js Visual Guide'],['/node-atlas/index.html','🟢','Node.js Atlas'],['/nodelab','🟢','Node.js Interview Labs']]],
  ['Python & backend',[['/devstack','🗺️','All backend topics'],['/python','🐍','Python'],['/django','🎸','Django'],['/drf','🧰','Django REST Framework'],['/fastapi','⚡','FastAPI'],['/pytest','🧪','Testing with pytest'],['/restapi','🧭','REST API Design'],['/graphql','🕸️','GraphQL']]],
  ['Cloud & DevOps',[['/aws','☁️','AWS Visual Guide'],['/aws-atlas/index.html','☁️','AWS Atlas'],['/docker','🐳','Docker'],['/cicd','🔁','CI/CD & Deployment'],['/gitcicd','🌿','Git & CI/CD'],['/security','🔐','Cyber Security']]],
  ['Databases',[['/sql','🗄️','SQL Lab'],['/sqlcourse','🗃️','SQL Course'],['/dynamodb-atlas/index.html','⚡','DynamoDB Atlas']]],
  ['System design',[['/problems','🧩','Design Problems'],['/playbook','📘','Scaling Playbook'],['/arch','🏗️','Architectures'],['/systems','🌍','System Designs'],['/library','🏛️','Library'],['/patterns','🧱','Design Patterns'],['/lld','⌨️','Machine Coding'],['/netflix','🎬','Case Studies']]]];
 const bar=document.createElement('header');bar.className='sitebar';
 const back=document.createElement('button');back.className='sb-back';back.textContent='← Back';
 back.onclick=()=>{try{if(history.length>1&&document.referrer&&new URL(document.referrer).origin===location.origin){history.back();return}}catch(e){}location.href='/'};
 const home=document.createElement('a');home.className='sb-home';home.href='/';home.innerHTML='⚡ <b>ScaleLab</b>';
 const mb=document.createElement('button');mb.className='sb-menu';mb.setAttribute('aria-expanded','false');mb.innerHTML='☰ <span>All guides</span>';
 const pn=document.createElement('nav');pn.className='sb-panel';pn.hidden=true;pn.setAttribute('aria-label','All guides');
 pn.innerHTML=G.map(([h,l])=>`<div><h4>${h}</h4>${l.map(([u,i,n])=>`<a href="${u}"${location.pathname.startsWith(u.replace('/index.html',''))&&u.includes('atlas')?' class="on"':''}><span>${i}</span>${n}</a>`).join('')}</div>`).join('');
 const set=o=>{pn.hidden=!o;mb.setAttribute('aria-expanded',o)};
 mb.onclick=e=>{e.stopPropagation();set(pn.hidden)};
 document.addEventListener('click',e=>{if(!pn.contains(e.target))set(false)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')set(false)});
 bar.append(back,home,mb,pn);document.body.prepend(bar);})();

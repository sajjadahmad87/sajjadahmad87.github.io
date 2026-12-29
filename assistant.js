/* SEA Guide Assistant: searches the academy's own pages in the visitor's browser.
   Nothing typed here is sent to a server or stored. Index: /assistant-index.json */
(()=>{
  'use strict';
  if(window.__seaAssistant||!document.body.attachShadow)return;
  window.__seaAssistant=true;

  const EMAIL='contact@sajjadengineeringacademy.com';
  const STOP=new Set('a an and any are as at be been but by can could did do does for from get give good had has have help how i if in into is it its just like me mean means my need of on or our out please should show so some tell than that the their them there these they this to us use used want was we were what when where which who why will with would you your about explain difference between vs best way make more much many engineer engineering meaning define definition stand stands not no working work works keep keeps always happen happens problem problems issue issues making gets getting'.split(' '));
  const SYN={vsd:['vfd'],inverter:['vfd'],drive:['vfd'],vfds:['vfd'],cavitating:['cavitation'],cavitate:['cavitation'],hot:['overheating','heat'],overheat:['overheating'],overheats:['overheating'],heating:['overheating'],leak:['leakage'],leakage:['leak'],phd:['doctoral'],doctorate:['phd','doctoral'],master:['masters'],msc:['masters'],bsc:['bachelors'],bachelor:['bachelors'],scholarship:['funding'],pm:['ppm','preventive'],ppm:['preventive'],preventative:['preventive'],rca:['root'],ac:['ahu'],hvac:['ahu'],handler:['ahu'],german:['germany'],fee:['tuition'],fees:['tuition'],certificate:['certification'],npsh:['suction'],fault:['troubleshooting'],trips:['trip'],tripping:['trip'],often:['frequency','interval'],oil:['carryover']};
  const PHRASES=[[/\boil (in|from|carry)\b.*\b(air|compressor|over)\b|\boily air\b/g,'compressor oil carryover'],[/what('?s| is| causes)( pump)? cavitation\b/g,'pump cavitation signs'],[/air handling unit/g,'ahu'],[/variable (frequency|speed) drive/g,'vfd'],[/mean time between failures?/g,'mtbf'],[/mean time to repair/g,'mttr'],[/5 whys?|five whys?/g,'root cause why analysis'],[/programmable logic controller/g,'plc']];
  const stem=w=>w.length>7&&/(ations?|ating|ated|ates?)$/.test(w)?w.replace(/(ations?|ating|ated|ates?)$/,'at'):w.length>4?w.replace(/(ings?|ed|es|s)$/,''):w.length>3?w.replace(/s$/,''):w;
  const words=t=>t.toLowerCase().replace(/['\u2019]/g,'').match(/[a-z0-9]+/g)||[];
  const terms=t=>words(t).filter(w=>!STOP.has(w)).map(stem);

  let ready;
  const load=()=>ready||(ready=(window.SEA_INDEX?Promise.resolve(window.SEA_INDEX):fetch('/assistant-index.json').then(r=>{if(!r.ok)throw new Error(r.status);return r.json()})).then(prepare).catch(error=>{ready=null;throw error}));
  function prepare(pages){
    const docs=[],df=new Map();
    pages.forEach(page=>page.s.forEach(([heading,id,blocks])=>{
      const tf=new Map(),add=(text,weight)=>terms(text).forEach(w=>tf.set(w,(tf.get(w)||0)+weight));
      add(page.t,3);add(heading,4);blocks.forEach(b=>add(b,1));
      let len=0;tf.forEach(v=>len+=v);
      tf.forEach((_,w)=>df.set(w,(df.get(w)||0)+1));
      docs.push({page,heading,id,blocks,tf,len});
    }));
    return {docs,df,avg:docs.reduce((n,d)=>n+d.len,0)/docs.length};
  }
  function search(index,query){
    let q=query.toLowerCase();PHRASES.forEach(([rx,to])=>{q=q.replace(rx,to)});
    const groups=[...new Set(words(q).filter(w=>!STOP.has(w)))].map(w=>[...new Set([w,...(SYN[w]||[])].map(stem))]);
    if(!groups.length)return [];
    const define=/\b(what('?s| is| are| does)|meaning|define|definition|stands? for)\b/i.test(query)&&groups.length<3;
    const N=index.docs.length,idf=w=>Math.log(1+(N-(index.df.get(w)||0)+.5)/((index.df.get(w)||0)+.5));
    const weights=groups.map(g=>Math.min(...g.map(idf)));
    const total=weights.reduce((a,b)=>a+b,0);
    return index.docs.map(d=>{
      let score=0,hit=0;
      groups.forEach((g,i)=>{
        let best=0;
        g.forEach((w,k)=>{const f=d.tf.get(w);if(f)best=Math.max(best,(k?.8:1)*idf(w)*f*2.2/(f+1.2*(.4+.6*d.len/index.avg)))});
        if(best){score+=best;hit+=weights[i]}
      });
      const cover=hit/total;
      if(d.heading===d.page.t)score*=1.3;
      if(define){const own=new Set(terms(d.heading)),named=groups.every(g=>g.some(w=>own.has(w)));if(named&&/glossary/.test(d.page.u))score*=3;else if(/^what (is|are|does)\b|plain language/i.test(d.heading))score*=2}
      return {d,score:score*cover,cover,groups};
    }).filter(r=>r.cover>=.5).sort((a,b)=>b.score-a.score);
  }
  function excerpt(r){
    const want=new Set(r.groups.flat());let at=0,top=-1;
    r.d.blocks.forEach((b,i)=>{const n=new Set(terms(b).filter(w=>want.has(w))).size;if(n>top){top=n;at=i}});
    if(at<=2)at=0;
    const out=[];let size=0;
    for(const b of r.d.blocks.slice(at)){if(out.length&&(size+b.length>430||out.length>=5))break;out.push(b.length>430?b.slice(0,b.lastIndexOf(' ',420))+'\u2026':b);size+=b.length}
    return out;
  }

  const TOOLS=[['Three-phase power calculator','/tools/three-phase-power-calculator/'],['MTBF, MTTR and availability calculator','/tools/mtbf-mttr-availability-calculator/'],['Energy cost and payback calculator','/tools/energy-cost-payback-calculator/'],['Energy meter reading calculator','/tools/energy-meter-reading-calculator/']];
  const CHIPS=['Why is my motor hot?','How do I find air leaks?','What is MTBF?','Scholarships in Germany'];
  const DANGER=/\b(on fire|smoke|smoking|electric(al)? shock|electrocut\w*|explo(de|sion|ding)|gas leak|injur\w*|unconscious|burning smell|sparks?|sparking|emergency(?! stop))\b/i;
  const PROJECT=/\b(my|our) (project|building|site|factory|villa|plant|client)\b|\b(design|size|approve|sign off|stamp|quote|quotation|consultan\w*)\b.*\b(for me|my|our|project)\b|\bconsultan(t|cy)\b/i;

  const host=document.createElement('div');host.id='sea-assistant';document.body.append(host);
  const root=host.attachShadow({mode:'open'});
  root.innerHTML=`<style>
:host{all:initial;color-scheme:dark}*{box-sizing:border-box}
.wrap{position:fixed;right:18px;bottom:18px;z-index:9998;font:400 15px/1.55 Inter,system-ui,-apple-system,"Segoe UI",sans-serif;color:#e4eef3}
button,input{font:inherit;color:inherit}button{cursor:pointer}
:focus-visible{outline:3px solid #63ecff;outline-offset:2px}
.open{display:flex;align-items:center;gap:9px;min-height:50px;padding:0 20px;border:0;border-radius:999px;background:linear-gradient(90deg,#63ecff,#60f0b2);color:#04131d;font-weight:800;box-shadow:0 10px 34px rgba(0,0,0,.45)}
.panel{display:flex;flex-direction:column;width:min(390px,calc(100vw - 24px));height:min(580px,calc(100vh - 100px));height:min(580px,calc(100dvh - 100px));border-radius:18px;overflow:hidden;background:#0a1926;border:1px solid rgba(145,225,255,.28);box-shadow:0 24px 70px rgba(0,0,0,.6)}
[hidden]{display:none!important}
header{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 10px 12px 18px;background:#0f2435;border-bottom:1px solid rgba(145,225,255,.18)}
h2{margin:0;font-size:16px;line-height:1.3;color:#f3f8fb}header p{margin:0;font-size:13px;color:#a9bcc9}
.close{min-width:44px;min-height:44px;border:0;border-radius:10px;background:none;font-size:22px;line-height:1}
.log{flex:1;overflow-y:auto;padding:16px;display:flex;flex-direction:column;gap:12px;overscroll-behavior:contain}
.msg{max-width:94%;padding:12px 14px;border-radius:14px;background:#10273a;overflow-wrap:anywhere}
.msg.me{align-self:flex-end;background:#1c5a70;color:#fff}
.msg p{margin:0}.msg p+p,.msg ul,.msg p+a{margin-top:8px}.msg ul{margin-bottom:0;padding-left:19px}.msg li+li{margin-top:5px}
.msg h3{margin:0 0 6px;font-size:15px;color:#f3f8fb}.msg.warn{background:#3a2d10;border:1px solid #ffd36a}
a{color:#63ecff;text-underline-offset:3px}a.more{display:inline-block;margin-top:10px;font-weight:700}
.chips{display:flex;flex-wrap:wrap;gap:8px}.chips button{min-height:40px;padding:7px 13px;border-radius:999px;border:1px solid rgba(99,236,255,.45);background:none;font-size:14px;text-align:left}.chips button:hover{background:rgba(99,236,255,.12)}
form{display:flex;gap:8px;padding:12px;border-top:1px solid rgba(145,225,255,.18);background:#0f2435}
input{flex:1;min-width:0;min-height:46px;padding:0 14px;border-radius:12px;border:1px solid rgba(145,225,255,.4);background:#07131f;font-size:16px}input::placeholder{color:#93a9b7}
.send{min-height:46px;padding:0 16px;border:0;border-radius:12px;background:#63ecff;color:#04131d;font-weight:800}
.note{margin:0;padding:0 14px 11px;background:#0f2435;font-size:12.5px;color:#a9bcc9}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
@media(max-width:480px){.wrap{right:12px;bottom:12px}}
@media print{.wrap{display:none}}
</style>
<div class="wrap">
<button class="open" type="button" aria-expanded="false"><span aria-hidden="true">?</span> Ask the guides</button>
<section class="panel" role="dialog" aria-labelledby="t" hidden>
<header><div><h2 id="t">SEA Guide Assistant</h2><p>Automated search of our guides</p></div><button class="close" type="button" aria-label="Close assistant">&times;</button></header>
<div class="log" role="log" aria-live="polite" tabindex="0" aria-label="Conversation"></div>
<form><label class="sr" for="q">Your question</label><input id="q" autocomplete="off" maxlength="200" placeholder="Type your question"><button class="send" type="submit">Ask</button></form>
<p class="note">General education only. Your questions stay in this browser.</p>
</section></div>`;
  const $=s=>root.querySelector(s),panel=$('.panel'),opener=$('.open'),log=$('.log'),input=$('input');

  const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n};
  const link=(text,href,cls)=>{const a=el('a',text,cls);a.href=href;return a};
  function say(nodes,cls=''){const m=el('div','','msg '+cls);m.append(...nodes);log.append(m);const y=m.offsetTop-log.offsetTop-10;log.scrollTop=cls==='me'?log.scrollHeight:y;return m}
  const list=items=>{const ul=el('ul');items.forEach(([t,h])=>{const li=el('li');li.append(h?link(t,h):t);ul.append(li)});return ul};
  function chips(){const c=el('div','','chips');CHIPS.forEach(t=>{const b=el('button',t);b.type='button';b.onclick=()=>ask(t);c.append(b)});log.append(c)}
  const contact=()=>{const p=el('p','You can email the academy at ');p.append(link(EMAIL,'mailto:'+EMAIL),'.');return p};

  function answer(r,all){
    const {page,heading,id}=r.d,parts=excerpt(r),nodes=[el('h3',heading===page.t?page.t:heading)];
    if(parts.length>1&&parts.slice(1).every(p=>p.length<230)&&parts.length>2){nodes.push(el('p',parts[0]),list(parts.slice(1).map(p=>[p])))}
    else parts.forEach(p=>nodes.push(el('p',p)));
    nodes.push(link('Read more: '+page.t,page.u+(id?'#'+id:''),'more'));
    const seen=new Set([page.u]),also=[];
    for(const x of all){if(x.score<all[0].score*.45||also.length>1)break;if(!seen.has(x.d.page.u)){seen.add(x.d.page.u);also.push([x.d.page.t,x.d.page.u])}}
    if(also.length)nodes.push(el('p','See also:'),list(also));
    say(nodes);
  }
  async function ask(text){
    const q=text.trim();if(!q)return;
    say([el('p',q)],'me');input.value='';
    if(DANGER.test(q))return say([el('h3','If anyone is in danger, act now'),el('p','Do not wait for an answer here. Move away from the danger, call the emergency services and tell your supervisor. Do not touch the equipment.')],'warn');
    if(/^(hi+|hello|hey|salam|assalam\S*|good (morning|afternoon|evening))\b[\s\S]{0,12}$/i.test(q))return say([el('p','Hello. Ask me about motors, pumps, drives, PLCs, HVAC, maintenance, energy or studying in Germany.')]);
    if(/^(thanks?|thank you|ok(ay)?|great|bye)\b.{0,15}$/i.test(q))return say([el('p','You are welcome. Ask another question any time.')]);
    if(/\b(are you|is this) (an? )?(ai|human|real|robot|bot|person)\b|who are you/i.test(q))return say([el('p','I am an automated search assistant, not a person. I find passages in the academy\u2019s own guides and show you where they come from.')]);
    if(/\b(contact|email|e-mail|phone|call|whatsapp|speak|talk)\b.*\b(you|someone|academy|sajjad|person|engineer|human)\b|^(contact|email|phone)\b/i.test(q))return say([contact()]);
    if(/\bcertificat(e|es|ion)\b/i.test(q)&&terms(q).length<3)return say([el('h3','Will I get a certificate?'),el('p','Not yet. Completion certificates are planned for a future version of the learning system.'),link('Read more: FAQ','/faq.html','more')]);
    if(/\b(is|are) (it|this|the (site|website|courses?|guides?)|they|everything) (really )?free\b|^(price|cost|free)\??$/i.test(q))return say([el('h3','Is it free?'),el('p','Yes. The courses, engineering guides and calculators are free, and you can read the guides without an account.'),link('Read more: FAQ','/faq.html','more')]);
    if(PROJECT.test(q))return say([el('p','I cannot give advice, designs or approvals for a specific project. Please use a licensed engineer for that. I can explain the general topic: try asking about the equipment or the fault.')]);
    if(/\bcalculat(or|ors)\b/i.test(q)&&terms(q).length<3||/\btools\b/i.test(q))return say([el('p','These calculators are free:'),list(TOOLS)]);
    try{
      const hits=search(await load(),q);
      if(hits.length)return answer(hits[0],hits);
      const p=el('p','I could not find that in our guides. Try fewer or different words, or browse the ');p.append(link('engineering guides','/guides/'),'.');
      say([p,contact()]);
    }catch(error){
      const p=el('p','I could not load the guides just now. Check your connection and try again, or open the ');p.append(link('engineering guides','/guides/'),'.');say([p]);
    }
  }
  function toggle(show){
    panel.hidden=!show;opener.hidden=show;opener.setAttribute('aria-expanded',String(show));
    if(show){if(!log.childElementCount){say([el('p','Hello. Ask an engineering question and I will find the answer in our guides.')]);chips()}input.focus();load().catch(()=>{})}else opener.focus();
  }
  opener.onclick=()=>toggle(true);$('.close').onclick=()=>toggle(false);
  panel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();toggle(false)}});
  $('form').addEventListener('submit',e=>{e.preventDefault();ask(input.value)});
})();

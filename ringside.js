// Only runs after the player has initialised. Optional features cannot block checkout.
(()=>{
 const {upcoming,fD,LIVE_FOR}=window.partySchedule;
 const $=id=>document.getElementById(id);
 function saveFile(blob,name){
   const link=document.createElement('a');
   link.href=URL.createObjectURL(blob);link.download=name;
   document.body.append(link);link.click();link.remove();
   setTimeout(()=>URL.revokeObjectURL(link.href),60000);
 }
 function scheduleUI(){
   const deck=$('sched'),buttons=document.querySelectorAll('.deck button'), counter=$('positionText');
   const utc=date=>new Date(date).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
   const escapeICS=text=>text.replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/[,;]/g,m=>'\\'+m);
   function fold(line){
     let out='',length=0;
     const encoder=new TextEncoder();
     for(const char of line){
       const bytes=encoder.encode(char).length;
       if(length+bytes>74){out+='\r\n ';length=1}
       out+=char;length+=bytes;
     }
     return out;
   }
   function calendar(event){
     const start=event.f.getTime()-15*60000;
     const end=event.st?Date.parse(event.st.at(-1)[1]):event.f.getTime()+LIVE_FOR;
     const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//UFC Access//Fan watch parties//EN','CALSCALE:GREGORIAN',
       'BEGIN:VEVENT','UID:'+utc(event.f)+'@ufcaccess.com','DTSTAMP:'+utc(Date.now()),'DTSTART:'+utc(start),'DTEND:'+utc(end),
       'SUMMARY:'+escapeICS(event.n+' watch party · '+event.h),'LOCATION:https://ufcaccess.com/',
       'DESCRIPTION:'+escapeICS('The room opens 15 minutes before the first fight. Live commentary and group chat only. Watch the fights on your own service. End time is approximate.'),
       'URL:https://ufcaccess.com/','END:VEVENT','END:VCALENDAR',''];
     saveFile(new Blob([lines.map(fold).join('\r\n')],{type:'text/calendar;charset=utf-8'}),'UFC-Access-'+event.first.slice(0,10)+'.ics');
   }
   function progress(){
     const cards=[...deck.querySelectorAll('.ev')];
     const max=deck.scrollWidth-deck.clientWidth;
     const visible=cards.filter(card=>{
       const r=card.getBoundingClientRect(),parent=deck.getBoundingClientRect();
       return r.left>=parent.left-2 && r.right<=parent.right+2;
     }).map(card=>cards.indexOf(card)+1);
     buttons[0].disabled=deck.scrollLeft<2;
     buttons[1].disabled=deck.scrollLeft>=max-2;
     const text=visible.length?(visible.length===1?visible[0]:visible[0]+'–'+visible.at(-1))+' / '+cards.length:'';
     if(counter.textContent!==String(text))counter.textContent=text;
   }
   function decorate(){
     const events=upcoming();
     deck.querySelectorAll('.ev').forEach((card,i)=>{
       if(card.querySelector('.save-time')||!events[i])return;
       const event=events[i],btn=document.createElement('button');
       btn.type='button';btn.className='save-time';btn.textContent='Add to calendar';
       btn.setAttribute('aria-label','Add '+event.h+' watch party to calendar, '+fD.format(event.f));
       btn.onclick=()=>calendar(event);
       card.append(btn);
     });
     document.querySelector('.deck').hidden=!events.length;
     progress();
   }
   decorate();
   new MutationObserver(decorate).observe(deck,{childList:true});
   deck.addEventListener('scroll',progress,{passive:true});addEventListener('resize',progress);
   $('nextCalendar').onclick=()=>{const e=upcoming()[0];if(e)calendar(e)};
 }
 function navigation(){
   const menu=$('navMenu'),nav=$('siteNav'),header=$('hdr');
   const close=()=>{header.classList.remove('expanded');menu.setAttribute('aria-expanded','false');menu.setAttribute('aria-label','Open navigation')};
   menu.onclick=()=>{
     if(header.classList.contains('expanded')){close();return}
     header.classList.add('expanded');menu.setAttribute('aria-expanded','true');menu.setAttribute('aria-label','Close navigation');
   };
   nav.addEventListener('click',e=>{if(e.target.closest('a'))close()});
   document.addEventListener('click',e=>{if(!e.target.closest('#hdr')||e.target.closest('.logo'))close()});
   document.addEventListener('focusin',e=>{if(!header.contains(e.target))close()});
   document.addEventListener('keydown',e=>{if(e.key==='Escape'&&header.classList.contains('expanded')){close();menu.focus()}});
   matchMedia('(max-width:900px)').addEventListener('change',close);
   const motion=$('motion'),root=document.documentElement;
   const system=matchMedia('(prefers-reduced-motion: reduce)');
   function apply(){
     const paused=system.matches||root.classList.contains('quiet');
     motion.hidden=system.matches;
     motion.setAttribute('aria-pressed',String(paused));
     motion.title=paused?'Resume effects':'Pause effects';
     motion.setAttribute('aria-label',motion.title);
     dispatchEvent(new Event('ua:motion'));
   }
   motion.onclick=()=>{
     root.classList.toggle('quiet');
     try{localStorage.setItem('ua_quiet',root.classList.contains('quiet')?'1':'0')}catch{}
     apply();
   };
   system.addEventListener('change',apply);apply();
 }
 function timeline(){
   const section=$('walk');
   const intro=section.querySelector('.walk-copy');
   const glow=$('glow');
   let frame=0;
   const move=e=>{
     if(frame||!section.offsetHeight||scrollY>section.offsetHeight||document.documentElement.classList.contains('quiet')||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
     frame=requestAnimationFrame(()=>{
       frame=0;const bounds=section.getBoundingClientRect();
       glow.style.translate=(e.clientX-bounds.width*.72)*.2+'px '+(e.clientY-bounds.top-bounds.height*.55)*.2+'px';
     });
   };
   if(matchMedia('(hover:hover) and (pointer:fine)').matches)section.addEventListener('pointermove',move,{passive:true});
   const wall=$('wall');
   const sync=()=>{
     const locked=$('player').classList.contains('locked');
     wall.inert=!locked;
     wall.setAttribute('aria-hidden',String(!locked));
     document.documentElement.classList.toggle('streaming',$('player').classList.contains('is-live'));
   };
   new MutationObserver(sync).observe($('player'),{attributes:true,attributeFilter:['class']});sync();
 }
 function arrival(){
   const clock=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',hour:'2-digit',minute:'2-digit',hour12:false});
   let lastEvent;
   function show(){
     const event=upcoming()[0];
     if(!event){$('arrival').hidden=true;return}
     if(event===lastEvent)return;
     lastEvent=event;
     for(const [key,t] of [['Doors',new Date(event.f.getTime()-900000)],['First',event.f],['Main',event.m]]){
       $('time'+key).textContent=t?clock.format(t):'TBC';
       $('day'+key).textContent=t?fD.format(t):'Pending';
     }
     if(event.first!==$('card').dataset.first){
       const link=document.querySelector('.walk-links a:last-child');
       link.href='#schedule';link.firstChild.textContent='Schedule ';
       $('card').classList.add('pending');
       $('cardUpdate').hidden=false;
       $('picks').hidden=$('pickFilters').hidden=true;
       $('card').querySelector('.kick').textContent=event.n;
     }
   }
   show();
   new MutationObserver(show).observe($('sched'),{childList:true});
 }
// An optional personal score sheet. Scores and predictions are independent.
function judgeDesk(){
 const event=upcoming()[0];
 const bouts=[...$('card').querySelectorAll('.bout')].map(row=>[...row.querySelectorAll('.f')].map(button=>button.firstChild.textContent.trim()));
 if(event?.first!==$('card').dataset.first||!bouts.length)return;
 const choice=$('matchChoice'),desk=$('desk'),options=['10–8','10–9','10–10','9–10','8–10'];
 const series=[...desk.querySelectorAll('[data-rounds]')];
 const rows=$('rounds');
 const storageKey='ua_judge_'+event.first;
 let rounds=3,scores=[],fighters=[],memory={},stored=true;
 try{
   const parsed=JSON.parse(localStorage.getItem(storageKey));
   if(parsed && typeof parsed==='object'&&!Array.isArray(parsed))memory=parsed;
 }catch{stored=false}
 const key=()=>fighters.join(' / ');
 for(const [i,names] of bouts.entries())choice.add(new Option(names.join(' vs '),String(i)));
 function update(){
   const lines=scores.slice(0,rounds).filter(Boolean);
   let red=0,blue=0;
   for(const score of lines){
     const [a,b]=score.split('–').map(Number);red+=a;blue+=b;
   }
   $('totalA').textContent=lines.length?red:'–';$('totalB').textContent=lines.length?blue:'–';
   const lead=red===blue?'Level':fighters[red>blue?0:1]+' ahead';
   $('judgeLine').textContent=lines.length?lead+' · '+lines.length+' / '+rounds+' scored':'Choose a score to start.';
   $('scoreCopy').disabled=!lines.length;
   $('scoreCopy').textContent='Copy score';$('scoreText').hidden=true;
   rows.querySelectorAll('[data-score]').forEach(btn=>btn.setAttribute('aria-pressed',String(scores[Number(btn.dataset.i)]===btn.dataset.score)));
   series.forEach(btn=>btn.setAttribute('aria-pressed',String(Number(btn.dataset.rounds)===rounds)));
   $('scoreNote').textContent='Tap a score for each completed round. Tap again to clear it. '+(stored?'These are your own scores, saved on this device.':'Device storage unavailable. Copy your score before leaving.');
 }
 function save(){
   memory[key()]={rounds,scores};
   try{localStorage.setItem(storageKey,JSON.stringify(memory))}catch{stored=false}
   update();
 }
 function render(){
   rows.replaceChildren();
   for(let i=0;i<rounds;i++){
     const row=document.createElement('div'),label=document.createElement('span');
     row.setAttribute('role','group');row.setAttribute('aria-label','Round '+(i+1));
     label.textContent='R'+(i+1);
     row.append(label);
     for(const value of options){
       const button=document.createElement('button');
       button.type='button';button.dataset.i=i;button.dataset.score=value;button.textContent=value;
       const [a,b]=value.split('–');
       button.setAttribute('aria-label',fighters[0]+' '+a+', '+fighters[1]+' '+b);
       button.onclick=()=>{scores[i]=scores[i]===value?null:value;save()};
       row.append(button);
     }
     rows.append(row);
   }
   update();
 }
 function select(){
   fighters=bouts[Number(choice.value)];
   const previous=memory[key()]||{};
   rounds=[3,5].includes(previous.rounds)?previous.rounds:(choice.value==='0'?5:3);
   scores=Array.from({length:5},(_,i)=>options.includes(previous.scores?.[i])?previous.scores[i]:null);
   $('scoreNameA').textContent=fighters[0];$('scoreNameB').textContent=fighters[1];render();
 }
 $('judge').hidden=false;$('scoreLink').hidden=false;
 choice.onchange=select;
 for(const button of series)button.onclick=()=>{rounds=Number(button.dataset.rounds);render();save()};
 function toggle(open){
   if(open&&!fighters.length)select();
   desk.hidden=!open;
   $('judgeOpen').setAttribute('aria-expanded',String(open));
   $('judgeOpen').textContent=open?'Close scorecard':'Score a fight';
 }
 $('judgeOpen').onclick=()=>toggle(desk.hidden);
 $('scoreLink').onclick=()=>toggle(true);
 $('scoreCopy').onclick=async()=>{
   const summary=scores.slice(0,rounds).map((s,i)=>s?'R'+(i+1)+' '+s:'').filter(Boolean);
   const text=['My scorecard · '+event.n,fighters.join(' vs '),$('totalA').textContent+'–'+$('totalB').textContent,summary.join(' · '),'https://ufcaccess.com/#judge'].join('\n');
   try{await navigator.clipboard.writeText(text);$('scoreCopy').textContent='Copied'}
   catch{const input=$('scoreText');input.value=text;input.hidden=false;input.focus();input.select()}
 };
 if(location.hash==='#judge')toggle(true);
}
// Predictions are saved against a matchup, so late replacements can't inherit a pick.
function fightPicks(){
  const event=upcoming()[0], card=$('card'), groups=[...card.querySelectorAll('.bouts')];
  const list=[...card.querySelectorAll('.bout')].map(row=>{
    const fighters=[...row.querySelectorAll('.f')];
    const names=fighters.map(el=>el.firstChild.textContent.trim());
    return {row,fighters,names,key:names.slice().sort().join(' / '),main:row.parentNode.id==='bouts'};
  }).filter(match=>match.names.length===2);
  if(!event || !list.length || event.first!==card.dataset.first){
    card.classList.add('pending');
    $('cardUpdate').hidden=false;
    card.querySelector('.kick').textContent=event?event.n:'Fight night';
    return;
  }
  const storageKey='ua_picks_'+event.first;
  let stored={},persistent=true;
  try{stored=JSON.parse(localStorage.getItem(storageKey)||'{}')||{}}catch{persistent=false}
  let filter='all';
  const count=$('pickCount'), meter=$('pickMeter'), slip=$('slip');
  const end=card.querySelector('.pick-end');
  groups.at(-1).after(end);
  $('picks').hidden=$('pickFilters').hidden=false;
  meter.max=list.length;
  const chosen=()=>list.filter(match=>match.winner);
  function update(){
    const total=chosen().length;
    meter.value=total;
    count.textContent=total+' / '+list.length+' picked';
    $('pickReview').disabled=!total;
    $('pickEnd').textContent='View my picks ('+total+')';
    end.hidden=!total;
    if(!persistent)$('pickHint').textContent='Tap a fighter to pick them. Storage is unavailable, so save an image before leaving this page.';
    for(const match of list){
      match.row.hidden=filter==='main'&&!match.main || filter==='open'&&!!match.winner;
      match.fighters.forEach((button,i)=>button.setAttribute('aria-pressed',String(match.winner===match.names[i])));
    }
    groups.forEach(group=>{
      group.hidden=!group.querySelector('.bout:not([hidden])');
      if(group.previousElementSibling?.classList.contains('stage-h'))group.previousElementSibling.hidden=group.hidden;
    });
    $('picksComplete').hidden=!(filter==='open' && total===list.length);
  }
  list.forEach(match=>{
    if(match.names.includes(stored[match.key]))match.winner=stored[match.key];
    match.fighters=match.fighters.map((label,i)=>{
      const button=document.createElement('button');
      button.type='button';button.className='f';
      button.append(...label.childNodes);
      button.setAttribute('aria-label','Pick '+match.names[i]+' against '+match.names[1-i]);
      label.replaceWith(button);
      button.onclick=()=>{
        match.winner=match.winner===match.names[i]?null:match.names[i];
        try{localStorage.setItem(storageKey,JSON.stringify(Object.fromEntries(chosen().map(m=>[m.key,m.winner]))))}
        catch{persistent=false}
        update();
        if(match.row.hidden){
          const next=list.slice(list.indexOf(match)+1).find(m=>!m.row.hidden)||list.find(m=>!m.row.hidden);
          (next?.fighters[0]||$('pickEnd')).focus({preventScroll:true});
        }
      };
      return button;
    });
  });
  for(const button of $('pickFilters').children)button.onclick=()=>{
    filter=button.dataset.filter;
    for(const other of $('pickFilters').children)other.setAttribute('aria-pressed',String(other===button));
    update();
  };
  update();
  const heading=event.n+' · '+fD.format(event.f);
  function review(){
    $('slipEvent').textContent=heading+' · '+chosen().length+' of '+list.length;
    $('pickStatus').textContent='';
    $('copyFallback').hidden=true;
    $('slipList').replaceChildren(...chosen().map(m=>{
      const li=document.createElement('li'),opponent=document.createElement('small');
      opponent.textContent='vs '+m.names.find(n=>n!==m.winner);
      li.append(m.winner,opponent);return li;
    }));
    slip.showModal();slip.scrollTop=0;
  }
  $('pickReview').onclick=$('pickEnd').onclick=review;
  $('closePicks').onclick=$('editSlip').onclick=()=>slip.close();
  $('copySlip').onclick=async()=>{
    const message=['My picks · '+heading,...chosen().map(m=>m.winner+' over '+m.names.find(n=>n!==m.winner)),'https://ufcaccess.com/#card'].join('\n');
    try{await navigator.clipboard.writeText(message);$('pickStatus').textContent='Picks copied.'}
    catch{const field=$('copyFallback');field.hidden=false;field.value=message;field.focus();field.select();$('pickStatus').textContent='Select and copy your picks below.'}
  };
  $('exportSlip').onclick=async()=>{
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d'),picks=chosen();
    canvas.width=1080;canvas.height=1920;
    const grad=ctx.createLinearGradient(0,0,800,1600);
    grad.addColorStop(0,'#450914');grad.addColorStop(.33,'#100f14');grad.addColorStop(1,'#08090b');
    ctx.fillStyle=grad;ctx.fillRect(0,0,1080,1920);
    ctx.strokeStyle='#ffffff0d';ctx.lineWidth=3;
    for(let i=-2000;i<3200;i+=78){
      ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i-1920,1920);ctx.stroke();
    }
    await document.fonts.ready;
    function type(text,x,y,size,col,max=944,align='left',family='Oswald'){
      ctx.textAlign=align;ctx.fillStyle=col;ctx.font=size+'px '+family+',sans-serif';
      ctx.fillText(text,x,y,max);
    }
    ctx.fillStyle='#ff253c';ctx.fillRect(68,102,12,44);
    type('UFC ACCESS',100,142,44,'#fff');
    type(fD.format(event.f).toUpperCase(),1012,140,38,'#fff',400,'right');
    type('MY FIGHT PICKS',62,295,126,'#fff');
    type(event.n.toUpperCase()+'   /   '+event.h.toUpperCase(),70,374,46,'#ff6070');
    const pitch=Math.min(187,1290/picks.length),start=445;
    picks.forEach((match,i)=>{
      const y=start+i*pitch;
      ctx.fillStyle=i%2?'#15161bea':'#202126eb';ctx.fillRect(68,y,944,pitch-4);
      const base=y+pitch*.5+15;
      type(String(list.indexOf(match)+1).padStart(2,'0'),90,base,33,'#ff5867',75);
      type(match.winner.toUpperCase(),173,base,Math.min(60,pitch*.46),'#fafafa',488);
      type('vs '+match.names.find(n=>n!==match.winner),987,base,31,'#c7c9d0',285,'right','Arial');
    });
    if(picks.length<6){
      const y=470+picks.length*pitch;
      ctx.save();ctx.beginPath();ctx.rect(68,y,944,1700-y);ctx.clip();ctx.translate(546,(1700+y)/2);ctx.rotate(Math.PI/8);
      for(let r=95;r<780;r+=34){
        ctx.beginPath();for(let j=0;j<8;j++)ctx.lineTo(Math.cos(j*Math.PI/4)*r,Math.sin(j*Math.PI/4)*r);
        ctx.closePath();ctx.lineWidth=4;ctx.strokeStyle='#ec233637';ctx.stroke();
      }
      ctx.restore();
    }
    ctx.fillStyle='#ed203b';ctx.fillRect(68,1780,944,4);
    type('UFCACCESS.COM',68,1855,46,'#fff');
    type(picks.length+' / '+list.length+'  PICKS',1012,1855,38,'#ced0d5',380,'right');
    canvas.toBlob(blob=>{
      if(!blob){$('pickStatus').textContent='Image unavailable. Try Copy picks.';return}
      saveFile(blob,'Fight-picks-'+event.first.slice(0,10)+'.png');
      $('pickStatus').textContent='Image ready. Check your downloads.';
    },'image/png');
  };
}

 for(const setup of [navigation,timeline,scheduleUI,arrival,fightPicks,judgeDesk]){
   try{setup()}catch(error){console.warn(setup.name,error)}
 }
})();

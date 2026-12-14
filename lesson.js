'use strict';
const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s));
const el=(tag,cls='',txt='')=>{let e=document.createElement(tag);e.className=cls;e.textContent=txt;return e};
function b(txt,fn,cls=''){let e=el('button',cls,txt);e.type='button';e.addEventListener('click',fn);return e}
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
let active=lesson.cases[0],current=0,keys=null,film=null;
const notes={},picks={};
function quiz(parent,question,opts,ok,feedback,answer,notify){
 parent.replaceChildren();let group=el('div','options');group.setAttribute('role','group');group.setAttribute('aria-label',question);
 const out=el('div','feedback');out.setAttribute('role','status');
 const btns=opts.map((op,i)=>{
  let item=b('',()=>select(i));item.append(el('span','',String.fromCharCode(i+65)),document.createTextNode(op));
  item.setAttribute('aria-pressed','false');group.append(item);return item
 });
 function select(i,save=true){
  btns.forEach((v,j)=>v.setAttribute('aria-pressed',String(i===j)));
  out.replaceChildren(el('b','',i===ok?'Best supported':'Look again'),document.createTextNode(feedback[i]));
  if(save&&notify)notify(i);
 }
 parent.append(el('p','question',question),group,out);
 if(Number.isInteger(answer))select(answer,false)
}
const reading=lesson.read;
quiz($('#retrieval'),reading.ask,reading.opts,reading.ok,reading.fb);
function pauseAll(){all('video').forEach(v=>v.pause())}
function makePlayer(parent,info,isCore){
 parent.replaceChildren();
 let v=el('video');v.preload='none';v.controls=true;v.playsInline=true;v.poster=info.cover;v.src=info.src;v.setAttribute('aria-label',info.title);
 let track=v.addTextTrack('captions','English','en');track.mode='hidden';
 for(const [a,end,t] of info.cues)track.addCue(new VTTCue(a,end,t));
 track.mode='showing';
 const tools=el('div','tools');
 function toggle(label,handler){
  const l=el('label'),input=el('input');input.type='checkbox';input.checked=true;
  input.onchange=()=>handler(input.checked);l.append(input,document.createTextNode(label));tools.append(l);return input
 }
 const stops=toggle('Thinking pauses',()=>{}),cc=toggle('English captions',on=>track.mode=on?'showing':'disabled');
 v.textTracks.onchange=()=>{cc.checked=track.mode==='showing'};
 let link=el('a','','Open MP4 ↗');link.href=info.src;link.target='_blank';link.rel='noopener';tools.append(link);
 const msg=el('p','notch');msg.hidden=true;msg.setAttribute('role','status');
 const det=el('details','captionText');det.append(el('summary','','Read the timed transcript'));
 const intro=el('p','note',isCore?'Choose a time to mark it for your answer and move to that point.':'Choose a time to move to that scene. Stop at the question before reading on.');det.append(intro);
 for(let [s,line] of info.lines){
  const div=el('div','cue');const bt=b(clock(s),()=>{v.pause();if(isCore)mark(s);if(v.preload==='none')v.preload='metadata';v.currentTime=s;if(isCore)intro.textContent='Marked '+clock(s)+' for question 2. Select another time to change it.'});
  bt.setAttribute('aria-label','Go to '+clock(s)+(isCore?' and mark time':''));
  div.append(bt,el('p','',line));det.append(div);
 }
 det.ontoggle=()=>{if(det.open)v.pause()};
 v.addEventListener('error',()=>{msg.hidden=false;msg.textContent='Video unavailable. Use the complete timed transcript below.'});
 parent.append(v,tools,msg,det);
 let pausedAt=-1,ready=new Set(),past=0;
 const cues=isCore?[106.2,172.25]:[info.pause];
 const resume=isCore?$('#resume'):$('#caseResume');
 function check(){
  const t=v.currentTime;
  cues.forEach((s,i)=>{if(t<s-1)ready.delete(i)});
  if(!v.seeking&&!v.paused&&stops.checked&&t-past<1.6){
    for(let i=0;i<cues.length;i++)if(t>=cues[i]&&!ready.has(i)&&t<cues[i]+1.6){
      ready.add(i);pausedAt=i;v.pause();resume.hidden=false;
      if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
      if(isCore){
       $('#thinktitle').textContent='Pause '+(i+1)+' of 2';
       $('#think').textContent=i===0?'Can June explain a choice in March?':'One transfer, two motives?';
       $('#thinktext').textContent=i===0?'Compare the date officials changed the queue with the day families moved in. Which could the protest have changed?':'A class project and a campaign against rivals can both break up estates. Which rights would you check next?'
      }else{$('#pausenote').textContent='Paused for your prediction. Choose an observation, then continue.'}
      if(innerWidth<931)(isCore?$('#thinktitle'):$('#caseperiod')).scrollIntoView({block:'start'});
      break
    }
  }
  past=t
 }
 v.addEventListener('timeupdate',check);
 v.addEventListener('seeked',()=>{past=v.currentTime});
 v.addEventListener('play',()=>{
  resume.hidden=true;if(!isCore)$('#pausenote').textContent='';
  if(v.currentTime<.5)ready.clear()
 });
 resume.onclick=()=>{
  if(!isCore&&pausedAt===0&&Math.abs(v.currentTime-info.pause)<2)v.currentTime=info.reveal-.18;
  v.play().catch(()=>{msg.hidden=false;msg.textContent='Press play in the video to continue.'})
 };
 v.addEventListener('ended',()=>{
  resume.hidden=true;ready.clear();
  if(isCore){
   $('#thinktitle').textContent='Your prediction';$('#think').textContent='Where would tenants hesitate?';
   $('#thinktext').textContent='Point to a rule and a possible consequence. Save your initial prediction before the seminar.'
  }
 });
 return v
}
function pickCase(i){
 if(film){notes[active.id]=$('#pair').value;film.pause();film.removeAttribute('src');film.load()}
 active=lesson.cases[i];let a=active;
 all('#cases button').forEach((item,k)=>item.setAttribute('aria-pressed',String(k===i)));
 $('#caseperiod').textContent=a.period;$('#caseTitle').textContent=a.title;$('#hook').textContent=a.hook;
 $('#readmore').textContent=({
  china:'Albertus, pp. 7–8 · How might regular contact create leverage after an award? What would limit it?',
  poland:'Albertus, p. 7 · What would show that pressure changed the timing of the decision? Why might workers still withhold support?',
  mongolia:'Albertus, pp. 7–8 · Both a class project and an attack on rivals can happen early. Which owners are the revealing exceptions?',
  italy:'Albertus, p. 7 · Which group might credit the regime? Can a payroll show that its views changed?',
  congo:'Albertus, p. 7 · Who controls the reserve? What later payment would make a claim about upward redistribution less secure?'
 })[a.id];
 $('#house').textContent=a.house;$('#pair').value=notes[a.id]||'';
 $('#boundary').textContent=a.bound;
 $('#refs').replaceChildren();for(const [title,href] of a.refs){
   const l=el('a','',title+' ↗');l.href=href;l.target='_blank';l.rel='noopener noreferrer';$('#refs').append(l)
 }
 $('#readmore').hidden=!Number.isInteger(picks[a.id]);
 quiz($('#casequestion'),a.ask,a.opts,a.ok,a.fb,picks[a.id],j=>{picks[a.id]=j;$('#readmore').hidden=false});
 $('#casequestion').prepend(el('p','notch',''));
 $('#casequestion .notch').id='pausenote';$('#pausenote').setAttribute('role','status');
 const re=b('Continue film →',()=>{},'primary');re.id='caseResume';re.hidden=true;re.style.marginTop='12px';$('#casequestion').append(re);
 film=makePlayer($('#casePlayer'),a,false)
}
for(const [i,d] of lesson.cases.entries()){
 const item=b(d.place,()=>{if(d.id!==active.id)pickCase(i)});
 item.append(el('span','',clock(d.duration)));item.title=d.title;$('#cases').append(item)
}
function mark(t){$('#stamp').value=clock(t);updateStamp()}
function updateStamp(){
 const text=$('#stamp').value.trim(),valid=/^[0-4]:[0-5]\d$/.test(text)&&text<='4:22';
 $('#stampHint').textContent=!text?'You can also select a time from the transcript.':valid?'Marked '+text+' for question 2. Include it in your answer.':'Use m:ss between 0:00 and 4:22.';
 $('#timing').textContent=(valid?'You marked '+text+'. ':'')+'Include a timestamp from Who gets the keys? and a printed page number from Albertus. Explain what the passage supports.'
}
$('#stamp').oninput=updateStamp;$('#stampNow').onclick=()=>mark(keys.currentTime);
function move(i,scroll=true){
 pauseAll();current=i;all('.step').forEach((v,k)=>v.hidden=k!==i);
 all('#nav button').forEach((v,k)=>{if(k===i)v.setAttribute('aria-current','step');else v.removeAttribute('aria-current')});
 if(i===1&&!film)pickCase(0);
 if(i===2&&!keys)keys=makePlayer($('#keysPlayer'),lesson.core,true);
 if(i===3){updateStamp();$('#reminder').textContent=film?active.place+' · '+($('#pair').value.trim()||active.house):'Bring one example from your historical case and one reason to revise your prediction.'}
 if(scroll){$('#work').focus({preventScroll:true});$('#nav').scrollIntoView({block:'start'})}
}
all('[data-next]').forEach(x=>x.onclick=()=>move(+x.dataset.next));
all('[data-step]').forEach(x=>x.onclick=()=>move(+x.dataset.step));
$('#top').onclick=()=>move(3);
for(const option of ['Town A','Town B','No difference expected','I need more information']){
 const input=document.createElement('input');input.type='radio';input.name='vote';input.value=option;
 const lbl=el('label');lbl.append(input,document.createTextNode(option));$('#votes').append(lbl)
}
function count(){
 let n=($('#q2').value+' '+$('#q3').value).trim().split(/\s+/).filter(Boolean).length;
 $('#count').textContent=n+' words across 2 and 3'+(n<60?' · '+(60-n)+' more to reach 60':n>90?' · cut at least '+(n-90):' · within range');
 $('#count').classList.toggle('ok',n>=60&&n<=90);
}
for(const f of ['#q2','#q3'])$(f).oninput=count;
for(const copy of all('[data-copy]'))copy.onclick=async()=>{
 const v=$('#'+copy.dataset.copy);
 if(!v.value.trim()){v.focus();$('#copymsg').textContent='Write an answer first.';return}
 try{await navigator.clipboard.writeText(v.value);copy.textContent='Copied ✓';$('#copymsg').textContent='Copied. Paste into the matching field in Google Forms.';setTimeout(()=>copy.textContent=copy.dataset.copy==='ai'?'Copy declaration':'Copy answer '+copy.dataset.copy.slice(1),2000)}
 catch{v.focus();v.select();$('#copymsg').textContent='Text selected. Use your device’s Copy command.'}
}
$('#save').onclick=()=>{
 if(film)notes[active.id]=$('#pair').value;
 const txt=['Session 11 · Private draft · Submit through the UW form',...lesson.cases.filter(c=>notes[c.id]).map(c=>c.place+' — '+notes[c.id]),'Housing film time — '+$('#stamp').value,'1. '+($('input[name=vote]:checked')?.value||''),'2. '+$('#q2').value,'3. '+$('#q3').value,'4. '+$('#ai').value,'In class — What can a reply tell us about payment?'].join('\n\n');
 const a=el('a');a.href=URL.createObjectURL(new Blob([txt],{type:'text/plain;charset=utf-8'}));a.download='Session 11 - my draft.txt';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1200);$('#saved').textContent='Download requested. Submit separately in the UW form.'
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseAll()});
move(0,false);count();

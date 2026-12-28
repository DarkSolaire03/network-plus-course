'use strict';
const C = window.COURSE;
const LESSONS = [];
C.modules.forEach(m => m.lessons.forEach(l => LESSONS.push({...l, module: m.module, moduleName: m.name})));
const byId = Object.fromEntries(LESSONS.map(l => [l.id, l]));
const MCQ = window.MCQ || [];
const PBQS = window.PBQ || [];
const DRILLS = window.DRILLS || {subnetting:[],ports:[],standards:[],acronyms:[]};
const AIDS = window.STUDY_AIDS || {cheatIntro:'',cheatSections:[],labsIntro:'',labs:[]};
const KEY = 'network-plus-portal-v1';
let S = load();
function load(){ try { const v = JSON.parse(localStorage.getItem(KEY)); return v ? {...fresh(), ...v} : fresh(); } catch(e){ return fresh(); } }
function fresh(){ return {status:{}, bookmarks:[], weak:[], scores:[], notes:{}, knownTerms:{}, lastLesson:null, mcq:{}, pbq:{}, drills:{}, labs:{}}; }
function save(){ localStorage.setItem(KEY, JSON.stringify(S)); }
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const doneCount = list => list.filter(l => S.status[l.id] === 'done').length;
const pct = (a,b) => b ? Math.round(100*a/b) : 0;
function statusIcon(id){ const s=S.status[id]; return s==='done'?'<span class="st-done">✓</span>':s==='review'?'<span class="st-review">!</span>':'<span class="st-none">○</span>'; }
function nextLesson(){ return LESSONS.find(l => S.status[l.id] !== 'done') || null; }

/* ---------- schedule data ---------- */
const WEEKS = [
 [1,'Jan 4–10','2027-01-04','Module 1: Explaining Network Topologies (light week — court Thu Jan 7, no study that day)',6],
 [2,'Jan 11–17','2027-01-11','Module 2: Supporting Cabling and Physical Installations, first 9 lessons',9],
 [3,'Jan 18–24','2027-01-18','Module 2 last 4 + Module 3: Configuring Interfaces and Switches (5) + Module 4 first 2',11],
 [4,'Jan 25–31','2027-01-25','Module 4: Configuring Network Addressing, last 8 (subnetting — 15-min drill daily) + Module 5 first 3',11],
 [5,'Feb 1–7','2027-02-01','Module 5 last 2 + Module 6: Implementing Network Services (5) + Module 7: Explaining Application Services (2) + Module 8 first 2',11],
 [6,'Feb 8–14','2027-02-08','Module 8: Supporting Network Management, last 11',11],
 [7,'Feb 15–21','2027-02-15','Module 9: Explaining Network Security Concepts (3) + Module 10 first 8',11],
 [8,'Feb 22–28','2027-02-22','Module 10 last 2 + Module 11: Supporting Network Security Design (2) + Module 12: Configuring Wireless Networks (4) + Module 13: Comparing Remote Access Methods (2) + Module 14 first 1',11],
 [9,'Mar 1–7','2027-03-01','Module 14: Summarizing Cloud Concepts, last 4 + Network Sandbox labs + Practice Exam 1',4],
 [10,'Mar 8–14','2027-03-08','Practice Exams 2–3, weak-spots burn-down. Book the real exam only after two 85%+ scores',0],
];
function currentWeek(){
  const now = new Date(); now.setHours(0,0,0,0);
  const start = new Date('2027-01-04T00:00:00');
  if (now < start) return {before:true, days: Math.ceil((start-now)/864e5)};
  const idx = Math.floor((now-start)/(7*864e5));
  return idx < 10 ? {week: WEEKS[idx]} : {after:true};
}

/* ---------- sidebar ---------- */
let openMods = new Set([1]);
function renderSidebar(currentId){
  const cur = currentId ? byId[currentId] : null;
  if (cur) openMods.add(cur.module);
  $('#sidebar').innerHTML = '<div class="small muted" style="padding:0 4px 6px">COURSE · 14 MODULES · 85 LESSONS</div>' +
    C.modules.map(m => {
      const d = doneCount(m.lessons);
      const open = openMods.has(m.module);
      return `<button class="modhead" data-mod="${m.module}">${open?'▾':'▸'} ${m.module}. ${esc(m.name)}<span class="cnt">${d}/${m.lessons.length}</span></button>` +
        (open ? m.lessons.map(l => `<a class="lessonlink ${l.id===currentId?'current':''}" href="#/lesson/${l.id}">${statusIcon(l.id)}<span>${esc(l.title)}</span><span class="obj">${l.objective}</span></a>`).join('') : '');
    }).join('');
  document.querySelectorAll('.modhead').forEach(b => b.onclick = () => {
    const n = +b.dataset.mod; openMods.has(n) ? openMods.delete(n) : openMods.add(n); renderSidebar(currentId);
  });
}

/* ---------- views ---------- */
function bar(a,b){ return `<div class="bar"><i style="width:${pct(a,b)}%"></i></div>`; }
function viewDashboard(){
  const d = doneCount(LESSONS), nx = nextLesson(), cw = currentWeek();
  const review = LESSONS.filter(l => S.status[l.id]==='review').length;
  $('#main').innerHTML = `
  <h1>Dashboard</h1>
  <div class="grid">
    <div class="card"><div class="muted small">OVERALL PROGRESS</div><div class="big">${d}/85</div>${bar(d,85)}<div class="muted small">${pct(d,85)}% of lessons mastered</div></div>
    <div class="card"><div class="muted small">SCHEDULE</div><div class="big" style="font-size:1.35rem;padding-top:8px">${cw.before?`Starts in ${cw.days} day${cw.days===1?'':'s'}`:cw.after?'Practice phase':`Week ${cw.week[0]} of 10`}</div><div class="muted small">${cw.before?'Monday, January 4, 2027':cw.after?'Book the exam after two 85%+ practice scores':esc(cw.week[3])}</div><p><a class="btn ghost" href="#/schedule">View schedule</a></p></div>
    <div class="card"><div class="muted small">NEEDS REVIEW / WEAK SPOTS</div><div class="big">${review} <span class="muted" style="font-size:1.1rem">lessons ·</span> ${S.weak.length} <span class="muted" style="font-size:1.1rem">weak spots</span></div><p><a class="btn ghost" href="#/weak">Open weak spots</a></p></div>
    <div class="card"><div class="muted small">UP NEXT</div>${nx?`<div style="font-size:1.2rem;font-weight:800;padding-top:6px">${esc(nx.title)}</div><div class="muted small">Module ${nx.module}: ${esc(nx.moduleName)} · Objective ${nx.objective}</div><p><a class="btn" href="#/lesson/${nx.id}">Start lesson</a></p>`:'<div class="big">🎉</div><div class="muted">All 85 lessons mastered. Practice-exam time.</div>'}</div>
  </div>
  <div class="card"><h2>Practice bank</h2><div class="statgrid">
    <div><div class="muted small">MCQ BANK</div><div class="big">${MCQ.length}</div><div class="muted small">+ ${allQuestions().length} lesson questions</div></div>
    <div><div class="muted small">SEEN</div><div class="big">${bankStats().seen}</div><div class="muted small">of ${MCQ.length} MCQs attempted</div></div>
    <div><div class="muted small">ACCURACY</div><div class="big">${bankStats().seen?pct(bankStats().correct,bankStats().attempts)+'%':'—'}</div><div class="muted small">${bankStats().attempts} total attempts</div></div>
    <div><div class="muted small">PBQ DRILLS</div><div class="big">${Object.keys(S.pbq||{}).length}/${PBQS.length}</div><div class="muted small">drills attempted</div></div>
  </div><p class="row"><a class="btn" href="#/quiz">MCQ quiz</a><a class="btn ghost" href="#/pbq">PBQ drills</a><a class="btn ghost" href="#/practice">Timed exam</a></p></div>
  <div class="card"><h2>Study aids</h2><div class="statgrid">
    <div><div class="muted small">SPEED DRILLS</div><div class="big">${Object.values(S.drills||{}).reduce((a,r)=>a+(r.rounds||0),0)}</div><div class="muted small">rounds · best streak ${Math.max(0,...Object.values(S.drills||{}).map(r=>r.bestStreak||0))}</div></div>
    <div><div class="muted small">PACKET TRACER LABS</div><div class="big">${AIDS.labs.filter(l=>(S.labs||{})[l.id]).length}/${AIDS.labs.length}</div><div class="muted small">labs completed</div></div>
    <div><div class="muted small">CHEAT SHEETS</div><div class="big">${AIDS.cheatSections.length}</div><div class="muted small">sections A–H, searchable</div></div>
  </div><p class="row"><a class="btn" href="#/drills">Speed drills</a><a class="btn ghost" href="#/cheat">Cheat sheets</a><a class="btn ghost" href="#/labs">Packet Tracer labs</a></p></div>
  <div class="card"><h2>Exam domains</h2>${C.domains.map(dom=>{
    const ls = LESSONS.filter(l=>l.domain===dom.domain), dd = doneCount(ls);
    return `<div class="row" style="justify-content:space-between"><span><strong>${dom.domain}. ${esc(dom.name)}</strong> <span class="tag">${dom.weight}% of exam</span></span><span class="muted">${dd}/${ls.length}</span></div>${bar(dd,ls.length)}`;
  }).join('')}</div>
  <div class="card"><h2>Modules</h2>${C.modules.map(m=>{
    const dd = doneCount(m.lessons);
    return `<div class="row" style="justify-content:space-between"><a href="#/lesson/${m.lessons[0].id}"><strong>${m.module}. ${esc(m.name)}</strong></a><span class="muted">${dd}/${m.lessons.length}</span></div>${bar(dd,m.lessons.length)}`;
  }).join('')}</div>
  <div class="card"><h2>Your data</h2><p class="muted small">Progress, bookmarks, weak spots, notes, and scores save in this browser only. Export a backup or move it to another device:</p>
  <div class="row"><button class="ghost" id="exportBtn">Export progress (JSON)</button>
  <label class="btn ghost" style="cursor:pointer">Import progress<input type="file" id="importFile" accept="application/json" hidden></label>
  <button class="ghost" id="resetBtn">Reset all progress</button></div></div>`;
  $('#exportBtn').onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(S,null,2)],{type:'application/json'}));
    a.download = 'network-plus-progress.json'; a.click(); URL.revokeObjectURL(a.href);
  };
  $('#importFile').onchange = e => {
    const f = e.target.files[0]; if(!f) return;
    f.text().then(t => { const v = JSON.parse(t); if(!v.status) throw 0; S = {...fresh(), ...v}; save(); route(); alert('Progress imported.'); })
      .catch(()=>alert('That file does not look like a progress export.'));
  };
  $('#resetBtn').onclick = () => { if(confirm('Reset ALL progress, weak spots, notes, and scores in this browser?')){ S = fresh(); save(); route(); } };
}

function viewCourse(){
  $('#main').innerHTML = '<h1>Course</h1><p class="muted">14 modules · 85 lessons. Pick a lesson from the menu, or jump in:</p>' +
    C.modules.map(m=>`<div class="card"><h2 style="margin-top:0">${m.module}. ${esc(m.name)}</h2>
      <div class="muted small">${doneCount(m.lessons)}/${m.lessons.length} mastered</div>${bar(doneCount(m.lessons),m.lessons.length)}
      ${m.lessons.map(l=>`<a class="lessonlink" href="#/lesson/${l.id}">${statusIcon(l.id)}<span>${esc(l.title)}</span><span class="obj">Objective ${l.objective}</span></a>`).join('')}</div>`).join('');
}

function viewLesson(id){
  const l = byId[id]; if(!l){ $('#main').innerHTML='<h1>Lesson not found</h1>'; return; }
  S.lastLesson = id; save();
  const i = LESSONS.indexOf(l), prev = LESSONS[i-1], next = LESSONS[i+1];
  const st = S.status[id], bm = S.bookmarks.includes(id);
  $('#main').innerHTML = `
  <div class="muted small"><a href="#/course">Course</a> › Module ${l.module}: ${esc(l.moduleName)}</div>
  <h1>${esc(l.title)}</h1>
  <p><span class="tag">Objective ${l.objective}</span><span class="tag">Domain ${l.domain}</span><span class="tag">${l.words} words</span>
  <button class="ghost" id="bmBtn" style="padding:4px 12px">${bm?'★ Bookmarked':'☆ Bookmark'}</button></p>
  <div class="card lessonbody">${l.html}</div>
  <div class="card"><h2>Your notes</h2><textarea id="noteBox" placeholder="Write it in your own words…">${esc(S.notes[id]||'')}</textarea>
  <p class="muted small">Saves automatically in this browser.</p></div>
  <div class="card"><div class="row">
    <button id="doneBtn">${st==='done'?'✓ Mastered (tap to undo)':'Mark mastered'}</button>
    <button class="warnbtn" id="reviewBtn">${st==='review'?'! Needs review (tap to undo)':'Needs review'}</button>
    <button class="ghost" id="weakBtn">+ Log weak spot</button>
  </div></div>
  <div class="row" style="justify-content:space-between">
    ${prev?`<a class="btn ghost" href="#/lesson/${prev.id}">← ${esc(prev.title)}</a>`:'<span></span>'}
    ${next?`<a class="btn" href="#/lesson/${next.id}">${esc(next.title)} →</a>`:'<a class="btn" href="#/practice">Finish: practice exams →</a>'}
  </div>`;
  // reveal answers in check-yourself
  document.querySelectorAll('.lessonbody li').forEach(li=>{
    if(li.innerHTML.includes('<strong>Answer:</strong>')){
      const parts = li.innerHTML.split('<strong>Answer:</strong>');
      li.innerHTML = parts[0] + ' <button class="ghost reveal" style="padding:2px 10px">Reveal answer</button><span class="ans" style="display:none"><br><strong>Answer:</strong>' + parts.slice(1).join('<strong>Answer:</strong>') + '</span>';
      li.querySelector('.reveal').onclick = e => { li.querySelector('.ans').style.display='inline'; e.target.remove(); };
    }
  });
  $('#bmBtn').onclick = () => { S.bookmarks = bm ? S.bookmarks.filter(x=>x!==id) : [...S.bookmarks,id]; save(); viewLesson(id); };
  $('#noteBox').oninput = e => { S.notes[id] = e.target.value; save(); };
  $('#doneBtn').onclick = () => { S.status[id] = st==='done' ? undefined : 'done'; if(!S.status[id]) delete S.status[id]; save(); renderSidebar(id); viewLesson(id); };
  $('#reviewBtn').onclick = () => { S.status[id] = st==='review' ? undefined : 'review'; if(!S.status[id]) delete S.status[id]; save(); renderSidebar(id); viewLesson(id); };
  $('#weakBtn').onclick = () => {
    const t = prompt('What did you miss in "'+l.title+'"?'); if(!t) return;
    S.weak.push({id:Date.now(), lesson:id, text:t, date:new Date().toISOString().slice(0,10)}); save(); alert('Logged to Weak Spots.');
  };
  window.scrollTo(0,0);
}

/* flashcards */
let fc = {deck:[], i:0, flipped:false};
function allTerms(){ return LESSONS.flatMap(l => l.terms.map(t=>({...t, lesson:l.title, lessonId:l.id, module:l.module}))); }
function viewFlashcards(){
  const terms = allTerms();
  $('#main').innerHTML = `<h1>Flashcards</h1><p class="muted">${terms.length} key terms from all 85 lessons.</p>
  <div class="row"><select id="fcScope"><option value="0">All modules</option>${C.modules.map(m=>`<option value="${m.module}">Module ${m.module}: ${esc(m.name)}</option>`).join('')}</select>
  <button id="fcShuffle">Shuffle deck</button><span class="muted" id="fcCount"></span></div>
  <div class="flash" id="flash"><div class="flashinner">
    <div class="face front"><div class="muted small" id="fcMeta"></div><div class="term" id="fcTerm"></div><div class="muted small">tap to flip</div></div>
    <div class="face back"><div id="fcDef" style="font-size:1.1rem"></div></div>
  </div></div>
  <div class="row" style="justify-content:center"><button class="ghost" id="fcPrev">← Prev</button>
  <button class="ghost" id="fcKnow">✓ I know this</button><button class="warnbtn" id="fcDont">✗ Still learning</button>
  <button class="ghost" id="fcNext">Next →</button></div>`;
  function build(shuffle){
    const scope = +$('#fcScope').value;
    fc.deck = terms.filter(t=>!scope || t.module===scope);
    if(shuffle) fc.deck.sort(()=>Math.random()-.5);
    fc.i = 0; show();
  }
  function show(){
    const t = fc.deck[fc.i]; if(!t) return;
    $('#flash').classList.remove('flipped'); fc.flipped=false;
    $('#fcTerm').textContent = t.term; $('#fcDef').textContent = t.def;
    $('#fcMeta').textContent = `Module ${t.module} · ${t.lesson}` + (S.knownTerms[t.term] ? ' · ✓ known' : '');
    $('#fcCount').textContent = `Card ${fc.i+1} of ${fc.deck.length}`;
  }
  $('#flash').onclick = () => { fc.flipped=!fc.flipped; $('#flash').classList.toggle('flipped',fc.flipped); };
  $('#fcNext').onclick = () => { fc.i=(fc.i+1)%fc.deck.length; show(); };
  $('#fcPrev').onclick = () => { fc.i=(fc.i-1+fc.deck.length)%fc.deck.length; show(); };
  $('#fcKnow').onclick = () => { S.knownTerms[fc.deck[fc.i].term]=true; save(); $('#fcNext').click(); };
  $('#fcDont').onclick = () => { delete S.knownTerms[fc.deck[fc.i].term]; save(); $('#fcNext').click(); };
  $('#fcScope').onchange = () => build(false);
  $('#fcShuffle').onclick = () => build(true);
  build(true);
}

/* quiz / practice */
function allQuestions(){ return LESSONS.flatMap(l => l.questions.filter(q=>q.a).map(q=>({...q, lesson:l.title, lessonId:l.id, module:l.module, domain:l.domain}))); }
function quizUI(el, questions, timed){
  let i=0, correct=0, timer=null, remain = timed ? questions.length*60 : 0;
  function show(){
    if(i>=questions.length){
      clearInterval(timer);
      const score = pct(correct, questions.length);
      el.innerHTML = `<div class="card"><h2>Done — ${correct}/${questions.length} (${score}%)</h2>
      <p class="muted">${score>=85?'At or above the 85% readiness bar.':'Below the 85% bar — log the misses as weak spots and re-study those lessons.'}</p>
      <div class="row"><button onclick="location.hash='#/practice'">Practice log</button><button class="ghost" onclick="location.hash='#/weak'">Weak spots</button></div></div>`;
      if(timed){ S.scores.push({date:new Date().toISOString().slice(0,10), score, total:questions.length}); save(); }
      return;
    }
    const q = questions[i];
    el.innerHTML = `<div class="card"><div class="row" style="justify-content:space-between"><span class="muted">Question ${i+1} of ${questions.length} · Module ${q.module} · ${esc(q.lesson)}</span>${timed?`<span class="pill" id="timer"></span>`:''}</div>
    ${bar(i,questions.length)}<p style="font-size:1.1rem">${esc(q.q)}</p>
    <div class="qa" id="qa"><button class="ghost" id="reveal">Reveal answer</button><div class="ans"><strong>Answer:</strong> ${esc(q.a)}</div></div>
    <div class="row"><button id="got">✓ I got it</button><button class="warnbtn" id="missed">✗ I missed it</button></div></div>`;
    if(timed){ const t=$('#timer'); const tick=()=>{ if(t) t.textContent = Math.floor(remain/60)+':'+String(remain%60).padStart(2,'0'); if(remain--<=0){clearInterval(timer); i=questions.length; show();} }; tick(); clearInterval(timer); timer=setInterval(tick,1000); }
    $('#reveal').onclick = () => $('#qa').classList.add('open');
    $('#got').onclick = () => { correct++; i++; show(); };
    $('#missed').onclick = () => { S.weak.push({id:Date.now()+i, lesson:q.lessonId, text:q.q, date:new Date().toISOString().slice(0,10)}); save(); i++; show(); };
  }
  show();
}
/* ---------- MCQ bank + PBQ drills ---------- */
function shuffle(a){ a=a.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }
function bankStats(){
  let seen=0, attempts=0, correct=0; const byDomain={};
  MCQ.forEach(q=>{ const r=(S.mcq||{})[q.id]; const d=byDomain[q.domain]||(byDomain[q.domain]={total:0,seen:0,attempts:0,correct:0});
    d.total++; if(r&&r.seen){ seen++; d.seen++; attempts+=r.seen; d.attempts+=r.seen; correct+=r.correct||0; d.correct+=r.correct||0; } });
  return {seen, attempts, correct, byDomain};
}
function recordMcq(q, ok, logWeak){
  S.mcq = S.mcq || {}; const r = S.mcq[q.id] || (S.mcq[q.id]={seen:0,correct:0});
  r.seen++; if(ok) r.correct++;
  if(!ok && logWeak) S.weak.push({id:Date.now()+Math.floor(Math.random()*1e6), lesson:null,
    text:`[Objective ${q.objective}] ${q.q} — Correct: ${q.choices[q.answer]}. ${q.explanation}`,
    date:new Date().toISOString().slice(0,10)});
  save();
}
function pickMcq(pool, n, preferUnseen){
  if(!preferUnseen) return shuffle(pool).slice(0,n);
  const unseen = shuffle(pool.filter(q=>!(S.mcq||{})[q.id]));
  const seen = shuffle(pool.filter(q=>(S.mcq||{})[q.id]));
  return unseen.concat(seen).slice(0,n);
}
function domainWeightedMcq(n){
  const picked=[]; let assigned=0;
  C.domains.forEach((d,i)=>{ const want = i===C.domains.length-1 ? n-assigned : Math.round(n*d.weight/100);
    assigned+=want; picked.push(...pickMcq(MCQ.filter(q=>q.domain===d.domain), want, true)); });
  return shuffle(picked).slice(0,n);
}
function mcqQuizUI(el, questions){
  let i=0, correct=0;
  function show(){
    if(i>=questions.length){
      el.innerHTML=`<div class="card"><h2>Done — ${correct}/${questions.length} (${pct(correct,questions.length)}%)</h2>
      <p class="muted">Misses were logged to Weak Spots with their objective. Seen questions are deprioritized next time.</p>
      <div class="row"><button onclick="route()">New quiz</button><button class="ghost" onclick="location.hash='#/weak'">Weak spots</button></div></div>`;
      return;
    }
    const q=questions[i]; let answered=false;
    el.innerHTML=`<div class="card"><div class="row" style="justify-content:space-between"><span class="muted">Question ${i+1} of ${questions.length}</span>
    <span><span class="tag">Domain ${q.domain}</span><span class="tag">Objective ${q.objective}</span>${q.scenario?'<span class="tag">Scenario</span>':''}</span></div>
    ${bar(i,questions.length)}<p style="font-size:1.08rem">${esc(q.q)}</p>
    <div class="choices">${q.choices.map((c,ci)=>`<button class="choice" data-ci="${ci}"><strong>${'ABCD'[ci]}.</strong> ${esc(c)}</button>`).join('')}</div>
    <div id="fb"></div></div>`;
    el.querySelectorAll('.choice').forEach(b=>b.onclick=()=>{
      if(answered) return; answered=true;
      const ci=+b.dataset.ci, ok=ci===q.answer; if(ok) correct++;
      recordMcq(q, ok, true);
      el.querySelectorAll('.choice').forEach((x,xi)=>{ x.disabled=true;
        if(xi===q.answer) x.classList.add('right'); else if(xi===ci) x.classList.add('wrong'); });
      $('#fb').innerHTML=`<div class="explain ${ok?'good':'bad'}"><strong>${ok?'Correct.':'Not quite — answer is '+'ABCD'[q.answer]+'.'}</strong> ${esc(q.explanation)}</div>
      <button id="nextQ">${i+1>=questions.length?'See score':'Next question →'}</button>`;
      $('#nextQ').onclick=()=>{ i++; show(); };
    });
  }
  show();
}
function viewQuiz(){
  const qs = allQuestions(); const st = bankStats();
  $('#main').innerHTML = `<h1>Quiz</h1>
  <div class="tabs"><button id="tabMcq" class="on">MCQ bank (${MCQ.length})</button><button id="tabLesson">Lesson check-yourself (${qs.length})</button></div>
  <div id="quizSetup"></div><div id="quizArea"></div>`;
  function mcqSetup(){
    $('#tabMcq').classList.add('on'); $('#tabLesson').classList.remove('on');
    const objectives=[...new Set(MCQ.map(q=>q.objective))].sort();
    $('#quizSetup').innerHTML=`<div class="card"><p class="muted">Original multiple-choice bank, domain-weighted to the exam. Immediate feedback with explanations; misses auto-log to Weak Spots. Seen: <strong>${st.seen}/${MCQ.length}</strong>${st.seen?` · accuracy <strong>${pct(st.correct,st.attempts)}%</strong> over ${st.attempts} attempts`:''}.</p>
    <div class="statgrid">${C.domains.map(d=>{const b=st.byDomain[d.domain]||{total:0,seen:0,attempts:0,correct:0};
      return `<div><div class="muted small">D${d.domain} ${esc(d.name).toUpperCase()} (${d.weight}%)</div><div><strong>${b.total}</strong> questions · ${b.seen} seen${b.attempts?` · ${pct(b.correct,b.attempts)}%`:''}</div>${bar(b.seen,b.total)}</div>`;}).join('')}</div>
    <div class="row" style="margin-top:10px"><select id="mDomain"><option value="0">All domains (exam-weighted mix)</option>${C.domains.map(d=>`<option value="${d.domain}">Domain ${d.domain}: ${esc(d.name)}</option>`).join('')}</select>
    <select id="mObjective"><option value="">All objectives</option>${objectives.map(o=>`<option>${o}</option>`).join('')}</select>
    <select id="mCount"><option>10</option><option selected>20</option><option>30</option><option>50</option></select>
    <label class="muted small"><input type="checkbox" id="mUnseen" checked> Prefer unseen</label>
    <button id="mStart">Start MCQ quiz</button></div></div>`;
    $('#mStart').onclick=()=>{
      const dom=+$('#mDomain').value, obj=$('#mObjective').value, n=+$('#mCount').value;
      let pool=MCQ.filter(q=>(!dom||q.domain===dom)&&(!obj||q.objective===obj));
      if(!pool.length){ alert('No questions match that filter.'); return; }
      const picked = (!dom&&!obj) ? domainWeightedMcq(Math.min(n,pool.length)) : pickMcq(pool, Math.min(n,pool.length), $('#mUnseen').checked);
      mcqQuizUI($('#quizArea'), picked);
    };
  }
  function lessonSetup(){
    $('#tabLesson').classList.add('on'); $('#tabMcq').classList.remove('on');
    $('#quizSetup').innerHTML=`<div class="card"><p class="muted">${qs.length} check-yourself questions from the lessons. Answer out loud, reveal, grade yourself honestly. Misses go to Weak Spots automatically.</p>
    <div class="row"><select id="qScope"><option value="0">All modules</option>${C.modules.map(m=>`<option value="${m.module}">Module ${m.module}: ${esc(m.name)}</option>`).join('')}</select>
    <select id="qCount"><option>10</option><option>20</option><option>30</option></select>
    <button id="qStart">Start quiz</button></div></div>`;
    $('#qStart').onclick=()=>{ const scope=+$('#qScope').value, n=+$('#qCount').value;
      quizUI($('#quizArea'), shuffle(qs.filter(q=>!scope||q.module===scope)).slice(0,n), false); };
  }
  $('#tabMcq').onclick=mcqSetup; $('#tabLesson').onclick=lessonSetup; mcqSetup();
}

/* PBQ drills */
function pbqRun(el, drill, onDone){
  let i=0, correct=0;
  function show(){
    if(i>=drill.parts.length){
      const score=pct(correct, drill.parts.length);
      S.pbq=S.pbq||{}; const r=S.pbq[drill.id]||(S.pbq[drill.id]={attempts:0,best:0});
      r.attempts++; r.best=Math.max(r.best,score); r.last=score; save();
      el.innerHTML=`<div class="card"><h2>${esc(drill.title)} — ${correct}/${drill.parts.length} (${score}%)</h2>
      <p class="muted">Best score on this drill: ${r.best}% · attempts: ${r.attempts}</p>
      <div class="row"><button onclick="location.hash='#/pbq'">All drills</button>${onDone?'<button id="pbqCont">Continue exam →</button>':''}</div></div>`;
      if(onDone) $('#pbqCont').onclick=()=>onDone(correct, drill.parts.length);
      return;
    }
    const part=drill.parts[i]; let answered=false;
    el.innerHTML=`<div class="card"><div class="row" style="justify-content:space-between"><span class="muted">${esc(drill.title)} · Part ${i+1} of ${drill.parts.length}</span>
    <span><span class="tag">Domain ${drill.domain}</span><span class="tag">Objective ${drill.objective}</span></span></div>
    ${bar(i,drill.parts.length)}<p>${esc(drill.scenario)}</p><div class="exhibit">${esc(drill.exhibit)}</div>
    <p style="font-size:1.05rem"><strong>${esc(part.q)}</strong></p>
    <div class="choices">${part.choices.map((c,ci)=>`<button class="choice" data-ci="${ci}"><strong>${'ABCD'[ci]}.</strong> ${esc(c)}</button>`).join('')}</div>
    <div id="fb"></div></div>`;
    el.querySelectorAll('.choice').forEach(b=>b.onclick=()=>{
      if(answered) return; answered=true;
      const ci=+b.dataset.ci, ok=ci===part.answer; if(ok) correct++;
      el.querySelectorAll('.choice').forEach((x,xi)=>{ x.disabled=true;
        if(xi===part.answer) x.classList.add('right'); else if(xi===ci) x.classList.add('wrong'); });
      $('#fb').innerHTML=`<div class="explain ${ok?'good':'bad'}"><strong>${ok?'Correct.':'Not quite — answer is '+'ABCD'[part.answer]+'.'}</strong> ${esc(part.explanation)}</div>
      <button id="nextP">${i+1>=drill.parts.length?'See drill score':'Next part →'}</button>`;
      $('#nextP').onclick=()=>{ i++; show(); };
    });
  }
  show();
}
function viewPbq(id){
  if(id){ const d=PBQS.find(x=>x.id===id);
    if(!d){ $('#main').innerHTML='<h1>Drill not found</h1>'; return; }
    $('#main').innerHTML=`<div class="muted small"><a href="#/pbq">PBQ Drills</a></div><h1>${esc(d.title)}</h1><div id="pbqArea"></div>`;
    pbqRun($('#pbqArea'), d, null); window.scrollTo(0,0); return;
  }
  $('#main').innerHTML=`<h1>PBQ Drills</h1><p class="muted">${PBQS.length} multi-part scenario drills with exhibits — subnet design, ACL packet-walks, routing tables, wireless surveys, logs, and more. Scored per part with explanations; best scores save here.</p>`+
  C.domains.map(dom=>{ const ds=PBQS.filter(d=>d.domain===dom.domain); if(!ds.length) return '';
    return `<div class="card"><h2 style="margin-top:0">Domain ${dom.domain}: ${esc(dom.name)}</h2>`+
    ds.map(d=>{ const r=(S.pbq||{})[d.id];
      return `<div class="row" style="justify-content:space-between;padding:6px 0"><a href="#/pbq/${d.id}"><strong>${esc(d.title)}</strong></a>
      <span class="muted small">Objective ${d.objective} · ${d.parts.length} parts${r?` · best ${r.best}% (${r.attempts} attempt${r.attempts===1?'':'s'})`:' · not attempted'}</span></div>`;}).join('')+'</div>';
  }).join('');
}

/* timed practice exams (MCQ bank, optional PBQ drills) */
function examUI(el, mcqs, drills){
  const items=[...mcqs.map(q=>({type:'mcq',q})), ...drills.map(d=>({type:'pbq',d}))];
  const totalMin = mcqs.length + drills.length*5;
  let i=0, remain=totalMin*60, timer=null;
  const answers=new Array(items.length).fill(null); // mcq: choice idx; pbq: array of idx
  function finish(){
    clearInterval(timer);
    let points=0; const maxPoints=mcqs.length+drills.length;
    const byDom={}; const misses=[];
    items.forEach((it,idx)=>{
      if(it.type==='mcq'){ const q=it.q, ok=answers[idx]===q.answer;
        const d=byDom[q.domain]||(byDom[q.domain]={got:0,of:0}); d.of++; if(ok){points++;d.got++;}
        recordMcq(q, ok, true);
        if(!ok) misses.push({title:`Objective ${q.objective} · ${q.q}`, yours:answers[idx]==null?'(no answer)':q.choices[answers[idx]], right:q.choices[q.answer], why:q.explanation});
      } else { const d=it.d, got=d.parts.filter((p,pi)=>answers[idx]&&answers[idx][pi]===p.answer).length;
        const frac=d.parts.length?got/d.parts.length:0; points+=frac;
        const dd=byDom[d.domain]||(byDom[d.domain]={got:0,of:0}); dd.of++; dd.got+=frac;
        S.pbq=S.pbq||{}; const r=S.pbq[d.id]||(S.pbq[d.id]={attempts:0,best:0});
        r.attempts++; r.best=Math.max(r.best,pct(got,d.parts.length)); r.last=pct(got,d.parts.length);
        d.parts.forEach((p,pi)=>{ if(!answers[idx]||answers[idx][pi]!==p.answer)
          misses.push({title:`PBQ ${d.title} · ${p.q}`, yours:!answers[idx]||answers[idx][pi]==null?'(no answer)':p.choices[answers[idx][pi]], right:p.choices[p.answer], why:p.explanation}); });
      }
    });
    const score=Math.round(100*points/maxPoints);
    S.scores.push({date:new Date().toISOString().slice(0,10), score, total:maxPoints, mode:drills.length?'exam+pbq':'exam'}); save();
    el.innerHTML=`<div class="card"><h2>Exam complete — ${score}%</h2>
    <p class="muted">${points.toFixed(1)} of ${maxPoints} points (${mcqs.length} MCQs${drills.length?` + ${drills.length} PBQ drills, each worth 1 point by parts correct`:''}). ${score>=85?'At or above the 85% readiness bar.':'Below the 85% bar — review the misses below; they are logged to Weak Spots.'} Score saved to your log.</p>
    <h3>By domain</h3>${C.domains.filter(d=>byDom[d.domain]).map(d=>{const b=byDom[d.domain];
      return `<div class="row" style="justify-content:space-between"><span><strong>D${d.domain} ${esc(d.name)}</strong> <span class="tag">${d.weight}% of exam</span></span><span>${b.got.toFixed(1)}/${b.of} · ${pct(b.got,b.of)}%</span></div>${bar(b.got,b.of)}`;}).join('')}
    <div class="row"><button onclick="route()">Back to practice</button><button class="ghost" onclick="location.hash='#/weak'">Weak spots</button></div></div>
    ${misses.length?`<div class="card"><h2>Review your misses (${misses.length})</h2>${misses.map(m=>`<div class="explain bad"><p><strong>${esc(m.title)}</strong></p><p class="muted">You chose: ${esc(m.yours)}<br>Correct: <strong>${esc(m.right)}</strong></p><p>${esc(m.why)}</p></div>`).join('')}</div>`:'<div class="card">No misses. Clean run.</div>'}`;
    window.scrollTo(0,0);
  }
  function show(){
    if(i>=items.length) return finish();
    const it=items[i];
    const head=`<div class="row" style="justify-content:space-between"><span class="muted">Item ${i+1} of ${items.length}${it.type==='pbq'?' · PBQ drill':''}</span><span class="pill" id="timer"></span></div>${bar(i,items.length)}`;
    if(it.type==='mcq'){ const q=it.q;
      el.innerHTML=`<div class="card">${head}<p><span class="tag">Domain ${q.domain}</span><span class="tag">Objective ${q.objective}</span></p>
      <p style="font-size:1.08rem">${esc(q.q)}</p>
      <div class="choices">${q.choices.map((c,ci)=>`<button class="choice ${answers[i]===ci?'sel':''}" data-ci="${ci}"><strong>${'ABCD'[ci]}.</strong> ${esc(c)}</button>`).join('')}</div>
      <div class="row">${i>0?'<button class="ghost" id="prevI">← Previous</button>':''}<button id="nextI">${i+1>=items.length?'Finish exam':'Next →'}</button>
      <span class="muted small">No feedback until the end, like the real thing.</span></div></div>`;
      el.querySelectorAll('.choice').forEach(b=>b.onclick=()=>{ answers[i]=+b.dataset.ci;
        el.querySelectorAll('.choice').forEach(x=>x.classList.toggle('sel',+x.dataset.ci===answers[i])); });
    } else { const d=it.d; if(!answers[i]) answers[i]=new Array(d.parts.length).fill(null);
      el.innerHTML=`<div class="card">${head}<h2>${esc(d.title)}</h2><p>${esc(d.scenario)}</p><div class="exhibit">${esc(d.exhibit)}</div>
      ${d.parts.map((p,pi)=>`<p style="margin-top:16px"><strong>Part ${pi+1}. ${esc(p.q)}</strong></p>
        <div class="choices">${p.choices.map((c,ci)=>`<button class="choice ${answers[i][pi]===ci?'sel':''}" data-pi="${pi}" data-ci="${ci}"><strong>${'ABCD'[ci]}.</strong> ${esc(c)}</button>`).join('')}</div>`).join('')}
      <div class="row">${i>0?'<button class="ghost" id="prevI">← Previous</button>':''}<button id="nextI">${i+1>=items.length?'Finish exam':'Next →'}</button></div></div>`;
      el.querySelectorAll('.choice').forEach(b=>b.onclick=()=>{ const pi=+b.dataset.pi; answers[i][pi]=+b.dataset.ci;
        el.querySelectorAll(`.choice[data-pi="${pi}"]`).forEach(x=>x.classList.toggle('sel',+x.dataset.ci===answers[i][pi])); });
    }
    const prev=$('#prevI'); if(prev) prev.onclick=()=>{ i--; show(); };
    $('#nextI').onclick=()=>{ i++; show(); };
    const t=$('#timer'); if(t) t.textContent=Math.floor(remain/60)+':'+String(remain%60).padStart(2,'0');
  }
  timer=setInterval(()=>{ remain--; const t=$('#timer');
    if(t) t.textContent=Math.floor(Math.max(remain,0)/60)+':'+String(Math.max(remain,0)%60).padStart(2,'0');
    if(remain<=0) finish(); },1000);
  show();
}
function viewPractice(){
  const qs = allQuestions();
  $('#main').innerHTML = `<h1>Practice Exams</h1>
  <div class="card"><h2>Timed MCQ exam</h2><p class="muted">Domain-weighted from the ${MCQ.length}-question MCQ bank, 1 minute per question, no feedback until the end — then a per-domain breakdown and full miss review with explanations. Unseen questions come first. Book the real exam after two 85%+ scores.</p>
  <div class="row"><select id="pCount"><option>30</option><option>60</option><option selected>90</option></select>
  <label class="muted small" id="pbqOpt"><input type="checkbox" id="pPbq"> Include 3 PBQ drills (87 MCQ + 3 drills = 90-item simulation)</label>
  <button id="pStart">Start timed exam</button></div>
  <p class="muted small">Prefer the old self-graded lesson questions? <button class="ghost" id="pLesson" style="padding:4px 12px">Timed lesson-question practice</button></p></div>
  <div id="quizArea"></div>
  <div class="card"><h2>Score log</h2>${S.scores.length?`<div class="tablewrap"><table><tr><th>Date</th><th>Score</th><th>Questions</th><th>Type</th></tr>${S.scores.slice().reverse().map(s=>`<tr><td>${s.date}</td><td>${s.score}%</td><td>${s.total}</td><td>${esc(s.mode||'lesson/manual')}</td></tr>`).join('')}</table></div>`:'<p class="muted">No practice scores logged yet.</p>'}
  <h3>Log a score manually</h3><div class="row"><input type="date" id="mDate" value="${new Date().toISOString().slice(0,10)}"><input type="number" id="mScore" min="0" max="100" placeholder="Score %"><button class="ghost" id="mAdd">Add</button></div></div>`;
  const syncPbq=()=>{ $('#pbqOpt').style.display = $('#pCount').value==='90' ? '' : 'none'; };
  $('#pCount').onchange=syncPbq; syncPbq();
  $('#pStart').onclick=()=>{
    const n=+$('#pCount').value, withPbq = n===90 && $('#pPbq').checked;
    const mcqs=domainWeightedMcq(withPbq?87:n);
    const drills=withPbq?shuffle(PBQS).slice(0,3):[];
    examUI($('#quizArea'), mcqs, drills);
  };
  $('#pLesson').onclick=()=>{
    const n=+$('#pCount').value, picked=[];
    C.domains.forEach(d=>{ const want=Math.round(n*d.weight/100);
      picked.push(...shuffle(qs.filter(q=>q.domain===d.domain)).slice(0,want)); });
    quizUI($('#quizArea'), shuffle(picked).slice(0,n), true);
  };
  $('#mAdd').onclick=()=>{ const v=+$('#mScore').value; if(!v&&v!==0) return;
    S.scores.push({date:$('#mDate').value, score:v, total:'manual'}); save(); viewPractice(); };
}

function viewSchedule(){
  const cw = currentWeek();
  $('#main').innerHTML = `<h1>Weekly Study Schedule</h1>
  <p class="muted">Starts Monday, January 4, 2027 · built around Konecta Mon–Fri 11 a.m.–8 p.m. · 85 lessons in 9 study weeks + 1 practice week.</p>
  <div class="card"><h2>Daily template (~11 lessons, 8–9 hrs/week)</h2><ul>
  <li><strong>Mon</strong> 8:45–9:45 p.m. — 2 lessons (2 × 25 min, 5-min break)</li>
  <li><strong>Tue</strong> 9:30–10:15 a.m. — 1 lesson before shift</li>
  <li><strong>Wed</strong> 8:45–9:45 p.m. — 2 lessons</li>
  <li><strong>Thu</strong> 9:30–10:15 a.m. — 1 lesson before shift</li>
  <li><strong>Fri</strong> 8:45–9:15 p.m. — 1 lesson, light night</li>
  <li><strong>Sat</strong> late morning, ~2 hrs with breaks — 3 lessons + 1 lab/scenario</li>
  <li><strong>Sun</strong> ~1 hr — 1 lesson or review + module-end check + weak-spots review</li></ul>
  <p class="muted small">A missed session moves to Sunday; never double up the next day.</p></div>
  ${WEEKS.map(w=>`<div class="card ${cw.week&&cw.week[0]===w[0]?'weeknow':''}"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Week ${w[0]} <span class="muted small">${w[1]}, 2027</span></h2>${cw.week&&cw.week[0]===w[0]?'<span class="pill">THIS WEEK</span>':''}<span class="tag">${w[4]} lessons</span></div><p>${esc(w[3])}</p></div>`).join('')}
  <div class="card"><h2>Rules that keep it alive</h2><ul>
  <li>Mastery over speed: a lesson counts only when its mastery check passes.</li>
  <li>Every Sunday: re-quiz the week's weak spots.</li>
  <li>Subnetting week (Week 4) is the hardest — drills daily; repeat failures Sunday.</li>
  <li>If a week slips, shift everything one week. The schedule bends; it does not break.</li></ul></div>`;
}

function viewWeak(){
  $('#main').innerHTML = `<h1>Weak Spots</h1><p class="muted">Every miss, logged. Review weekly until each one is dead.</p>
  <div class="card"><h2>Add a weak spot</h2><div class="row"><select id="wLesson">${LESSONS.map(l=>`<option value="${l.id}">M${l.module} · ${esc(l.title)}</option>`).join('')}</select></div>
  <p><textarea id="wText" placeholder="What did you miss? What's the correct idea?"></textarea></p>
  <button id="wAdd">Add weak spot</button></div>
  ${S.weak.length?S.weak.slice().reverse().map(w=>{const l=byId[w.lesson];return `<div class="card"><div class="row" style="justify-content:space-between"><span class="muted small">${w.date} · ${l?`<a href="#/lesson/${l.id}">${esc(l.title)}</a> (Objective ${l.objective})`:''}</span><button class="ghost" data-del="${w.id}" style="padding:4px 12px">Delete</button></div><p>${esc(w.text)}</p></div>`;}).join(''):'<div class="card muted">No weak spots logged. Either you are crushing it or not grading honestly.</div>'}
  ${S.bookmarks.length?`<div class="card"><h2>Bookmarks</h2>${S.bookmarks.map(id=>{const l=byId[id];return l?`<a class="lessonlink" href="#/lesson/${id}">★<span>${esc(l.title)}</span><span class="obj">${l.objective}</span></a>`:'';}).join('')}</div>`:''}`;
  $('#wAdd').onclick = () => { const t=$('#wText').value.trim(); if(!t) return;
    S.weak.push({id:Date.now(), lesson:$('#wLesson').value, text:t, date:new Date().toISOString().slice(0,10)}); save(); viewWeak(); };
  document.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{ S.weak=S.weak.filter(w=>w.id!=b.dataset.del); save(); viewWeak(); });
}

function viewSearch(q){
  q = q.toLowerCase();
  const hits = LESSONS.filter(l => l.title.toLowerCase().includes(q) || l.html.toLowerCase().includes(q) ||
    l.terms.some(t=>t.term.toLowerCase().includes(q)));
  $('#main').innerHTML = `<h1>Search</h1><p class="muted">${hits.length} lesson${hits.length===1?'':'s'} matching “${esc(q)}”</p>` +
    (hits.length?hits.map(l=>`<div class="card"><a href="#/lesson/${l.id}"><strong>${esc(l.title)}</strong></a>
      <div class="muted small">Module ${l.module}: ${esc(l.moduleName)} · Objective ${l.objective}</div></div>`).join('')
      :'<div class="card muted">Nothing found. Try a term like “VLAN”, “subnet”, or “DNS”.</div>');
}


/* ---------- speed drills ---------- */
let drillTimers = [];
const DRILL_MODES = [
  {id:'subnetting', name:'Subnetting Sprint', desc:'Endless live-generated subnetting — network, broadcast, usable range, masks, same-subnet. Exam core /24–/30 plus wider prefixes.'},
  {id:'ports', name:'Ports', desc:'Port ↔ service both directions, objective 1.4 pairs plus lesson extras.'},
  {id:'standards', name:'Standards & Specs', desc:'Cabling categories, Ethernet/Wi-Fi standards, distances, PoE, connectors.'},
  {id:'acronyms', name:'Acronyms', desc:'Expand the acronym before the choices tempt you.'},
];
const ipToInt = ip => ip.split('.').reduce((a,o)=>a*256+ +o,0);
const intToIp = n => [24,16,8,0].map(s=>Math.floor(n/2**s)%256).join('.');
function genSubnetting(rand){
  rand = rand || Math.random;
  const ri = n => Math.floor(rand()*n);
  const cidr = rand()<0.8 ? 24+ri(7) : [16,18,20,21,22,23][ri(6)];
  const block = 2**(32-cidr);
  const bases = [ipToInt('10.0.0.0'), ipToInt('172.16.0.0'), ipToInt('192.168.0.0')];
  const spans = [2**24, 2**20, 2**16];
  const bi = ri(3);
  const host = bases[bi] + ri(spans[bi]);
  const network = Math.floor(host/block)*block;
  const broadcast = network + block - 1;
  const mask = intToIp(2**32 - block);
  const types = ['network_address','broadcast_address','first_usable_host','last_usable_host',
    'usable_host_count','next_subnet','same_subnet','mask_from_cidr','cidr_from_mask','total_addresses'];
  const type = types[ri(types.length)];
  const uniq = arr => [...new Set(arr)];
  function finish(prompt, answer, distractors, explanation){
    let choices = uniq([answer, ...distractors]).slice(0,4);
    let pad = 1;
    while(choices.length<4){ choices.push(String(answer)+' (+'+(pad++)+')'); }
    return {id:'gen-'+type, type, prompt, answer:String(answer),
      choices:shuffle(choices.map(String)), explanation};
  }
  const A = intToIp;
  switch(type){
    case 'network_address': return finish(
      `What is the network address of host ${A(host)}/${cidr}?`, A(network),
      [A(broadcast), A(network+block), A(network-block)],
      `Round down to the block boundary: ${A(network)}/${cidr}. /${cidr} = mask ${mask}, block size ${block} addresses.`);
    case 'broadcast_address': return finish(
      `What is the broadcast address of the subnet containing ${A(host)}/${cidr}?`, A(broadcast),
      [A(network), A(broadcast-1), A(broadcast+block)],
      `Broadcast = network ${A(network)} + block ${block} − 1 = ${A(broadcast)}.`);
    case 'first_usable_host': return finish(
      `What is the first usable host address in ${A(network)}/${cidr}?`, A(network+1),
      [A(network), A(network+2), A(broadcast)],
      `First usable = network + 1 = ${A(network+1)} (the network address itself is not assignable).`);
    case 'last_usable_host': return finish(
      `What is the last usable host address in ${A(network)}/${cidr}?`, A(broadcast-1),
      [A(broadcast), A(broadcast-2), A(network)],
      `Last usable = broadcast − 1 = ${A(broadcast-1)} (broadcast ${A(broadcast)} is not assignable).`);
    case 'usable_host_count': return finish(
      `How many usable host addresses does a /${cidr} subnet provide?`, block-2,
      [block, block/2-2, block*2-2],
      `2^${32-cidr} − 2 = ${block} − 2 = ${block-2} usable hosts.`);
    case 'total_addresses': return finish(
      `How many total addresses (including network and broadcast) are in a /${cidr}?`, block,
      [block-2, block*2, block/2],
      `2^${32-cidr} = ${block} total addresses.`);
    case 'next_subnet': return finish(
      `A /${cidr} subnet starts at ${A(network)}. What is the next subnet?`, `${A(network+block)}/${cidr}`,
      [`${A(network+block*2)}/${cidr}`, `${A(broadcast)}/${cidr}`, `${A(network-block)}/${cidr}`],
      `Next subnet = network + block size ${block} = ${A(network+block)}/${cidr}.`);
    case 'mask_from_cidr': return finish(
      `What subnet mask corresponds to /${cidr}?`, mask,
      [intToIp(2**32-block*2), intToIp(2**32-block/2), intToIp(2**32-block/4)],
      `/${cidr} sets ${cidr} mask bits: ${mask}.`);
    case 'cidr_from_mask': return finish(
      `A host has subnet mask ${mask}. What is its CIDR prefix length?`, '/'+cidr,
      ['/'+(cidr-1), '/'+(cidr+1), '/'+Math.min(32,cidr+2)],
      `Mask ${mask} has ${cidr} one-bits, so /${cidr}.`);
    case 'same_subnet': {
      const same = rand()<0.5;
      const other = same ? network + 1 + ri(Math.max(1,block-2)) : network + block + 1 + ri(Math.max(1,block-2));
      const otherNet = Math.floor(other/block)*block;
      const yes = `Yes — both in ${A(network)}/${cidr}`;
      const no = `No — ${A(host)} is in ${A(network)}/${cidr}, ${A(other)} is in ${A(otherNet)}/${cidr}`;
      return finish(
        `Are ${A(host)}/${cidr} and ${A(other)}/${cidr} in the same subnet?`,
        same?yes:no,
        [same?no:yes, `Yes — both in ${A(network+block)}/${cidr}`,
         'Cannot tell without the default gateway'],
        `Apply /${cidr} to both: ${A(host)} → ${A(network)}, ${A(other)} → ${A(otherNet)}; ${same?'equal, so same subnet':'different, so different subnets'}.`);
    }
  }
}
function drillStats(mode){ return (S.drills||{})[mode] || {rounds:0,bestScore:0,bestStreak:0,answered:0,correct:0}; }
function viewDrills(){
  $('#main').innerHTML = `<h1>Speed Drills</h1>
  <p class="muted">Memorization layer, against the clock. Immediate feedback, streaks tracked, best scores saved in this browser. Subnetting is generated live — it never runs out; the other decks reshuffle.</p>
  <div class="card"><div class="row">
    <select id="dMode">${DRILL_MODES.map(m=>`<option value="${m.id}">${m.name}</option>`).join('')}</select>
    <select id="dFormat"><option value="60">60-second sprint</option><option value="120">2-minute round</option><option value="20q" selected>20 questions</option></select>
    <button id="dStart">Start drill</button></div>
    <p class="muted small" id="dDesc"></p></div>
  <div id="drillArea"></div>
  <div class="card"><h2>Your drill record</h2><div class="tablewrap"><table>
    <tr><th>Mode</th><th>Rounds</th><th>Best score</th><th>Best streak</th><th>Accuracy</th></tr>
    ${DRILL_MODES.map(m=>{const r=drillStats(m.id);
      return `<tr><td><strong>${m.name}</strong></td><td>${r.rounds||0}</td><td>${r.rounds?r.bestScore+'%':'—'}</td><td>${r.bestStreak||0}</td><td>${r.answered?pct(r.correct,r.answered)+'% ('+r.correct+'/'+r.answered+')':'—'}</td></tr>`;}).join('')}
  </table></div></div>`;
  const desc=()=>{ $('#dDesc').textContent = DRILL_MODES.find(m=>m.id===$('#dMode').value).desc; };
  $('#dMode').onchange=desc; desc();
  $('#dStart').onclick=()=>runDrill($('#drillArea'), $('#dMode').value, $('#dFormat').value);
}
function runDrill(el, mode, format){
  const timed = format!=='20q';
  const totalQ = timed ? Infinity : 20;
  let remain = timed ? +format : 0, elapsed = 0;
  let asked=0, correct=0, streak=0, bestStreak=0, done=false, advance=null;
  let deck = mode==='subnetting' ? [] : shuffle(DRILLS[mode]||[]);
  const misses=[];
  function nextItem(){
    if(mode==='subnetting') return genSubnetting();
    if(!deck.length) deck = shuffle(DRILLS[mode]||[]);
    return deck.pop();
  }
  const clock = setInterval(()=>{ if(done) return;
    if(timed){ remain--; if(remain<=0){ finish(); return; } }
    else elapsed++;
    const t=$('#dTimer'); if(t) t.textContent = timed?remain+'s':Math.floor(elapsed/60)+':'+String(elapsed%60).padStart(2,'0');
  },1000);
  drillTimers.push(clock);
  function finish(){
    if(done) return; done=true; clearInterval(clock); clearTimeout(advance);
    const score = asked?pct(correct,asked):0;
    S.drills=S.drills||{}; const r=S.drills[mode]||(S.drills[mode]={rounds:0,bestScore:0,bestStreak:0,answered:0,correct:0});
    r.rounds++; r.bestScore=Math.max(r.bestScore,score); r.bestStreak=Math.max(r.bestStreak,bestStreak);
    r.answered+=asked; r.correct+=correct; r.lastScore=score; r.lastDate=new Date().toISOString().slice(0,10); save();
    el.innerHTML=`<div class="card"><h2>${DRILL_MODES.find(m=>m.id===mode).name} — ${correct}/${asked} (${score}%)</h2>
    <p class="muted">Best streak this round: <strong>${bestStreak}</strong> · all-time best score: ${r.bestScore}% · best streak: ${r.bestStreak}${timed?'':` · time ${Math.floor(elapsed/60)}:${String(elapsed%60).padStart(2,'0')}`}</p>
    <div class="row"><button id="dAgain">Run it again</button><button class="ghost" onclick="route()">Drill menu</button></div></div>
    ${misses.length?`<div class="card"><h2>Review your misses (${misses.length})</h2>${misses.map(m=>`<div class="explain bad"><p><strong>${esc(m.prompt)}</strong></p><p class="muted">You chose: ${esc(m.yours)}<br>Correct: <strong>${esc(m.answer)}</strong></p><p>${esc(m.explanation||'')}</p></div>`).join('')}</div>`:'<div class="card">No misses. Clean round.</div>'}`;
    $('#dAgain').onclick=()=>runDrill(el,mode,format);
  }
  function show(){
    if(done) return;
    if(asked>=totalQ) return finish();
    const q=nextItem(); let answered=false;
    el.innerHTML=`<div class="card"><div class="row" style="justify-content:space-between">
      <span class="muted">${DRILL_MODES.find(m=>m.id===mode).name} · ${timed?asked+' answered':'Question '+(asked+1)+' of 20'} · ✓ ${correct}</span>
      <span><span class="tag">streak ${streak}</span> <span class="pill" id="dTimer">${timed?remain+'s':'0:00'}</span></span></div>
      ${timed?'':bar(asked,20)}
      <p style="font-size:1.08rem">${esc(q.prompt)}</p>
      <div class="choices">${q.choices.map((c,ci)=>`<button class="choice" data-ci="${ci}"><strong>${'ABCD'[ci]}.</strong> ${esc(c)}</button>`).join('')}</div>
      <div id="fb"></div></div>`;
    el.querySelectorAll('.choice').forEach(b=>b.onclick=()=>{
      if(answered||done) return; answered=true; asked++;
      const picked=q.choices[+b.dataset.ci], ok=picked===q.answer;
      if(ok){ correct++; streak++; bestStreak=Math.max(bestStreak,streak); }
      else { streak=0; misses.push({prompt:q.prompt,yours:picked,answer:q.answer,explanation:q.explanation}); }
      el.querySelectorAll('.choice').forEach(x=>{ x.disabled=true;
        if(q.choices[+x.dataset.ci]===q.answer) x.classList.add('right');
        else if(x===b) x.classList.add('wrong'); });
      $('#fb').innerHTML=`<div class="explain ${ok?'good':'bad'}"><strong>${ok?'Correct.':'Answer: '+esc(q.answer)+'.'}</strong> ${esc(q.explanation||'')}</div>
      <button id="dNext">${asked>=totalQ?'See score':'Next →'}</button>`;
      const go=()=>{ clearTimeout(advance); show(); };
      $('#dNext').onclick=go;
      advance=setTimeout(go, ok?1400:3200); drillTimers.push(advance);
    });
  }
  show();
}

/* ---------- cheat sheets ---------- */
function viewCheat(){
  $('#main').innerHTML = `<h1>Cheat Sheets</h1>
  <div class="card lessonbody">${AIDS.cheatIntro}</div>
  <div class="row" style="margin:0 0 14px"><input id="cheatSearch" type="search" placeholder="Filter sections… (e.g. PoE, WPA3, syslog)" style="flex:1;min-width:200px">
  <button class="ghost" id="cheatExpand">Expand all</button><button class="ghost" id="cheatCollapse">Collapse all</button></div>
  <div id="cheatSections">${AIDS.cheatSections.map((s,i)=>`
    <details class="card aidsec" data-title="${esc(s.title.toLowerCase())}" ${i===0?'open':''}>
      <summary><strong>${esc(s.title)}</strong></summary>
      <div class="lessonbody">${s.html}</div></details>`).join('')}</div>
  <p class="muted" id="cheatNone" style="display:none">No section matches that filter.</p>`;
  const secs=[...document.querySelectorAll('.aidsec')];
  $('#cheatSearch').oninput=e=>{
    const q=e.target.value.trim().toLowerCase(); let shown=0;
    secs.forEach(s=>{ const hit=!q||s.textContent.toLowerCase().includes(q);
      s.style.display=hit?'':'none'; if(hit){shown++; if(q) s.open=true;} });
    $('#cheatNone').style.display=shown?'none':'';
  };
  $('#cheatExpand').onclick=()=>secs.forEach(s=>s.open=true);
  $('#cheatCollapse').onclick=()=>secs.forEach(s=>s.open=false);
}

/* ---------- Packet Tracer labs ---------- */
function viewLabs(openId){
  const done=AIDS.labs.filter(l=>(S.labs||{})[l.id]).length;
  $('#main').innerHTML = `<h1>Packet Tracer Labs</h1>
  <p class="muted">14 hands-on labs, one per module, on one growing small-business network. Saturday lab block material — check each off as you finish it.</p>
  <div class="card"><div class="row" style="justify-content:space-between"><strong>${done}/${AIDS.labs.length} labs completed</strong><span class="muted small">${pct(done,AIDS.labs.length)}%</span></div>${bar(done,AIDS.labs.length)}</div>
  <details class="card aidsec"><summary><strong>Getting Packet Tracer + how to use these labs</strong></summary>
    <div class="lessonbody">${AIDS.labsIntro}</div></details>
  ${AIDS.labs.map(l=>{ const isDone=!!(S.labs||{})[l.id];
    return `<details class="card aidsec" id="${l.id}" ${openId===l.id?'open':''}>
    <summary><span class="${isDone?'st-done':'st-none'}">${isDone?'✓':'○'}</span> <strong>${esc(l.title)}</strong>
      <span class="tag">${esc(l.time)}</span><div class="muted small" style="margin-top:4px">Module ${esc(l.module)}</div></summary>
    <div class="lessonbody">${l.html}</div>
    <label class="row" style="margin-top:14px;cursor:pointer"><input type="checkbox" class="labDone" data-lab="${l.id}" ${isDone?'checked':''}>
    <strong>Lab completed</strong></label></details>`;}).join('')}`;
  document.querySelectorAll('.labDone').forEach(cb=>cb.onchange=()=>{
    S.labs=S.labs||{}; if(cb.checked) S.labs[cb.dataset.lab]=true; else delete S.labs[cb.dataset.lab];
    save(); viewLabs(cb.dataset.lab);
    const el=document.getElementById(cb.dataset.lab); if(el) el.scrollIntoView({block:'start'});
  });
  if(openId){ const el=document.getElementById(openId); if(el) el.scrollIntoView({block:'start'}); }
}

/* ---------- router ---------- */
function route(){
  drillTimers.forEach(t=>{clearInterval(t);clearTimeout(t);}); drillTimers=[];
  const h = location.hash || '#/dashboard';
  const parts = h.replace('#/','').split('/');
  document.querySelectorAll('#topnav a').forEach(a=>a.classList.toggle('active', a.getAttribute('href')==='#/'+parts[0]));
  $('#sidebar').classList.remove('open'); $('#topnav').classList.remove('open');
  renderSidebar(parts[0]==='lesson'?parts[1]:null);
  if(parts[0]==='lesson') viewLesson(parts[1]);
  else if(parts[0]==='course') viewCourse();
  else if(parts[0]==='flashcards') viewFlashcards();
  else if(parts[0]==='quiz') viewQuiz();
  else if(parts[0]==='schedule') viewSchedule();
  else if(parts[0]==='weak') viewWeak();
  else if(parts[0]==='practice') viewPractice();
  else if(parts[0]==='pbq') viewPbq(parts[1]);
  else if(parts[0]==='drills') viewDrills();
  else if(parts[0]==='cheat') viewCheat();
  else if(parts[0]==='labs') viewLabs(parts[1]);
  else if(parts[0]==='search') viewSearch(decodeURIComponent(parts.slice(1).join('/')));
  else viewDashboard();
}
window.addEventListener('hashchange', route);
$('#menuBtn').onclick = () => { $('#sidebar').classList.toggle('open'); $('#topnav').classList.toggle('open'); };
$('#searchInput').addEventListener('keydown', e => { if(e.key==='Enter' && e.target.value.trim()) location.hash = '#/search/' + encodeURIComponent(e.target.value.trim()); });
route();

/* -------- Параметри грифу -------- */
const COLS = 25; // 0..24
const ROWS = 6;  // e B G D A E (зверху вниз)

// Нотація та стрій (Standard E з точними частотами)
const noteNames = ["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"];
const openNames = ["e","B","G","D","A","E"]; // підписи зліва (зверху: e4 .. знизу: E2)
const baseFreqs   = [329.63, 246.94, 196.00, 146.83, 110.00, 82.41];
const baseNoteIdx = [4,      11,     7,      2,      9,      4    ]; // E,B,G,D,A,E
const semitone = Math.pow(2, 1/12);

// Key/Scale definitions
const KEY_NAMES = ["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"];
const SCALES = {
  major:      [0,2,4,5,7,9,11],
  minor:      [0,2,3,5,7,8,10],
  pentMajor:  [0,2,4,7,9],
  pentMinor:  [0,3,5,7,10],
  bluesMinor: [0,3,5,6,7,10]
};
function buildScaleSet(root, pattern){ const set = new Set(); (pattern||[]).forEach(iv=> set.add((root+iv)%12)); return set; }
function triad(root, q){ if(q==='maj') return [root%12,(root+4)%12,(root+7)%12]; if(q==='min') return [root%12,(root+3)%12,(root+7)%12]; if(q==='dim') return [root%12,(root+3)%12,(root+6)%12]; return []; }
function chordSuggestSet(root, scaleId){
  if(scaleId==='major' || scaleId==='pentMajor') return new Set([ ...triad(root,'maj'), ...triad((root+5)%12,'maj'), ...triad((root+7)%12,'maj') ]);
  return new Set([ ...triad(root,'min'), ...triad((root+5)%12,'min'), ...triad((root+7)%12,'maj') ]);
}
// For dynamic next suggestions
const DIATONIC_TRIADS = {
  major: ['maj','min','min','maj','maj','min','dim'],
  minor: ['min','dim','maj','min','min','maj','maj']
};
const BASEMODE = { major:'major', pentMajor:'major', minor:'minor', pentMinor:'minor', bluesMinor:'minor' };
function degreeIndex(pc, root, pattern){ const rel=(pc-root+12)%12; return pattern.indexOf(rel); }
function triadForDegree(root, pattern, degree, mode){
  const pc = (root + pattern[degree]) % 12;
  const q = (DIATONIC_TRIADS[mode]||DIATONIC_TRIADS.major)[degree];
  if(q==='maj') return triad(pc,'maj'); if(q==='min') return triad(pc,'min'); return triad(pc,'dim');
}
function updateNextSuggestions(lastPC){
  document.querySelectorAll('.note.next-suggest').forEach(n=>n.classList.remove('next-suggest'));
  const root = parseInt(keySelect?.value||'0',10);
  const scaleId = scaleSelect?.value||'major';
  const pattern = SCALES[scaleId] || SCALES.major;
  const mode = BASEMODE[scaleId] || 'major';
  const s = new Set();
  const pc4 = (lastPC + 5) % 12, pc5 = (lastPC + 7) % 12;
  s.add(pc4); s.add(pc5);
  const d4 = degreeIndex(pc4, root, pattern); if (d4>=0) triadForDegree(root, pattern, d4, mode).forEach(x=>s.add(x));
  const d5 = degreeIndex(pc5, root, pattern); if (d5>=0) triadForDegree(root, pattern, d5, mode).forEach(x=>s.add(x));
  document.querySelectorAll('.note').forEach(btn=>{
    const pc = parseInt(btn.dataset.pc||'0',10);
    if (s.has(pc)) btn.classList.add('next-suggest');
  });
}
function clearNextSuggestions(){
  document.querySelectorAll('.note.next-suggest').forEach(n=>n.classList.remove('next-suggest'));
}
function applyKeyHighlight(){
  const root = parseInt(keySelect?.value||'0',10);
  const scaleId = scaleSelect?.value||'major';
  const scaleSet = buildScaleSet(root, SCALES[scaleId]||SCALES.major);
  const chordSet = (chordSuggest?.checked) ? chordSuggestSet(root, scaleId) : new Set();
  document.querySelectorAll('.note').forEach(btn=>{
    btn.classList.remove('in-key','out-key','chord-suggest');
    const pc = parseInt(btn.dataset.pc||'0',10);
    if(scaleSet.has(pc)) btn.classList.add('in-key'); else btn.classList.add('out-key');
    if(chordSet.has(pc)) btn.classList.add('chord-suggest');
  });
}

const inlayFretsSingle = [3,5,7,9,15,17,19,21];
const inlayFretsDouble = [12,24];

/* -------- DOM -------- */
const fretsEl = document.querySelector('.frets');
const stringsEl = document.querySelector('.strings');
const inlaysEl = document.querySelector('.inlays');
const notesEl = document.querySelector('.notes');
const topLabels = document.querySelector('.fret-labels-top');
const bottomLabels = document.querySelector('.fret-labels-bottom');
const stringLabels = document.querySelector('.string-labels');
const accToggle = document.getElementById('accToggle');
const fxToggle  = document.getElementById('fxToggle');
const appEl = document.getElementById('app');
const keySelect = document.getElementById('keySelect');
const scaleSelect = document.getElementById('scaleSelect');
const chordSuggest = document.getElementById('chordSuggest');
const srcSelect = document.getElementById('srcSelect'); // source: sine/sawtooth/square
let currentDrive = 'none';
function setDriveTheme(id){
  appEl.classList.remove('fx-theme-blues','fx-theme-overdrive','fx-theme-distortion','fx-theme-none');
  const cls = id==='blues' ? 'fx-theme-blues' : id==='overdrive' ? 'fx-theme-overdrive' : id==='distortion' ? 'fx-theme-distortion' : 'fx-theme-none';
  appEl.classList.add(cls);
}
function wireDriveRadios(){
  const radios = document.querySelectorAll('input[name="drive"]');
  radios.forEach(r=>{
    r.addEventListener('change', ()=>{
      if(!r.checked) return;
      currentDrive = r.value;
      document.querySelectorAll('.fxopt').forEach(l=>l.classList.remove('active'));
      r.closest('.fxopt')?.classList.add('active');
      setDriveTheme(currentDrive);
    });
  });
  setDriveTheme(currentDrive);
}

/* -------- Розмітка грифу -------- */
for(let c=0;c<COLS;c++){
  const f = document.createElement('div');
  f.className = 'fret' + (c===0?' nut':'');
  fretsEl.appendChild(f);
  const t = document.createElement('div');
  t.textContent = c;
  topLabels.appendChild(t.cloneNode(true));
  bottomLabels.appendChild(t);
}
for(let r=0;r<ROWS;r++){
  stringsEl.appendChild(document.createElement('div')).className='string';
  const lab = document.createElement('div');
  lab.className = 'string-label';
  lab.innerHTML = `<span>${openNames[r]}</span>`;
  stringLabels.appendChild(lab);
}
for(let c=0;c<COLS;c++){
  const cell = document.createElement('div');
  cell.className = 'in ' + (inlayFretsDouble.includes(c) ? 'double' :
                             inlayFretsSingle.includes(c) ? 'single' : '');
  inlaysEl.appendChild(cell);
}

/* -------- Аудіо: м'який синт-плюк з природним затуханням -------- */
const ctx = new (window.AudioContext || window.webkitAudioContext)();
const master = ctx.createGain(); master.gain.value = 0.25; master.connect(ctx.destination);

// Disable default RMB/MMB actions on the fretboard area
const board = document.getElementById('boardWrap');
if (board){
  board.addEventListener('auxclick', (e)=>{ e.preventDefault(); }, {passive:false});
  board.addEventListener('contextmenu', (e)=>{ e.preventDefault(); }, {passive:false});
  board.addEventListener('mousedown', (e)=>{ if(e.button===1 || e.button===2) e.preventDefault(); }, {passive:false});
}

// ≈2.2s для високих (E4) і до ≈3.4s для низьких (E2)
function naturalDecaySec(freq){
  const base = 1.8; const k = 1.2; const f = Math.max(55, Math.min(440, freq));
  return base + k * (110 / f);
}

// Per-mode amp/cab voicing
const DRIVE_PRESETS = {
  none: { k:0,  preHP:70,  postLP:6000, postHP:60,  mid:{freq:0,gain:0,Q:1.0},    comp:{threshold:-26, ratio:2.2, attack:0.003, release:0.18} },
  blues:{ k:1.8,preHP:90,  postLP:5000, postHP:80,  mid:{freq:800,gain:4.5,Q:0.8}, comp:{threshold:-24, ratio:2.5, attack:0.005, release:0.20} },
  overdrive:{k:3.0,preHP:100,postLP:4500, postHP:90,  mid:{freq:1000,gain:5.0,Q:0.9},comp:{threshold:-22, ratio:3.0, attack:0.004, release:0.25} },
  distortion:{k:8.0,preHP:120,postLP:4000, postHP:100, mid:{freq:1500,gain:3.0,Q:1.0},comp:{threshold:-18, ratio:4.0, attack:0.002, release:0.30} }
};

// Knob helpers
function lerp(a,b,t){ return a + (b-a)*t; }
function getKnob(id){ const el=document.getElementById(id); return el? parseFloat(el.value):0; }
function readFX(){
  return {
    volume:    lerp(0,1,      getKnob('kn_volume')/10),
    toneHz:    lerp(500,9000, getKnob('kn_tone')/10),
    sustainMul:lerp(0.6,2.0,  getKnob('kn_sustain')/10),
    rate:      lerp(0.2,3.0,  getKnob('kn_ch_rate')/10),
    depth:     lerp(0.0,0.015,getKnob('kn_ch_depth')/10),
    mix:       lerp(0.0,0.6,  getKnob('kn_ch_mix')/10),
    seconds:   lerp(0.2,3.5,  getKnob('kn_rev_time')/10),
    decay:     lerp(0.5,6.0,  getKnob('kn_rev_decay')/10),
    send:      lerp(0.0,0.5,  getKnob('kn_rev_send')/10),
  };
}
function reflectKnob(id){ const el=document.getElementById(id); const out=document.getElementById('val_'+id); if(el&&out){ out.textContent=(+el.value).toFixed(1);} }
['kn_volume','kn_tone','kn_sustain','kn_ch_rate','kn_ch_depth','kn_ch_mix','kn_rev_time','kn_rev_decay','kn_rev_send'].forEach(id=>{
  const el=document.getElementById(id);
  if(el){ el.addEventListener('input', ()=>{ reflectKnob(id); const K=readFX(); master.gain.value=K.volume; }); reflectKnob(id);} 
});
master.gain.value = readFX().volume;

function createReverbIR(seconds, decay){
  const len = Math.floor(ctx.sampleRate * seconds);
  const impulse = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    for (let i = 0; i < len; i++) {
      const t = i / len; const damp = Math.pow(1 - t, decay);
      data[i] = (Math.random() * 2 - 1) * damp * (ch === 0 ? 1.0 : 0.9);
    }
  }
  return impulse;
}
let reverbNode=null; const reverbWet = ctx.createGain(); reverbWet.gain.value=1.0; reverbWet.connect(master);
function ensureReverb(seconds, decay){ if(!reverbNode){ reverbNode=ctx.createConvolver(); reverbNode.connect(reverbWet);} reverbNode.buffer=createReverbIR(seconds,decay); }

function makeDriveCurve(type, n=2048){
  const curve = new Float32Array(n); const k = type==='blues'?1.8:type==='overdrive'?3.0:8.0;
  for(let i=0;i<n;i++){ const x = i/(n-1)*2 - 1; curve[i] = (type==='distortion')? Math.max(-1, Math.min(1, (1+k)*x/(1+k*Math.abs(x)))) : Math.tanh(k*x); }
  return curve;
}

const A = 0.008, D = 0.12, S = 0.55, Rquick = 0.6; // Attack, Decay, Sustain-level, fast release
function startVoice(freq){
  if (ctx.state === 'suspended') ctx.resume();
  const now = ctx.currentTime;
  const srcType = (srcSelect?.value)||'sine';
  const o1 = ctx.createOscillator(); const o2 = ctx.createOscillator(); const o3 = ctx.createOscillator();
  const g1 = ctx.createGain(); const g2 = ctx.createGain(); const g3 = ctx.createGain();
  if (srcType==='sine'){
    o1.type='sine'; o1.frequency.value=freq;     g1.gain.value=0.85;
    o2.type='sine'; o2.frequency.value=freq*2;   g2.gain.value=0.14;
    o3.type='sine'; o3.frequency.value=freq*3;   g3.gain.value=0.08;
  } else {
    o1.type=srcType; o1.frequency.value=freq;      g1.gain.value=0.55;
    o2.type=srcType; o2.frequency.value=freq*1.002; g2.gain.value=0.45;
    o3.type='sine';  o3.frequency.value=freq*3;     g3.gain.value=0.0;
  }
  const mix = ctx.createGain(); mix.gain.value=0.45;
  const lp  = ctx.createBiquadFilter(); lp.type='lowpass';
  const K = readFX(); lp.frequency.value = K.toneHz; lp.Q.value = 0.7;
  o1.connect(g1); o2.connect(g2); o3.connect(g3); g1.connect(mix); g2.connect(mix); g3.connect(mix); mix.connect(lp);

  // amp/cab voicing + optional drive
  let postNode = lp; { const P=DRIVE_PRESETS[currentDrive]||DRIVE_PRESETS.none;
    const hp = ctx.createBiquadFilter(); hp.type='highpass'; hp.frequency.value=P.preHP; hp.Q.value=0.707; postNode.connect(hp); let stage=hp;
    if (P.mid && P.mid.freq && P.mid.gain){ const peak=ctx.createBiquadFilter(); peak.type='peaking'; peak.frequency.value=P.mid.freq; peak.Q.value=P.mid.Q; peak.gain.value=P.mid.gain; stage.connect(peak); stage=peak; }
    if (P.k>0){ const pre=ctx.createGain(); pre.gain.value=(currentDrive==='blues'?2.0: currentDrive==='overdrive'?3.5:6.0);
      const sh=ctx.createWaveShaper(); sh.curve=makeDriveCurve(currentDrive,2048); sh.oversample='2x'; stage.connect(pre); pre.connect(sh); stage=sh; }
    const hp2=ctx.createBiquadFilter(); hp2.type='highpass'; hp2.frequency.value=P.postHP; hp2.Q.value=0.707;
    const lp2=ctx.createBiquadFilter(); lp2.type='lowpass';  lp2.frequency.value=P.postLP; lp2.Q.value=0.707; stage.connect(hp2); hp2.connect(lp2); stage=lp2;
    const comp=ctx.createDynamicsCompressor(); comp.threshold.value=P.comp.threshold; comp.knee.value=18; comp.ratio.value=P.comp.ratio; comp.attack.value=P.comp.attack; comp.release.value=P.comp.release; stage.connect(comp); postNode=comp; }

  // Chorus (knob-controlled, master checkbox as hard bypass)
  let lfo=null; { const fxEnabled = fxToggle?fxToggle.checked:true; const mixAmt = fxEnabled?K.mix:0; if (mixAmt>0.0005){
      const dryG=ctx.createGain(); dryG.gain.value=1-mixAmt; const wetG=ctx.createGain(); wetG.gain.value=mixAmt;
      const chDelay=ctx.createDelay(0.05); chDelay.delayTime.value=0.02; lfo=ctx.createOscillator(); lfo.type='sine'; lfo.frequency.value=K.rate; const lfoGain=ctx.createGain(); lfoGain.gain.value=K.depth; lfo.connect(lfoGain).connect(chDelay.delayTime);
      postNode.connect(dryG); postNode.connect(chDelay); chDelay.connect(wetG); const sum=ctx.createGain(); dryG.connect(sum); wetG.connect(sum); postNode=sum; lfo.start(now);
  }}

  const amp = ctx.createGain(); amp.gain.setValueAtTime(0.0001, now); amp.gain.exponentialRampToValueAtTime(1.0, now + A); amp.gain.exponentialRampToValueAtTime(S, now + A + D);
  const nat = naturalDecaySec(freq) * K.sustainMul; amp.gain.exponentialRampToValueAtTime(0.0008, now + A + D + nat);
  postNode.connect(amp); amp.connect(master);

  // Reverb send (knob-controlled, checkbox as bypass)
  { const fxEnabled = fxToggle?fxToggle.checked:true; const sendAmt = fxEnabled?K.send:0; if (sendAmt>0.0001){ ensureReverb(K.seconds,K.decay); const send=ctx.createGain(); send.gain.value=sendAmt; amp.connect(send); send.connect(reverbNode); }}

  o1.start(now); o2.start(now); o3.start(now);
  let released=false; function release(){ if(released) return; released=true; const t=ctx.currentTime; amp.gain.cancelScheduledValues(t); amp.gain.setValueAtTime(Math.max(amp.gain.value,0.0002), t); amp.gain.exponentialRampToValueAtTime(0.0001, t+Rquick); const stopAt=t+Rquick+0.05; try{ if(lfo) lfo.stop(stopAt);}catch(e){} o1.stop(stopAt); o2.stop(stopAt); o3.stop(stopAt); }
  const stopAuto = now + A + D + nat + 0.2; setTimeout(()=>{ try{ release(); }catch(e){} }, Math.max(0,(stopAuto-ctx.currentTime)*1000));
  return { release, setDetune(cents){ try{ o1.detune.setValueAtTime(cents, ctx.currentTime); o2.detune.setValueAtTime(cents, ctx.currentTime); o3.detune.setValueAtTime(cents, ctx.currentTime);}catch(e){} } };
}

/* -------- Ноти + режими натискань -------- */
let isPointerDown = false; let holdVoices = []; let holdVoiceByBtn = new WeakMap(); let lastHoverBtn=null; const MAX_VOICES_PER_HOLD=16; let holdButton=0; // 0=LMB,1=MMB,2=RMB
let bendActive=null; const BEND_MAX_CENTS=300; const BEND_SENS=2.0; // cents/px

function triggerNote(btn, doUpdate=true){
  const freq = parseFloat(btn.dataset.freq); const pc = parseInt(btn.dataset.pc||'0',10);
  const prev = holdVoiceByBtn.get(btn); if(prev && prev.release){ try{ prev.release(); }catch(e){} }
  const voice = startVoice(freq); holdVoiceByBtn.set(btn, voice); holdVoices.push({btn, voice});
  if(holdVoices.length>MAX_VOICES_PER_HOLD){ const old=holdVoices.shift(); try{ old.voice.release(); }catch(e){} if(holdVoiceByBtn.get(old.btn)===old.voice) holdVoiceByBtn.delete(old.btn); }
  if(doUpdate) updateNextSuggestions(pc);
}
function playInKeyShot(){
  const list = Array.from(document.querySelectorAll('.note.in-key')).filter(btn=> !btn.classList.contains('acc'));
  holdVoices = []; holdVoiceByBtn = new WeakMap();
  for(const btn of list){ triggerNote(btn,false); if(holdVoices.length>=MAX_VOICES_PER_HOLD) break; }
}

function renderNotes(){
  notesEl.innerHTML=''; const showAcc = accToggle.checked;
  for(let r=0;r<ROWS;r++){
    for(let c=0;c<COLS;c++){
      const name = noteNames[(baseNoteIdx[r] + c) % 12]; const isAcc = name.includes('#'); if(!showAcc && isAcc) continue;
      const freq = baseFreqs[r] * Math.pow(semitone, c);
      const btn = document.createElement('button');
      btn.className = 'note' + (c===0?' open':'') + ((c===12||c===24)?' oct':'') + (isAcc?' acc':'');
      btn.textContent = name; btn.style.gridColumn=(c+1); btn.style.gridRow=(r+1);
      btn.dataset.freq=String(freq); btn.dataset.pc=String((baseNoteIdx[r]+c)%12);
      btn.addEventListener('pointerdown', (e)=>{
        if(e.button===1){ e.preventDefault(); isPointerDown=true; holdButton=1; lastHoverBtn=btn; return; }
        if(e.button===2){ e.preventDefault(); holdButton=2; const existing=holdVoiceByBtn.get(btn); if(existing){ holdVoices.forEach(({btn:b,voice})=>{ if(b!==btn){ try{ voice.release(); }catch(_){} } }); holdVoices=[{btn, voice:existing}]; bendActive={ voice:existing, startY:e.clientY, btn }; } else { holdVoices.forEach(({voice})=>{ try{ voice.release(); }catch(_){ } }); holdVoices=[]; holdVoiceByBtn=new WeakMap(); const voice=startVoice(parseFloat(btn.dataset.freq)); holdVoiceByBtn.set(btn,voice); holdVoices.push({btn,voice}); bendActive={ voice, startY:e.clientY, btn }; }
          isPointerDown=true; lastHoverBtn=btn; return; }
        isPointerDown=true; holdButton=0; holdVoices=[]; holdVoiceByBtn=new WeakMap(); lastHoverBtn=btn; triggerNote(btn);
      });
      btn.addEventListener('pointerenter', ()=>{
        if(!isPointerDown) return;
        if(holdButton===0){
          lastHoverBtn=btn; triggerNote(btn);
        } else if(holdButton===1){
          if(btn.classList.contains('in-key') && !btn.classList.contains('acc')){ lastHoverBtn=btn; triggerNote(btn); }
        }
      });
      notesEl.appendChild(btn);
    }
  }
}

accToggle.addEventListener('change', ()=>{ renderNotes(); applyKeyHighlight(); });
renderNotes(); applyKeyHighlight(); wireDriveRadios();
[keySelect, scaleSelect].forEach(el=> el && el.addEventListener('change', ()=>{ applyKeyHighlight(); clearNextSuggestions(); }));
chordSuggest && chordSuggest.addEventListener('change', applyKeyHighlight);

window.addEventListener('pointermove', (e)=>{
  if(!isPointerDown) return;
  if(holdButton===0){
    const el=document.elementFromPoint(e.clientX,e.clientY);
    const btn=el && el.closest ? el.closest('.note') : null;
    if(btn && btn!==lastHoverBtn){ lastHoverBtn=btn; triggerNote(btn);} 
    return; 
  }
  if(holdButton===1){
    const el=document.elementFromPoint(e.clientX,e.clientY);
    const btn=el && el.closest ? el.closest('.note') : null;
    if(btn && btn!==lastHoverBtn){
      if(btn.classList.contains('in-key') && !btn.classList.contains('acc')){ lastHoverBtn=btn; triggerNote(btn);} else { lastHoverBtn=btn; }
    }
    return;
  }
  if(holdButton===2 && bendActive){
    const dy=bendActive.startY - e.clientY;
    const cents=Math.max(-BEND_MAX_CENTS, Math.min(BEND_MAX_CENTS, dy*BEND_SENS));
    try{ bendActive.voice.setDetune(cents);}catch(_){ }
    return; 
  }
}, {passive:true});

window.addEventListener('pointerup', ()=>{ if(isPointerDown){ isPointerDown=false; holdVoices.forEach(({voice})=>{ try{ voice.release(); }catch(_){ } }); holdVoices=[]; holdVoiceByBtn=new WeakMap(); bendActive=null; holdButton=0; lastHoverBtn=null; clearNextSuggestions(); } });

document.addEventListener('contextmenu', (e)=>{ if(isPointerDown && holdButton===2) e.preventDefault(); });

// Info modal handlers
const infoBtn=document.getElementById('infoBtn');
const infoModal=document.getElementById('infoModal');
const closeInfo=document.getElementById('closeInfo');
if(infoBtn&&infoModal&&closeInfo){
  infoBtn.addEventListener('click',()=>{ infoModal.classList.add('open'); infoModal.setAttribute('aria-hidden','false'); });
  closeInfo.addEventListener('click',()=>{ infoModal.classList.remove('open'); infoModal.setAttribute('aria-hidden','true'); });
  infoModal.addEventListener('click',(e)=>{ if(e.target===infoModal) { infoModal.classList.remove('open'); infoModal.setAttribute('aria-hidden','true'); } });
}

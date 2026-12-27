'use strict';
const $ = id => document.getElementById(id);
const esc = value => String(value).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const percent = n => (100*n).toFixed(1)+'%';
let report;

function metrics(stats) {
  $('metrics').innerHTML = Object.entries(stats).map(([title,number]) =>
    '<div><small>'+esc(title)+'</small><strong>'+esc(number)+'</strong></div>').join('');
}
function run(action) {
  $('notice').textContent = '';
  try {
    report = action();
    $('save').disabled = false;
  } catch (error) {
    report = null;
    $('save').disabled = true;
    $('notice').textContent = error.message+' The last results remain on screen.';
  }
}
$('save').onclick = () => {
  if (!report) return;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));
  a.download = document.title+'.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href),2000);
};
function pending() {
  $('notice').textContent = 'Inputs changed. Run again to refresh the results.';
  $('save').disabled = true;
}
const sample=`the/DET birds/N fly/V
a/DET plane/N can/AUX fly/V
birds/N can/AUX fly/V
we/PRON can/AUX book/V seats/N
they/PRON can/AUX read/V books/N
a/DET book/N can/AUX help/V
the/DET book/N fell/V
we/PRON read/V a/DET book/N
they/PRON book/V the/DET seats/N
we/PRON can/AUX see/V birds/N`;

function inspect(r,i,j) {
  const s=r.steps[i],state=s.states[j];
  for(const b of $('grid').querySelectorAll('button'))
    b.classList.toggle('selected',+b.dataset.i===i&&+b.dataset.j===j);
  $('detail').innerHTML='<b>'+esc(s.word)+' · '+state.tag+(s.known?'':' · unseen word')+'</b><p>'+
    'Transition '+state.prev+' → '+state.tag+' = '+percent(state.move)+
    '　 ·　 Emission = '+percent(state.emit)+'</p>Best prefix score '+state.score.toFixed(3)+
    (s.choice===j?' · On final path':' · Alternative');
}

function render(r) {
  metrics({'Words':r.steps.length,'Unknown':r.steps.filter(s=>!s.known).length,'Log score':r.score.toFixed(2)});
  $('tokens').innerHTML=r.steps.map((s,i)=>'<button data-i="'+i+'" data-j="'+s.choice+'">'+
    esc(s.word)+'<small>'+r.path[i]+'</small></button>').join('');
  const headers=r.steps.map(s=>'<th>'+esc(s.word)+'</th>').join('');
  const rows=r.tags.map((tag,j)=>'<tr><th>'+tag+'</th>'+r.steps.map((s,i)=>
    '<td><button data-i="'+i+'" data-j="'+j+'" class="'+(j===s.choice?'path':'')+'">'+
    s.states[j].score.toFixed(2)+'</button></td>').join('')+'</tr>');
  $('grid').innerHTML='<table><tr><th>Tag</th>'+headers+'</tr>'+rows.join('')+'</table>';
  inspect(r,Math.min(2,r.steps.length-1),r.steps[Math.min(2,r.steps.length-1)].choice);
}
$('tokens').onclick=$('grid').onclick=e=>{
  const button=e.target.closest('button');
  if(report&&button) inspect(report,+button.dataset.i,+button.dataset.j);
};
$('go').onclick=()=>run(()=>{
  const alpha=Number($('alpha').value);
  const r=decode(train($('data').value,alpha),$('phrase').value);
  render(r);
  return {...r,alpha};
});
for(const id of ['alpha','data','phrase']) $(id).oninput=pending;
$('reset').onclick=()=>{
  $('data').value=sample;
  $('phrase').value='we can book the seats';
  $('alpha').value=0.1;
  $('go').click();
};
$('reset').click();

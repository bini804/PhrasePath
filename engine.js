'use strict';
// A tag is a hidden state. The word at that position is its observation.
function train(text,alpha=0.1) {
  if(!(alpha>=0.001&&alpha<=10)||!text.trim()||text.length>30000)
    throw Error('Use a tagged corpus up to 30,000 characters and smoothing from 0.001 to 10.');
  const tags=new Set(),vocab=new Set(),trans=new Map(),emit=new Map(),counts=new Map();
  const sentences=text.trim().split(/\n/).filter(line=>line.trim());
  function add(map,key) {map.set(key,(map.get(key)||0)+1);}
  for(const [line,row] of sentences.entries()) {
    let prev='^';
    for(const token of row.trim().split(/\s+/)) {
      const match=token.match(/^([^/]+)\/([A-Za-z]{1,6})$/);
      if(!match) throw Error('Use word/TAG pairs on line '+(line+1)+'.');
      const word=match[1].toLowerCase(),tag=match[2].toUpperCase();
      tags.add(tag);
      vocab.add(word);
      add(trans,prev+' '+tag);
      add(emit,tag+' '+word);
      add(counts,tag);
      prev=tag;
    }
    add(trans,prev+' $');
  }
  if(tags.size>12) throw Error('Use at most 12 different tags.');
  // Start cannot terminate immediately. Every other state can emit END.
  function transition(a,b) {
    const start=a==='^',total=start?sentences.length:counts.get(a);
    return ((trans.get(a+' '+b)||0)+alpha)/(total+alpha*(tags.size+(start?0:1)));
  }
  function emission(tag,w) {
    return ((emit.get(tag+' '+w)||0)+alpha)/(counts.get(tag)+alpha*(vocab.size+1));
  }
  return {tags:Array.from(tags),vocab,transition,emission};
}

function decode(model,text) {
  const {tags,vocab,transition,emission}=model;
  const words=text.trim().split(/\s+/);
  if(!text.trim()||words.length>60||text.length>1500) throw Error('Enter 1–60 words up to 1,500 characters.');
  const steps=[];
  let prior=[{tag:'^',score:0}];
  for(const word of words) {
    const w=word.toLowerCase();
    const states=tags.map(tag=>{
      const emit=emission(tag,w);
      let best={score:-Infinity};
      for(const [index,p] of prior.entries()) {
        const move=transition(p.tag,tag);
        const score=p.score+Math.log(move)+Math.log(emit);
        if(score>best.score) best={tag,score,index,prev:p.tag,move,emit};
      }
      return best;
    });
    steps.push({word,known:vocab.has(w),states});
    prior=states;
  }
  const totals=prior.map(p=>p.score+Math.log(transition(p.tag,'$')));
  const score=Math.max(...totals);
  let choice=totals.indexOf(score);
  for(let i=steps.length-1;i>=0;i--) {
    steps[i].choice=choice;
    choice=steps[i].states[choice].index;
  }
  return {steps,tags,score,path:steps.map(s=>tags[s.choice])};
}
if(typeof module!=='undefined') module.exports={train,decode};

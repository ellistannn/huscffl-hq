#!/usr/bin/env node
// Cross-edition regression test for HUSCFFL article filtering with league-wide stories.
const fs=require('fs'),vm=require('vm'),assert=require('assert');
const path=require('path');
const root=path.join(__dirname,'..');
const js=fs.readFileSync(path.join(root,'assets/app.js'),'utf8');
const stories=JSON.parse(fs.readFileSync(path.join(root,'data/stories.json')));
const config=JSON.parse(fs.readFileSync(path.join(root,'data/config.json')));
const valid=new Set(config.teams.map(t=>t.id));
assert.strictEqual(stories.length,111);
const unique=new Set();
for(const a of stories){
 assert(!unique.has(a.id),`duplicate article ${a.id}`);unique.add(a.id);
 assert(Array.isArray(a.teams)&&a.teams.length>0,a.id);
 assert(a.bodyHtml&&a.bodyHtml.length>25,`empty body ${a.id}`);
 for(const t of a.teams)assert(t==='all'||valid.has(t),`${a.id}: ${t}`);
}
const state={team:'all',type:'all',week:'all',coverageSeason:'2026',config};
const sandbox={state};
const block=js.match(/function articleTeamIds\(a\)\{[^\n]+\}/)[0]+'\n'+js.match(/function articleMatches\(a\)\{[^\n]+\}/)[0];
vm.runInNewContext(block,sandbox);
const selected=()=>stories.filter(a=>sandbox.articleMatches(a));
assert.strictEqual(selected().length,111);
for(const w of [10,11,12,13,14,15,16,17]){
 state.week=String(w);state.team='all';state.type='all';
 const expected=stories.filter(a=>a.week===w);
 assert.strictEqual(selected().length,expected.length,`week ${w}`);
 for(const type of ['recap','preview','feature']){
  state.type=type;
  assert.strictEqual(selected().length,expected.filter(a=>a.type===type).length,`${w} ${type}`);
  for(const team of valid){
   state.team=team;
   const filtered=selected();
   const truth=expected.filter(a=>a.type===type&&(a.teams.includes('all')||a.teams.includes(team)));
   assert.deepStrictEqual(filtered.map(x=>x.id),truth.map(x=>x.id),`${w} ${type} ${team}`);
  }
  state.team='all';
 }
}
state.coverageSeason='2025';state.week='all';state.team='all';state.type='all';
assert.strictEqual(selected().length,0);
for(const w of [13,14,15,16,17]){
 const entries=stories.filter(a=>a.week===w);
 for(const a of entries)assert(a.bodyHtml.includes('<svg'),`graphic missing: ${a.id}`);
}
assert(stories.filter(a=>a.week===12&&a.bodyHtml.includes('<svg')).length>=6,'Week 12 visuals');
assert.strictEqual(stories.filter(a=>a.week===16&&a.type==='recap').length,6);
assert.strictEqual(stories.filter(a=>a.week===17&&a.type==='preview').length,3);
const w16roundup=stories.find(a=>a.id==='2026-week-16-recap-league-roundup');
const cards=w16roundup.bodyHtml.match(/<section class="recap-scorecards"[\s\S]*?<\/section>/)[0];
const logos=cards.match(/<img [^>]+>/g);
assert.strictEqual(logos.length,10,'Week 16 must display ten franchise logos');
assert.strictEqual((cards.match(/class="recap-scorecard"/g)||[]).length,5,'Week 16 must display five matchup cards');
assert.strictEqual((cards.match(/grid-template-columns:minmax\(0,1fr\) auto minmax\(0,1fr\)/g)||[]).length,5,'Scorecards must have responsive columns');
for(const tag of logos){
 assert(tag.includes('width="48" height="48"')&&tag.includes('width:48px;height:48px;max-width:100%;object-fit:contain')&&tag.includes('border-radius:14px')&&tag.includes('box-sizing:border-box'),'Unconstrained logo dimensions: '+tag);
 const src=tag.match(/src="([^"]+)"/)[1];assert(fs.existsSync(path.join(root,src)), 'Missing logo: '+src);
}
// Require every embedded franchise logo and matchup card, including legacy editions,
 // to be dimensioned without depending on the site's stylesheet.
let logoPages=0,logoCount=0,cardCount=0;
for(const a of stories){
 const logos=(a.bodyHtml.match(/<img\b[^>]*src="assets\/team-logos\/[^"]+"[^>]*>/g)||[]);
 const cards=(a.bodyHtml.match(/<div class="(?:recap-scorecard|w11-matchup-line)"[^>]*>/g)||[]);
 if(logos.length)logoPages++;
 logoCount+=logos.length;cardCount+=cards.length;
 assert.strictEqual(logos.length,cards.length*2, 'Logo/card mismatch '+a.id);
 for(const tag of logos){
  assert(tag.includes('width="48" height="48"')&&tag.includes('width:48px;height:48px;max-width:100%;object-fit:contain')&&tag.includes('border-radius:14px')&&tag.includes('box-sizing:border-box'), 'Unconstrained logo '+a.id+': '+tag);
  const src=tag.match(/src="([^"]+)"/)[1];
  assert(fs.existsSync(path.join(root,src)), 'Missing logo '+src+' on '+a.id);
 }
 for(const card of cards)assert(card.includes('grid-template-columns:minmax(0,1fr) auto minmax(0,1fr)'), 'Unstyled matchup card '+a.id);
}
assert(logoPages>=17 && logoCount>=92 && cardCount>=46,'Missing historical matchup cards');
console.log('PASS: '+logoPages+' articles, '+logoCount+' rounded, sized logos, '+cardCount+' responsive matchup cards.');
console.log('PASS: 111 unique stories, all teams/types, Weeks 10-17, inclusive league articles, SVG visuals, season filter, and rounded matchup logos.');

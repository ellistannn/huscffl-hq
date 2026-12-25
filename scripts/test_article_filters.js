#!/usr/bin/env node
// Regression test for archive franchise, week, season and article-type filters.
const fs=require('fs'), vm=require('vm'), assert=require('assert');
const js=fs.readFileSync(require('path').join(__dirname,'../assets/app.js'),'utf8');
const stories=JSON.parse(fs.readFileSync(require('path').join(__dirname,'../data/stories.json')));
const config=JSON.parse(fs.readFileSync(require('path').join(__dirname,'../data/config.json')));
const ids=new Set(config.teams.map(t=>t.id));
for(const a of stories){assert(a.teams.length>0,a.id);for(const t of a.teams)assert(t==='all'||ids.has(t),`${a.id}: ${t}`)}
const state={team:'all',type:'all',week:'all',coverageSeason:'2026',config};
const sandbox={state};
const block=js.match(/function articleTeamIds\(a\)\{[^\n]+\}/)[0]+'\n'+js.match(/function articleMatches\(a\)\{[^\n]+\}/)[0];
vm.runInNewContext(block,sandbox);
const selected=()=>stories.filter(a=>sandbox.articleMatches(a));
assert.strictEqual(stories.length,102);
assert.strictEqual(selected().length,102);
state.week='11';state.type='preview';assert.strictEqual(selected().length,6);
state.team='new-york-noodles';assert.strictEqual(selected().length,1);assert(selected()[0].id.includes('noodles-daebak'));
state.team='tampa-bay-tyranny';assert.strictEqual(selected().length,1);assert(selected()[0].id.includes('tyranny-seattle'));
state.team='utah-yetis';assert.strictEqual(selected().length,1);assert(selected()[0].id.includes('bunniez-utah'));
state.team='dalla-dalla-dallas';assert.strictEqual(selected().length,1);assert(selected()[0].id.includes('okc-dallas'));
state.team='hou-you-like-that';assert.strictEqual(selected().length,1);assert(selected()[0].id.includes('hou-lalalala'));
state.team='all';state.type='recap';assert.strictEqual(selected().length,6);
state.week='10';assert.strictEqual(selected().length,6);
state.team='new-york-noodles';assert.strictEqual(selected().length,1);
state.type='preview';assert.strictEqual(selected().length,1);
state.coverageSeason='2025';assert.strictEqual(selected().length,0);
state.coverageSeason='2026';state.week='12';state.type='preview';state.team='all';assert.strictEqual(selected().length,6);
state.team='new-york-noodles';assert.strictEqual(selected().length,1);
state.week='11';state.type='recap';state.team='all';assert.strictEqual(selected().length,6);
state.team='utah-yetis';assert.strictEqual(selected().length,1);
console.log('PASS: all 102 articles: valid teams; Week 10/11 archive filters, franchise association, season and type.');

for (const [week,type] of [["12","recap"],["13","preview"]]) {state.coverageSeason="2026";state.week=week;state.type=type;state.team="all";assert.strictEqual(selected().length,6);for(const team of config.teams){state.team=team.id;assert.strictEqual(selected().length,1,team.id+" "+week);assert(selected()[0].bodyHtml.includes("<svg xmlns="));}}
console.log("PASS: one matchup article per franchise per new edition; SVG markup present.");

for (const [week,type] of [["13","recap"],["14","preview"]]) {state.week=week;state.type=type;state.team="all";assert.strictEqual(selected().length,6);for(const team of ids){state.team=team;assert.strictEqual(selected().length,1);assert.strictEqual(selected()[0].teams.length,2);}}

for (const [week,type,count,teamCount] of [["14","recap",6,10],["15","preview",5,8]]) {
 state.week=week;state.type=type;state.team="all";assert.strictEqual(selected().length,count);
 const seen=new Set();
 for(const a of selected()) if(a.teams[0]!=="all"){assert.strictEqual(a.teams.length,2);for(const t of a.teams){assert(!seen.has(t));seen.add(t);}assert(a.bodyHtml.includes("<svg xmlns="));}
 assert.strictEqual(seen.size,teamCount);
 for(const t of seen){state.team=t;assert.strictEqual(selected().length,1);}
}
console.log("PASS: Week 14 recap and Week 15 playoff coverage, no duplicated matchups.");

for (const [week,type,count,teamCount] of [["15","recap",5,8],["16","preview",6,10]]) {
 state.week=week;state.type=type;state.team="all";assert.strictEqual(selected().length,count);
 const seen=new Set();
 for(const a of selected()) if(a.teams[0]!=="all"){assert.strictEqual(a.teams.length,2);for(const t of a.teams){assert(!seen.has(t));seen.add(t);}assert(a.bodyHtml.includes("<svg xmlns="));}
 assert.strictEqual(seen.size,teamCount);
 for(const t of seen){state.team=t;assert.strictEqual(selected().length,1);}
}
console.log("PASS: Week 15 recaps and Week 16 previews, no duplicated matchups.");

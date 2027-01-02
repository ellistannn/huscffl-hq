#!/usr/bin/env node
const assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const config=JSON.parse(read('data/config.json')),data=JSON.parse(read('data/draft-recaps.json')),js=read('assets/app.js'),html=read('index.html');
const elements=new Map();
function $(id){if(!elements.has(id))elements.set(id,{innerHTML:'',value:'',textContent:'',querySelectorAll:()=>[],scrollIntoView:()=>{}});return elements.get(id)}
const state={config,view:'drafts',team:'all',coverageSeason:String(config.season),week:'all',article:null,playerFiles:{},playerRosterMap:{},playerOwnershipDiagnostics:{},transactions:[],transactionMappings:{},transactionStatus:'loading'};
const sandbox={state,$,normalizePlayerPosition:p=>p,seasonWeeks:()=>17,fmt:n=>n.toFixed(2),safe:s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),teamName:id=>config.teams.find(t=>t.id===id)?.name,teamLogoMarkup:(id,name,cls)=>'<img class="'+cls+'" src="assets/team-logos/'+id+'.png" alt="'+name+'">',teamLogoSrc:id=>'assets/team-logos/'+id+'.png',URLSearchParams,location:{pathname:'/huscffl-hq/',search:''},history:{pushState:(_,__,url)=>sandbox.lastUrl=url},fetch:async()=>({ok:true,json:async()=>data})};
vm.createContext(sandbox);
const line=name=>js.split('\n').find(l=>l.startsWith('function '+name+'('));
vm.runInContext(line('urlState')+'\n'+line('setUrl')+'\n'+js.slice(js.indexOf('function teamFilterLogoButtons('),js.indexOf('function articleTeamIds('))+'\n'+js.slice(js.indexOf('/* Completed historical draft recaps.'),js.indexOf('/* Sleeper transaction history,')),sandbox);
const run=s=>vm.runInContext(s,sandbox);
(async()=>{
assert(html.includes('data-view="drafts"')&&html.includes('id="draftsView"'));
assert(js.includes("if(state.view==='drafts')renderDraftRecaps()"));
assert.equal(data.drafts.length,2);
assert.equal(data.drafts.reduce((n,d)=>n+d.picks.length,0),550);
for(const d of data.drafts){
 assert(d.recap.length>=3);
 assert.equal(d.picks.length,d.rounds*d.teamCount);
 assert.equal(new Set(d.picks.map(p=>p.playerId)).size,d.picks.length);
 d.picks.forEach((p,i)=>{assert.equal(p.pick,i+1);assert(config.teams.some(t=>t.id===p.team));assert(config.teams.some(t=>t.id===p.originalTeam));assert(fs.existsSync(path.join(root,'assets/team-logos',p.team+'.png')))});
}
await run('loadDraftRecaps()');
assert.equal(run('draftArchive.status'),'ready');
assert.equal(run('activeDraft().season'),2026);
assert($('#draftRecapBody').innerHTML.includes('Jeremiyah Love'));
assert($('#draftRecapBody').innerHTML.includes('Franchise draft classes'));
assert.equal($('#draftResultsCount').textContent,'1–30 of 50 picks');
assert.equal(run('draftStats(activeDraft().picks).traded'),11);
const rookie=data.drafts.find(d=>d.season===2026).picks[0],pid=rookie.playerId;
state.playerFiles['2026']={weeks:2,players:{[pid]:{name:rookie.name,position:'RB',weeks:{1:{points:12,played:true},2:{points:10,played:true}}},other:{name:'Other RB',position:'RB',weeks:{1:{points:30,played:true}}},tied:{name:'Tied RB',position:'RB',weeks:{1:{points:22,played:true}}},wr:{name:'Other WR',position:'WR',weeks:{1:{points:200,played:true}}}}};
run('refreshDraftLive()');
assert($('#draftRankStatus').textContent.includes('Weeks 1–2'));
assert($('#draftPickResults').innerHTML.includes('RB2'));
assert($('#draftFirstRoundResults').innerHTML.includes('RB2'));
assert.equal(run('draftSeasonRanks().ranks.get("tied").rank'),2);
state.playerRosterMap['2026']={[pid]:{teamId:'new-york-noodles',status:'Taxi'}};
state.playerOwnershipDiagnostics['2026']={rosters:10,mappedRosters:10,missingRosters:[]};
state.transactionMappings['2026']={'1':'lalalala','2':'new-york-noodles','3':'utah-yetis'};
state.transactionStatus='ready';
state.transactions=[
 {status:'complete',_season:'2026',_week:2,type:'trade',created:Date.parse('2026-09-10'),adds:{[pid]:3},drops:{[pid]:1}},
 {status:'complete',_season:'2026',_week:3,type:'free_agent',created:Date.parse('2026-09-17'),drops:{[pid]:3}},
 {status:'complete',_season:'2026',_week:4,type:'waiver',created:Date.parse('2026-09-24'),adds:{[pid]:2},settings:{waiver_bid:15}},
 {status:'failed',_season:'2026',_week:5,type:'trade',created:Date.parse('2026-10-01'),adds:{[pid]:3},drops:{[pid]:2}}
];
assert.equal(run('draftPlayerJourney(activeDraft(),activeDraft().picks[0]).events.length'),3);
assert.equal(run('draftPlayerJourney(activeDraft(),activeDraft().picks[0]).uncertain'),false);
const journey=run('draftJourneyMarkup(activeDraft(),activeDraft().picks[0])');
for(const label of ['New York Noodles','Taxi','Trade','Released','Waiver claim','FAAB: $15','RB2','22.00 FP'])assert(journey.includes(label),label);
state.transactions=[];
assert.equal(run('draftPlayerJourney(activeDraft(),activeDraft().picks[0]).uncertain'),true);
assert(run('draftJourneyMarkup(activeDraft(),activeDraft().picks[0])').includes('A gap exists'));
state.playerOwnershipDiagnostics['2026'].missingRosters=['3'];delete state.playerRosterMap['2026'][pid];
assert.equal(run('draftPlayerJourney(activeDraft(),activeDraft().picks[0]).owner.known'),false);
assert(html.indexOf('data-view="players"')<html.indexOf('data-view="drafts"'));
assert(html.indexOf('data-mobile-destination="players"')<html.indexOf('data-mobile-destination="drafts"'));

assert.equal(run('draftStats(activeDraft().picks).offense'),27);
assert.equal(run('draftStats(activeDraft().picks).defense'),23);
run("draftSelection.team='new-york-noodles';applyDraftFilters(activeDraft())");
assert.equal($('#draftResultsCount').textContent,'1–5 of 5 picks');
assert($('#draftPickResults').innerHTML.includes('David Bailey'));
assert($('#draftPickResults').innerHTML.includes('via District of Daebak'));
assert(sandbox.lastUrl.includes('draftTeam=new-york-noodles'));
run("draftSelection.round='1';applyDraftFilters(activeDraft())");
assert.equal($('#draftResultsCount').textContent,'No matching picks');
$('#draftReset').onclick();
assert.equal($('#draftResultsCount').textContent,'1–30 of 50 picks');
$('#draftSearch').oninput({target:{value:'arvell reese'}});
assert.equal($('#draftResultsCount').textContent,'1–1 of 1 picks');
assert($('#draftPickResults').innerHTML.includes('Arvell Reese'));
assert($('#draftPickResults').innerHTML.includes('via Tampa Bay Tyranny'));
sandbox.location.search='?view=drafts&draft=2025&draftRound=50';
run('urlState();renderDraftRecaps()');
assert.equal(run('activeDraft().season'),2025);
assert($('#draftRecapBody').innerHTML.includes('Ja&#39;Marr Chase'));
assert($('#draftRecapBody').innerHTML.includes('3rd-round reversal'));
assert($('#draftRecapBody').innerHTML.includes('Round 50'));
assert.equal($('#draftResultsCount').textContent,'1–10 of 10 picks');
assert.equal(run('draftStats(activeDraft().picks).traded'),3);
assert.equal(run('draftStats(activeDraft().picks).offense'),229);
assert.equal(run('draftStats(activeDraft().picks).defense'),271);
assert.equal(run('draftFranchiseClasses(activeDraft().picks).find(c=>c.id==="tampa-bay-tyranny").total'),51);
$('#draftReset').onclick();
assert.equal($('#draftResultsCount').textContent,'1–30 of 500 picks');
run('draftSelection.page=16;renderDraftPickResults(activeDraft())');
assert.equal($('#draftResultsCount').textContent,'481–500 of 500 picks');
assert($('#draftPickResults').innerHTML.includes('Page 17 of 17'));
console.log('Draft archive: 2 completed drafts, 550 picks, verified logos, statistics, filters, deep links, page boundaries and rendered markup.');
})().catch(e=>{console.error(e);process.exitCode=1});

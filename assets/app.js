/* No build tools required: this site works directly on GitHub Pages. */
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const safe = s => String(s ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = n => typeof n === 'number' && Number.isFinite(n) ? n.toFixed(2) : '—';
const slug = s => String(s||'').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const state = {config:null,stories:[],team:'all',week:'all',type:'all',view:'home',rosters:[],users:[],standings:[],historicalStandings:{},standingsSeason:'2026',teamRecordSeason:'2026',coverageSeason:'2026',matchups:[],h2hGames:[],h2hStatus:"loading",h2hSeason:"all",h2hWarnings:[],live:false,article:null,transactions:[],transactionSeason:'2026',transactionType:'all',transactionTeam:'all',transactionStatus:'loading',transactionsLastUpdated:null,transactionNames:{},playerPositions:{},transactionMappings:{},transactionError:'',scoring:{},scoringStatus:'loading',scoringSeason:'2026',playerYear:'2026',playerWeeks:[],playerMetric:'total',playerPosition:'ALL',playerStatus:'all',playerTeam:'all',playerSearch:'',playerPage:0,playerFiles:{},playerRosterMap:{},rawPlayerRosters:{},playerFileState:'loading',topPlayerPosition:'QB',playerYears:['2026'],playerPositionsSelected:[],playerTeamsSelected:[]};
const rankHistory={schema:1,seasons:{}};
const postseasonLive={status:'loading',brackets:{championship:[],toilet:[]},weeks:{},lastChecked:null,errors:[],refreshing:false};
const standingsSort={home:{key:'rank',direction:'asc'},full:{key:'rank',direction:'asc'}};
const seasonWeeks = season => Number(state.config?.seasonWeeks?.[String(season)] || (String(season)==='2025'?16:17));
const api = async endpoint => {const res=await fetch(`https://api.sleeper.app/v1/league/${state.config.leagueId}/${endpoint}`);if(!res.ok)throw Error(`Sleeper ${endpoint}: ${res.status}`);return res.json()};
function urlState(){const p=new URLSearchParams(location.search);state.team=state.config.teams.some(t=>t.id===p.get('team'))?p.get('team'):'all';const s=p.get('season');state.coverageSeason=(s&&state.config.leagueIds?.[s])?s:String(state.config.season);const w=p.get('week');state.week=w&&/^\d{1,2}$/.test(w)?w:'all';state.view=['home','archive','drafts','teams','standings','playoffs','transactions','constitution','scoring','players'].includes(p.get('view'))?p.get('view'):'home';state.article=p.get('article')||null;if(state.article)state.view='article';if(!['teams','archive','home','article'].includes(state.view))state.team='all';if(state.view==='transactions'&&state.config.teams.some(t=>t.id===p.get('transactionTeam')))state.transactionTeam=p.get('transactionTeam');if(state.view==='drafts'){draftSelection.year=/^\d{4}$/.test(p.get('draft')||'')?p.get('draft'):'';draftSelection.team=state.config.teams.some(t=>t.id===p.get('draftTeam'))?p.get('draftTeam'):'all';draftSelection.round=/^\d+$/.test(p.get('draftRound')||'')?p.get('draftRound'):'all';draftSelection.query='';draftSelection.page=0;}}
function setUrl(){const p=new URLSearchParams();if(['teams','archive','home'].includes(state.view)&&state.team!=='all')p.set('team',state.team);if(state.view==='transactions'&&state.transactionTeam!=='all')p.set('transactionTeam',state.transactionTeam);if(state.view==='drafts'){if(draftSelection.year)p.set('draft',draftSelection.year);if(draftSelection.team!=='all')p.set('draftTeam',draftSelection.team);if(draftSelection.round!=='all')p.set('draftRound',draftSelection.round);}if(state.coverageSeason!==String(state.config.season))p.set('season',state.coverageSeason);if(state.week!=='all')p.set('week',state.week);if(state.view!=='home'&&state.view!=='article')p.set('view',state.view);if(state.article)p.set('article',state.article);history.pushState({},'',`${location.pathname}${p.toString()?'?'+p:''}`);}
function change(){setUrl();render()}
function pageTop(){window.scrollTo({top:0,behavior:'instant'})}
state.teamTab='overview';
try{state.teamTab=sessionStorage.getItem('huscffl-team-tab')==='analysis'?'analysis':'overview'}catch(e){}
state.comparisonOther='';state.comparisonAvailable=true;state.comparisonPositions=['WR'];state.comparisonMetric='average';
function teamName(id){return state.config.teams.find(t=>t.id===id)?.name||id}
function teamLogoSrc(id){return id?`assets/team-logos/${id}.png`:''}
function teamLogoMarkup(id,name,cls='team-logo'){
 if(!id)return '';
 const img=`<img class="${safe(cls)}" src="${safe(teamLogoSrc(id))}" alt="${safe(name||teamName(id))} logo" loading="lazy">`;
 const titles=Number(state.config?.championships?.[id] ?? (id==='new-york-noodles'?1:0));
 if(!Number.isFinite(titles)||titles<=0)return img;
 const stars=Array.from({length:Math.min(10,Math.floor(titles))},()=>'<span class="championship-star" aria-hidden="true">★</span>').join('');
 return `<span class="championship-logo" title="${titles} HUSCFFL championship${titles===1?'':'s'}">${img}<span class="championship-stars" role="img" aria-label="${titles} HUSCFFL championship${titles===1?'':'s'}">${stars}</span></span>`;
}
function teamFilterLogoButtons(selected, mode='single'){
 const allActive=mode==='multi'?!selected.length:selected==='all';
 const all=`<button type="button" class="team-choice team-choice-all ${allActive?'is-selected':''}" data-filter-team="all" aria-pressed="${allActive}" title="All Teams">All</button>`;
 return all+state.config.teams.map(t=>{
  const active=mode==='multi'?selected.includes(t.id):selected===t.id;
  return `<button type="button" class="team-choice ${active?'is-selected':''}" data-filter-team="${safe(t.id)}" title="${safe(t.name)}" aria-label="${safe(t.name)}" aria-pressed="${active}"><img src="${safe(teamLogoSrc(t.id))}" alt="" loading="lazy"></button>`;
 }).join('');
}
function articleTeamIds(a){return (a?.teams||[]).filter(t=>t&&t!=='all'&&state.config.teams.some(team=>team.id===t))}
function selectedRoster(){return state.rosters.find(r=>r.teamId===state.team)}
function mapTeams(){const teams=state.config.teams;const overrides=state.config.rosterOverrides||{};for(const roster of state.rosters){const owner=state.users.find(u=>String(u.user_id)===String(roster.owner_id));const sleeperName=owner?.metadata?.team_name||owner?.display_name||'';const custom=Object.entries(overrides).find(([,rid])=>Number(rid)===Number(roster.roster_id))?.[0];roster.teamId=custom || teams.find(t=>slug(t.name)===slug(sleeperName))?.id || null;roster.displayName=owner?.metadata?.team_name||owner?.display_name||`Roster ${roster.roster_id}`;roster.managerName=owner?.display_name||'Unknown manager';}
 // Match team names first; any remaining names use predictable roster-order fallback only when unambiguous.
 const unknown=state.rosters.filter(r=>!r.teamId), remaining=teams.filter(t=>!state.rosters.some(r=>r.teamId===t.id));
 if(unknown.length===1&&remaining.length===1)unknown[0].teamId=remaining[0].id;
}
function deriveStandings(){state.standings=state.rosters.map(r=>{const s=r.settings||{};const total=(key,dec)=>Number(s[key]||0)+Number(s[dec]||0)/100;return {...r,wins:s.wins||0,losses:s.losses||0,ties:s.ties||0,pf:total('fpts','fpts_decimal'),pa:total('fpts_against','fpts_against_decimal'),maxpf:total('ppts','ppts_decimal')}}).sort((a,b)=>b.wins-a.wins || a.losses-b.losses || b.pf-a.pf);}
async function loadScoring(){
 const seasons=Object.entries(state.config.leagueIds||{});
 const owners=new Map(state.rosters.filter(r=>r.teamId).map(r=>[String(r.owner_id),r.teamId]));
 const names=new Map(state.config.teams.map(t=>[slug(t.name),t.id]));
 const nfl=await fetch('https://api.sleeper.app/v1/state/nfl').then(r=>r.json()).catch(()=>null);
 await Promise.all(seasons.map(async ([year,leagueId])=>{
  try{
   const root=`https://api.sleeper.app/v1/league/${leagueId}`;
   const get=async path=>{const r=await fetch(root+path);if(!r.ok)throw Error('Sleeper HTTP '+r.status);return r.json()};
   const [league,rosters,users]=await Promise.all([get(''),get('/rosters'),get('/users')]);
   const userMap=new Map(users.map(u=>[String(u.user_id),u]));
   const overrides=year===String(state.config.season)?state.config.rosterOverrides||{}:state.config.historicalRosterOverrides?.[year]||{};
   const map=new Map();
   for(const r of rosters){
    const u=userMap.get(String(r.owner_id));
    const labels=[u?.metadata?.team_name,r.metadata?.team_name,u?.display_name];
    const tid=Object.entries(overrides).find(([,rid])=>Number(rid)===Number(r.roster_id))?.[0]||labels.map(n=>names.get(slug(n))).find(Boolean)||owners.get(String(r.owner_id));
    if(tid)map.set(Number(r.roster_id),tid);
   }
   const seasonCount=seasonWeeks(year);
   const completed=Number(year)<Number(nfl?.season)?seasonCount:Number(year)===Number(nfl?.season)?(nfl.season_type==='regular'?Math.max(0,Number(nfl.week||1)-1):seasonCount):0;
   const upto=Math.min(completed,seasonCount);
   const slots=(league.roster_positions||[]).filter(x=>x!=='BN'&&x!=='IR'&&x!=='TAXI');
   const offensive=new Set(['QB','RB','WR','TE','FLEX','WRRB_FLEX','REC_FLEX','SUPER_FLEX','SUPERFLEX','SFLX']);
   const defensive=new Set(['DL','DE','DT','LB','DB','CB','S','IDP_FLEX','IDP','DEF','EDGE']);
   const results=await Promise.allSettled(Array.from({length:upto},(_,w)=>get('/matchups/'+(w+1))));
   const rows=Object.fromEntries(state.config.teams.map(t=>[t.id,[]]));
   let failed=0,unmapped=0,unclassified=0;
   for(let w=0;w<results.length;w++){
    if(results[w].status!=='fulfilled'){failed++;continue}
    for(const match of results[w].value||[]){
     const id=map.get(Number(match.roster_id));if(!id){unmapped++;continue}
     const starters=match.starters||[],points=match.players_points||{};
     if(!starters.length)continue;
     let offense=0,defense=0,unknown=0;const positional={QB:0,RB:0,WR:0,TE:0,DL:0,LB:0,DB:0};let unresolvedFlex=0;
     for(let j=0;j<starters.length;j++){
      const slot=slots[j],pid=starters[j],val=Number(points[pid]??0);
      if(!Number.isFinite(val))continue;
      if(offensive.has(slot))offense+=val;
      else if(defensive.has(slot))defense+=val;
      else unknown+=val;
      const fixed={QB:'QB',RB:'RB',WR:'WR',TE:'TE',DL:'DL',DE:'DL',DT:'DL',EDGE:'DL',LB:'LB',DB:'DB',CB:'DB',S:'DB',FS:'DB',SS:'DB'};
      const position=fixed[slot]||normalizePlayerPosition(state.playerPositions[String(pid)]);
      if(position)positional[position]+=val;
      else if(!fixed[slot]&&Number.isFinite(val))unresolvedFlex++;
     }
     if(unknown!==0)unclassified++;
     rows[id].push({week:w+1,offense:Number(offense.toFixed(2)),defense:Number(defense.toFixed(2)),total:Number((offense+defense).toFixed(2)),unknown:Number(unknown.toFixed(2)),positional,unresolvedFlex,starters:starters.map((pid,j)=>({id:String(pid),slot:slots[j],points:Number(points[pid]??0)})),opponent:null,points:Number(match.custom_points??match.points??offense+defense),matchupId:match.matchup_id,rosterId:match.roster_id});
    }
    const paired=new Map();
    for(const match of results[w].value||[]){if(match.matchup_id==null)continue;const key=String(match.matchup_id);if(!paired.has(key))paired.set(key,[]);paired.get(key).push(match)}
    for(const pair of paired.values()){if(pair.length!==2)continue;for(const m of pair){const id=map.get(Number(m.roster_id));const opp=pair.find(x=>x!==m);const item=rows[id]?.find(x=>x.week===w+1&&Number(x.rosterId)===Number(m.roster_id));if(item)item.opponent={id:map.get(Number(opp.roster_id)),score:Number(opp.custom_points??opp.points),name:teamName(map.get(Number(opp.roster_id)))};}}
   }
   state.scoring[year]={rows,failed,unmapped,unclassified,upto};
  }catch(err){console.warn('Scoring data '+year,err);state.scoring[year]={rows:{},error:String(err)}}
 }));
 state.scoringStatus='ready';recalculatePositionalTotals();render();
}
function normalizePlayerPosition(raw){const p=String(raw||'').toUpperCase();if(['QB','RB','WR','TE','LB'].includes(p))return p;if(['DL','DE','DT','EDGE'].includes(p))return 'DL';if(['DB','CB','S','FS','SS'].includes(p))return 'DB';return null}
function recalculatePositionalTotals(){
 const fixed={QB:'QB',RB:'RB',WR:'WR',TE:'TE',DL:'DL',DE:'DL',DT:'DL',EDGE:'DL',LB:'LB',DB:'DB',CB:'DB',S:'DB',FS:'DB',SS:'DB'};
 for(const year of Object.values(state.scoring))for(const weeks of Object.values(year?.rows||{}))for(const week of weeks){
  const positional={QB:0,RB:0,WR:0,TE:0,DL:0,LB:0,DB:0};let unresolvedFlex=0;
  for(const player of week.starters||[]){const pos=fixed[player.slot]||normalizePlayerPosition(state.playerPositions[player.id]);if(pos)positional[pos]+=player.points;else unresolvedFlex++}
  week.positional=positional;week.unresolvedFlex=unresolvedFlex;
 }
}
function scoringRows(season){
 const data=state.scoring[String(season)]?.rows||{};
 return state.config.teams.map(t=>{const weeks=data[t.id]||[];const sum=k=>weeks.reduce((a,w)=>a+w[k],0);const off=sum('offense'),def=sum('defense'),n=weeks.length;return {...t,off,def,total:off+def,avg:n?(off+def)/n:0,avgOff:n?off/n:0,avgDef:n?def/n:0,games:n}}).sort((a,b)=>b.total-a.total);
}
function seasonStandingsRanks(season){
 const source=season===String(state.config.season)?state.standings:state.historicalStandings[season]||[];
 return new Map(source.map((r,i)=>[r.teamId,i+1]));
}
function scoringTeamClick(event,season){const button=event.target.closest('[data-team]');if(!button)return;state.team=button.dataset.team;state.coverageSeason=season;state.week='all';rebuildWeekOptions();state.view='teams';state.article=null;change();pageTop()}
function renderScoring(){
 const area=$('#scoringTable');if(!area)return;
 const season=state.scoringSeason,current=state.scoring[season];$('#scoringSeason').value=season;
 if(!current){area.innerHTML='<p class="muted">Loading weekly scoring data from Sleeper…</p>';renderComparison();renderLeaguePositionalComparison();return}
 if(current.error){area.innerHTML='<p class="muted">Scoring data unavailable: '+safe(current.error)+'</p>';renderComparison();renderLeaguePositionalComparison();return}
 const ranks=seasonStandingsRanks(season);
 const rows=scoringRows(season).map(t=>({...t,rank:ranks.get(t.id)??null}));
 const headers=[['rank','Rank'],['name','Team'],['games','Weeks'],['total','Total'],['off','Offense'],['def','Defense'],['avg','Avg total'],['avgOff','Avg offense'],['avgDef','Avg defense']];
 const sort=state.scoringSort||{key:'rank',dir:1};
 rows.sort((a,b)=>{const k=sort.key;if(k==='name')return a.name.localeCompare(b.name)*sort.dir;const aa=a[k]??Infinity,bb=b[k]??Infinity;return (aa-bb)*sort.dir});
 area.innerHTML=`<table class="scoring-table standings-table"><thead><tr>${headers.map(([key,label])=>`<th><button type="button" class="sort-header" data-scoring-sort="${key}" aria-label="Sort by ${label}">${label}${sort.key===key?(sort.dir===1?' ▲':' ▼'):' ↕'}</button></th>`).join('')}</tr></thead><tbody>${rows.map(t=>`<tr><td>${t.rank??'—'}</td><td><button type="button" class="scoring-team-button" data-team="${safe(t.id)}">${teamLogoMarkup(t.id,t.name,'table-team-logo')}<span>${safe(t.name)}</span></button></td><td>${t.games}</td>${['total','off','def','avg','avgOff','avgDef'].map(k=>`<td>${t.games?fmt(t[k]):'—'}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
 area.onclick=e=>{const target=e.target.closest('[data-scoring-sort]');if(target){const k=target.dataset.scoringSort;state.scoringSort={key:k,dir:sort.key===k?-sort.dir:(k==='rank'||k==='name'?1:-1)};renderScoring();return}scoringTeamClick(e,season)};
 const notes=$('#scoringNote');if(notes)notes.textContent=`${season}: ${current.upto||0} completed weeks checked. ${current.failed?'Some weeks failed to load. ':''}${current.unmapped?'Some rosters could not be mapped. ':''}${current.unclassified?'Some player slots could not be classified. ':''}Averages use weeks with returned starting lineups.`;
 renderComparison();renderLeaguePositionalComparison();
}
function renderComparison(){
 const area=$('#offenseDefenseComparison');if(!area)return;
 const all=scoringRows(state.scoringSeason).filter(t=>t.games>0);
 if(!all.length){area.innerHTML='<p class="muted">Comparison will appear when weekly scoring data is available.</p>';return}
 const meanX=all.reduce((x,t)=>x+t.avgOff,0)/all.length,meanY=all.reduce((x,t)=>x+t.avgDef,0)/all.length;
 const maxX=Math.max(...all.map(t=>t.avgOff),meanX)*1.12,minX=Math.max(0,Math.min(...all.map(t=>t.avgOff),meanX)*.85);
 const maxY=Math.max(...all.map(t=>t.avgDef),meanY)*1.15,minY=Math.max(0,Math.min(...all.map(t=>t.avgDef),meanY)*.8);
 const x=n=>65+(n-minX)/(maxX-minX||1)*680,y=n=>345-(n-minY)/(maxY-minY||1)*300;
 const points=all.map(t=>`<g class="comparison-dot" data-team="${safe(t.id)}" data-name="${safe(t.name)}" data-offense="${fmt(t.avgOff)}" data-defense="${fmt(t.avgDef)}" tabindex="0" role="button" aria-label="${safe(t.name)}: ${fmt(t.avgOff)} offensive and ${fmt(t.avgDef)} defensive points per week" aria-pressed="${state.compareTeam===t.id}"><defs><clipPath id="logo-clip-${safe(t.id)}"><circle cx="${x(t.avgOff).toFixed(2)}" cy="${y(t.avgDef).toFixed(2)}" r="15"/></clipPath></defs><circle cx="${x(t.avgOff).toFixed(2)}" cy="${y(t.avgDef).toFixed(2)}" r="${state.compareTeam===t.id?19:17}" fill="white" stroke="${state.compareTeam===t.id?'#bb4f67':'#754b62'}" stroke-width="${state.compareTeam===t.id?3:1.5}"/><image class="scatter-team-logo" href="${safe(teamLogoSrc(t.id))}" x="${(x(t.avgOff)-15).toFixed(2)}" y="${(y(t.avgDef)-15).toFixed(2)}" width="30" height="30" preserveAspectRatio="xMidYMid meet" clip-path="url(#logo-clip-${safe(t.id)})"/><text x="${x(t.avgOff).toFixed(2)}" y="${(y(t.avgDef)+3).toFixed(2)}" text-anchor="middle" font-size="9" class="scatter-fallback">${safe(t.name.split(/\s+/).map(w=>w[0]).join('').slice(0,3))}</text><circle cx="${x(t.avgOff).toFixed(2)}" cy="${y(t.avgDef).toFixed(2)}" r="21" fill="transparent" stroke="none"/></g>`).join('');
 area.innerHTML=`<div class="compare-controls"><label>Highlight team <select id="compareTeam"><option value="">All teams</option>${all.map(t=>`<option value="${safe(t.id)}" ${state.compareTeam===t.id?'selected':''}>${safe(t.name)}</option>`).join('')}</select></label><span class="muted">League average offense: ${fmt(meanX)} · Defense: ${fmt(meanY)}</span></div><svg class="comparison-svg" viewBox="0 0 800 405" role="img" aria-label="All franchise average weekly offense versus defense scoring"><line x1="${x(meanX)}" y1="30" x2="${x(meanX)}" y2="345" stroke="#b38b9c" stroke-dasharray="5 5"/><line x1="65" y1="${y(meanY)}" x2="745" y2="${y(meanY)}" stroke="#b38b9c" stroke-dasharray="5 5"/><line x1="65" y1="345" x2="745" y2="345" stroke="#82727a"/><line x1="65" y1="30" x2="65" y2="345" stroke="#82727a"/><text x="400" y="385" text-anchor="middle">Average offensive points / week →</text><text x="19" y="198" text-anchor="middle" transform="rotate(-90 19 198)">Average defensive points / week →</text><text x="75" y="47" fill="#777">Defense-led</text><text x="737" y="47" text-anchor="end" fill="#777">Strong both ways</text>${points}<g id="comparisonTooltip" class="comparison-tooltip" visibility="hidden" pointer-events="none"><rect width="248" height="71" rx="9" fill="#321d2b"/><text x="12" y="22" fill="#fff4e6" font-size="13" font-weight="700" id="comparisonTooltipName"></text><text x="12" y="43" fill="#ffd5cb" font-size="12" id="comparisonTooltipOffense"></text><text x="12" y="60" fill="#ffd5cb" font-size="12" id="comparisonTooltipDefense"></text></g></svg><p class="muted">Each point represents one franchise. Hover or tap for team and scoring averages. Dashed lines are the league averages.</p>`;
 area.querySelector('#compareTeam').onchange=e=>{state.compareTeam=e.target.value;renderComparison()};
 const tip=area.querySelector('#comparisonTooltip');
 const tipName=area.querySelector('#comparisonTooltipName'),tipOff=area.querySelector('#comparisonTooltipOffense'),tipDef=area.querySelector('#comparisonTooltipDefense');
 const showTip=node=>{const circle=node.querySelector('circle');const px=Number(circle.getAttribute('cx')),py=Number(circle.getAttribute('cy'));const boxX=Math.max(8,Math.min(800-248-8,px+19));const boxY=py>112?py-83:py+18;tip.setAttribute('transform',`translate(${boxX.toFixed(1)} ${boxY.toFixed(1)})`);tipName.textContent=node.dataset.name;tipOff.textContent=`Offense: ${node.dataset.offense} pts/week`;tipDef.textContent=`Defense: ${node.dataset.defense} pts/week`;tip.setAttribute('visibility','visible')};
 const hideTip=()=>tip.setAttribute('visibility','hidden');
 area.querySelectorAll('.comparison-dot').forEach(node=>{const logo=node.querySelector('.scatter-team-logo');if(logo)logo.addEventListener('error',()=>{logo.style.display='none';const fallback=node.querySelector('.scatter-fallback');if(fallback)fallback.style.visibility='visible'});node.addEventListener('pointerenter',()=>showTip(node));node.addEventListener('pointerleave',hideTip);node.addEventListener('focus',()=>showTip(node));node.addEventListener('blur',hideTip);node.addEventListener('click',()=>{state.compareTeam=node.dataset.team;renderComparison()});node.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();state.compareTeam=node.dataset.team;renderComparison()}})});
}
function renderLeaguePositionalComparison(){
 const el=$('#leaguePositionalComparison');if(!el)return;
 const season=state.scoringSeason;
 const data=state.scoring[season];
 if(!data){el.innerHTML='<p class="muted">Loading positional scoring from completed Sleeper matchups…</p>';return}
 if(data.error){el.innerHTML='<p class="muted">Unable to load positional comparisons: '+safe(data.error)+'</p>';return}
 const positions=['QB','RB','WR','TE','DL','LB','DB'];
 const selected=positions.includes(state.leaguePositionalPosition)?state.leaguePositionalPosition:'QB';
 const metric=state.leaguePositionalMetric==='total'?'total':'average';
 const source=data.rows||{};
 const completedWeeks=Object.values(source).reduce((n,weeks)=>n+weeks.length,0);
 if(!completedWeeks){el.innerHTML='<p class="muted">No completed matchup scoring was found for '+safe(season)+'. Check that Sleeper weekly matchups are available and the roster IDs map to HUSCFFL franchises.'+(data.failed?' '+data.failed+' weekly requests failed.':'')+(data.unmapped?' '+data.unmapped+' matchup rows could not be mapped.':'')+'</p>';return}
 const teams=state.config.teams.map(t=>{
  const weeks=source[t.id]||[];
  const total=weeks.reduce((n,w)=>n+Number(w.positional?.[selected]||0),0);
  return {id:t.id,name:t.name,total,weeks:weeks.length,average:weeks.length?total/weeks.length:0,unresolved:weeks.reduce((n,w)=>n+(w.unresolvedFlex||0),0)};
 }).sort((a,b)=>b[metric]-a[metric]||a.name.localeCompare(b.name));
 const controls=`<div class="league-positional-controls" aria-label="Positional scoring comparison filters">
  <div class="league-positional-filter-group" role="group" aria-label="Position"><span class="league-positional-label">Position</span><div class="league-positional-buttons">${positions.map(p=>`<button type="button" class="league-positional-button ${selected===p?'is-selected':''}" data-league-position="${p}" aria-pressed="${selected===p}">${p}</button>`).join('')}</div></div>
  <div class="league-positional-filter-group" role="group" aria-label="Metric"><span class="league-positional-label">Metric</span><div class="league-positional-buttons">${[['average','Points / week'],['total','Total starter points']].map(([key,label])=>`<button type="button" class="league-positional-button ${metric===key?'is-selected':''}" data-league-metric="${key}" aria-pressed="${metric===key}">${label}</button>`).join('')}</div></div>
 </div>`;
 el.innerHTML=controls+`<div class="standings-scroll"><table class="standings-table"><thead><tr><th>Rank</th><th>Franchise</th><th>Weeks</th><th>${metric==='average'?'FP / Week':'Starter FP'}</th></tr></thead><tbody>${teams.map((t,i)=>`<tr><td>${i+1}</td><td>${teamLogoMarkup(t.id,t.name,'table-team-logo')} ${safe(t.name)}</td><td>${t.weeks}</td><td>${t.weeks?fmt(t[metric]):'—'}</td></tr>`).join('')}</tbody></table></div><p class="muted">Points from starting FLEX, Superflex and IDP FLEX slots count toward the player's real position. Bench points excluded.${teams.some(t=>t.unresolved)?' Some flex positions are not identified yet.':''}</p>`;
 el.querySelector('.league-positional-controls').addEventListener('click',e=>{
  const position=e.target.closest('button[data-league-position]');
  if(position){state.leaguePositionalPosition=position.dataset.leaguePosition;renderLeaguePositionalComparison();return}
  const metricButton=e.target.closest('button[data-league-metric]');
  if(metricButton){state.leaguePositionalMetric=metricButton.dataset.leagueMetric;renderLeaguePositionalComparison()}
 });
}
function renderTeamRankings(){
 const area=$('#teamRankings');if(!area)return;
 if(state.team==='all'){area.hidden=true;return}area.hidden=false;
 const rows=scoringRows(state.coverageSeason).filter(t=>t.games>0),own=rows.find(t=>t.id===state.team);
 if(!own){area.innerHTML='<h3>League scoring comparison</h3><p class="muted">No completed scoring data for this franchise and season.</p>';return}
 const metrics=[['Offense','avgOff'],['Defense','avgDef'],['Combined','avg']];
 area.innerHTML=`<h3>League scoring comparison · ${safe(state.coverageSeason)}</h3><div class="ranking-bars">${metrics.map(([label,key])=>{const ordered=[...rows].sort((a,b)=>b[key]-a[key]);const rank=ordered.findIndex(t=>t.id===own.id)+1;return `<div class="ranking-item"><div class="ranking-heading"><strong>${label}</strong><span>${rank} of ${rows.length} · ${fmt(own[key])} PPG</span></div><div class="ranking-track"><div class="ranking-fill" style="width:${(rows.length-rank+1)/rows.length*100}%"></div></div></div>`}).join('')}</div><p class="muted">Bars show league ranking, not share of total points. Completed weeks only.</p>${renderPositionalRankings()}`;
 const metric=area.querySelector('#positionMetric');if(metric)metric.addEventListener('change',e=>{state.positionMetric=e.target.value;renderTeamRankings()});
}

function renderPositionalRankings(){
 const season=state.coverageSeason, source=state.scoring[season]?.rows||{};
 const positions=['QB','RB','WR','TE','DL','LB','DB'];const teams=state.config.teams;
 const complete=teams.map(t=>{const weeks=source[t.id]||[];const total={};for(const p of positions)total[p]=weeks.reduce((n,w)=>n+Number(w.positional?.[p]||0),0);return {id:t.id,name:t.name,weeks:weeks.length,total,unresolved:weeks.reduce((n,w)=>n+(w.unresolvedFlex||0),0)}});
 const mine=complete.find(t=>t.id===state.team);if(!mine?.weeks)return '<h3>Positional scoring rankings</h3><p class="muted">Awaiting completed weekly matchup data.</p>';
 const average=state.positionMetric!=='total';const rows=positions.map(p=>{const ordered=complete.filter(t=>t.weeks).sort((a,b)=>(b.total[p]/(average?b.weeks:1))-(a.total[p]/(average?a.weeks:1)));const rank=ordered.findIndex(t=>t.id===state.team)+1;return {p,rank,n:ordered.length,value:mine.total[p]/(average?mine.weeks:1)}});
 const missing=complete.some(t=>t.unresolved>0);
 return `<section class="position-ranks"><div class="position-ranks-heading"><h3>Positional Scoring Rankings · ${safe(season)}</h3><label>Metric <select id="positionMetric"><option value="average" ${average?'selected':''}>Points / week</option><option value="total" ${!average?'selected':''}>Total starter points</option></select></label></div><p class="muted">All starting lineup slots count, including FLEX, Superflex, and IDP Flex, assigned to each player's actual position.</p><div class="position-ranking-grid">${rows.map(r=>`<div class="position-rank"><strong>${r.p}</strong><span>#${r.rank} of ${r.n}</span><b>${fmt(r.value)} pts${average?' / week':''}</b></div>`).join('')}</div>${missing?'<p class="muted">Some flex starters could not be position-identified yet. Rankings update after the daily player-position catalog loads.</p>':''}</section>`;
}
function scoringChart(id,season){
 const weeks=state.scoring[season]?.rows?.[id]||[];
 if(!weeks.length)return '<p class="muted">No completed weekly offense/defense data available yet for this season or team.</p>';
 const max=Math.max(1,...weeks.map(w=>Math.max(w.offense,w.defense)))*1.15;
 const W=740,H=260,left=48,right=16,top=15,bottom=38;
 const x=w=>left+(w.week-1)/(Math.max(2,seasonWeeks(season))-1)*(W-left-right);
 const y=v=>top+(1-v/max)*(H-top-bottom);
 const mk=(key,color)=>`<polyline fill="none" stroke="${color}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" points="${weeks.map(w=>x(w).toFixed(1)+','+y(w[key]).toFixed(1)).join(' ')}"/>${weeks.map(w=>`<circle cx="${x(w).toFixed(1)}" cy="${y(w[key]).toFixed(1)}" r="4" fill="${color}"><title>Week ${w.week}: ${key} ${Number(w[key]).toFixed(2)} points</title></circle>`).join('')}`;
 return `<div class="chart-key"><span><i class="chart-off"></i> Offense</span><span><i class="chart-def"></i> Defense</span></div><svg class="weekly-score-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${safe(teamName(id))} weekly offense and defense scores"><g stroke="#e7d8da" stroke-width="1">${[0,.25,.5,.75,1].map(f=>`<line x1="${left}" y1="${y(max*f)}" x2="${W-right}" y2="${y(max*f)}"/>`).join('')}</g><g fill="#79646e" font-size="11">${[0,.25,.5,.75,1].map(f=>`<text x="${left-8}" y="${y(max*f)+4}" text-anchor="end">${Math.round(max*f)}</text>`).join('')}${Array.from({length:seasonWeeks(season)},(_,i)=>`<text x="${x({week:i+1})}" y="${H-13}" text-anchor="middle">${i+1}</text>`).join('')}</g>${mk('offense','#bb4f67')}${mk('defense','#42649c')}</svg><p class="muted">Scores reflect active offensive and IDP starters in completed weeks. Hover over chart points for values.</p>`;
}
function renderTeamScoring(){
 const el=$('#teamScoring');if(!el)return;
 if(state.team==='all'){el.hidden=true;return}el.hidden=false;
 const season=state.coverageSeason,week=state.week;
 const rows=state.scoring[season]?.rows?.[state.team]||[];
 if(week==='all'){el.innerHTML=`<h3>Offense vs. Defense · ${safe(season)}</h3>${scoringChart(state.team,season)}`;return}
 const w=rows.find(x=>x.week===Number(week));
 if(!w){el.innerHTML=`<h3>${safe(season)} · Week ${safe(week)}</h3><p class="muted">No completed matchup results available yet. Future matchups will appear once Sleeper publishes the results.</p>`;return}
 const opp=w.opponent,won=opp?(w.points>opp.score?'Win':w.points<opp.score?'Loss':'Tie'):'Result unavailable';
 el.innerHTML=`<h3>${safe(season)} · Week ${safe(week)}</h3><div class="weekly-matchup">${opp?.id?teamLogoMarkup(opp.id,teamName(opp.id),'transaction-logo'):''}<strong>${opp?`vs ${safe(opp.name)} · ${fmt(w.points)}–${fmt(opp.score)} · ${won}`:'Opponent unavailable'}</strong></div><div class="weekly-stats"><div><small>Offense</small><strong>${fmt(w.offense)}</strong></div><div><small>Defense</small><strong>${fmt(w.defense)}</strong></div><div><small>Combined starters</small><strong>${fmt(w.total)}</strong></div></div><p class="muted">Weekly recap and preview cards are filtered above by your selected team, season, and week. Individual player lineups will require an additional player-name lookup.</p>`;
}
async function loadLive(){try{const [rosters,users,league,nflState]=await Promise.all([api('rosters'),api('users'),fetch(`https://api.sleeper.app/v1/league/${state.config.leagueId}`).then(r=>{if(!r.ok)throw Error('league info unavailable');return r.json()}),fetch('https://api.sleeper.app/v1/state/nfl').then(r=>{if(!r.ok)throw Error('NFL state unavailable');return r.json()}).catch(()=>null)]);state.rosters=rosters;state.users=users;mapTeams();reconcilePlayerOwnership();deriveStandings();state.live=true;loadHistoricalStandings();$('#dataStatus').textContent='● Live league data via Sleeper';render();loadTransactions();loadScoring();await loadHeadToHead(league,nflState);}catch(err){console.warn(err);state.h2hStatus='error';$('#dataStatus').textContent='Sleeper data unavailable · stories still accessible';render();}}

async function loadHistoricalStandings(){
  const currentOwners=new Map(state.rosters.filter(r=>r.teamId).map(r=>[String(r.owner_id),r.teamId]));
  const nameMap=new Map(state.config.teams.map(t=>[slug(t.name),t.id]));
  const seasons=Object.entries(state.config.leagueIds||{}).filter(([year])=>year!==String(state.config.season));
  await Promise.all(seasons.map(async ([year,id])=>{
    try{
      const base=`https://api.sleeper.app/v1/league/${id}`;
      const read=async endpoint=>{const res=await fetch(`${base}/${endpoint}`);if(!res.ok)throw Error(`${year} ${endpoint}: ${res.status}`);return res.json()};
      const [rosters,users]=await Promise.all([read('rosters'),read('users')]);
      const userMap=new Map(users.map(u=>[String(u.user_id),u]));
      const overrides=state.config.historicalRosterOverrides?.[year]||{};
      const rows=rosters.map(r=>{
        const user=userMap.get(String(r.owner_id));
        const names=[user?.metadata?.team_name,r.metadata?.team_name,user?.display_name];
        const teamId=Object.entries(overrides).find(([,rid])=>Number(rid)===Number(r.roster_id))?.[0]||names.map(n=>nameMap.get(slug(n))).find(Boolean)||currentOwners.get(String(r.owner_id));
        const settings=r.settings||{};
        const points=(key,decimal)=>Number(settings[key]||0)+Number(settings[decimal]||0)/100;
        return {...r,teamId,displayName:names.find(Boolean)||`Roster ${r.roster_id}`,wins:settings.wins||0,losses:settings.losses||0,ties:settings.ties||0,pf:points('fpts','fpts_decimal'),pa:points('fpts_against','fpts_against_decimal'),maxpf:points('ppts','ppts_decimal')};
      }).sort((a,b)=>b.wins-a.wins||a.losses-b.losses||b.pf-a.pf);
      state.historicalStandings[year]=rows;
    }catch(err){console.warn('Historical standings unavailable:',year,err);state.historicalStandings[year]=[]}
  }));
  render();
}

function matchupScore(m){const override=m.custom_points;return Number(override != null ? override : m.points);}
async function fetchSeasonGames(season,leagueId,nflState){
  const base=`https://api.sleeper.app/v1/league/${leagueId}`;
  const get=async path=>{const r=await fetch(`${base}/${path}`);if(!r.ok)throw Error(`${season}: ${path} (${r.status})`);return r.json()};
  const [league,rosters,users]=await Promise.all([get(''),get('rosters'),get('users')]);
  const seasonNum=Number(league.season||season), current=Number(nflState?.season);
  let completed=0;
  if(current && seasonNum<current) completed=seasonWeeks(season);
  else if(current && seasonNum===current){
    completed=nflState.season_type==='regular'?Math.max(0,Number(nflState.week||1)-1):seasonWeeks(season);
  } else if(seasonNum<new Date().getFullYear())completed=seasonWeeks(season);
  else throw Error(`Cannot determine completed weeks for ${season}`);
  completed=Math.min(completed,seasonWeeks(season));
  const currentOwners=new Map(state.rosters.filter(r=>r.teamId).map(r=>[String(r.owner_id),r.teamId]));
  const teamByName=new Map(state.config.teams.map(t=>[slug(t.name),t.id]));
  const userById=new Map(users.map(u=>[String(u.user_id),u]));
  const overrides=state.config.historicalRosterOverrides?.[season]||{};
  const teams=new Map();
  for(const r of rosters){
    const user=userById.get(String(r.owner_id));
    const names=[user?.metadata?.team_name,user?.display_name,r.metadata?.team_name];
    let id=Object.entries(overrides).find(([,number])=>Number(number)===Number(r.roster_id))?.[0];
    if(!id)id=names.map(name=>teamByName.get(slug(name))).find(Boolean);
    if(!id)id=currentOwners.get(String(r.owner_id));
    if(id)teams.set(Number(r.roster_id),id);
  }
  const results=await Promise.allSettled(Array.from({length:completed},(_,i)=>get(`matchups/${i+1}`)));
  const games=[];let failed=0,unmapped=0;
  for(let i=0;i<results.length;i++){
    if(results[i].status!=='fulfilled'){failed++;continue;}
    const grouped=new Map();
    for(const m of results[i].value||[]){if(m.matchup_id==null)continue;const k=String(m.matchup_id);if(!grouped.has(k))grouped.set(k,[]);grouped.get(k).push(m)}
    for(const pair of grouped.values()){
      if(pair.length!==2)continue;
      const [a,b]=pair,ta=teams.get(Number(a.roster_id)),tb=teams.get(Number(b.roster_id));
      if(!ta||!tb){unmapped++;continue;}
      const scoreA=matchupScore(a),scoreB=matchupScore(b);
      if(!Number.isFinite(scoreA)||!Number.isFinite(scoreB))continue;
      games.push({season:Number(season),week:i+1,a:ta,b:tb,scoreA,scoreB});
    }
  }
  return {games,failed,unmapped};
}
async function loadHeadToHead(league,nflState){
  const ids=state.config.leagueIds||{[String(state.config.season)]:state.config.leagueId};
  const results=await Promise.allSettled(Object.entries(ids).map(async ([season,id])=>fetchSeasonGames(season,id,nflState)));
  state.h2hGames=[];state.h2hWarnings=[];
  results.forEach((res,i)=>{
    const season=Object.keys(ids)[i];
    if(res.status==='fulfilled'){
      state.h2hGames.push(...res.value.games);
      if(res.value.failed)state.h2hWarnings.push(`${season}: ${res.value.failed} week(s) unavailable`);
      if(res.value.unmapped)state.h2hWarnings.push(`${season}: ${res.value.unmapped} matchup(s) have unmapped franchises`);
    }else{console.warn('H2H season error',season,res.reason);state.h2hWarnings.push(`${season} season could not be loaded`)}
  });
  state.h2hStatus=results.every(x=>x.status==='rejected')?'error':state.h2hWarnings.length?'partial':state.h2hGames.length?'ready':'empty';
  render();
}
function renderHeadToHead(roster){
  if(!roster)return '<div class="h2h-empty">Map this franchise to the correct Sleeper roster ID to show head-to-head records.</div>';
  const status=state.h2hStatus;
  if(status==='loading')return '<div class="h2h-empty">Loading head-to-head history…</div>';
  if(status==='error')return '<div class="h2h-empty">Head-to-head results are unavailable. Check Sleeper connections and league IDs.</div>';
  const selected=state.h2hSeason;
  const games=state.h2hGames.filter(g=>selected==='all'||String(g.season)===selected);
  const opponents=state.config.teams.filter(t=>t.id!==roster.teamId);
  const rows=opponents.map(t=>{
    const matches=games.filter(g=>(g.a===roster.teamId&&g.b===t.id)||(g.b===roster.teamId&&g.a===t.id));
    let w=0,l=0,ties=0,pf=0,pa=0;
    for(const g of matches){const us=g.a===roster.teamId?g.scoreA:g.scoreB,them=g.a===roster.teamId?g.scoreB:g.scoreA;pf+=us;pa+=them;if(us>them)w++;else if(us<them)l++;else ties++}
    return `<tr><td>${safe(t.name)}</td><td>${w}–${l}–${ties}</td><td>${matches.length}</td><td>${matches.length?fmt(pf):'—'}</td><td>${matches.length?fmt(pa):'—'}</td></tr>`;
  });
  const played=games.filter(g=>g.a===roster.teamId||g.b===roster.teamId).length;
  const options=['all',...Object.keys(state.config.leagueIds||{}).sort()].map(v=>`<option value="${safe(v)}" ${v===selected?'selected':''}>${v==='all'?'All-Time':v}</option>`).join('');
  const warning=state.h2hWarnings.length?`<p class="muted">Partial history: ${safe(state.h2hWarnings.join('; '))}. Update roster overrides if team names or owners changed.</p>`:'';
  return `<div class="h2h-heading"><div><div class="eyebrow">RIVALRY TRACKER · EST. 2025</div><h3>Head-to-head records</h3></div><label class="muted">Season <select id="h2hSeasonSelect" aria-label="Head-to-head season">${options}</select></label></div><p class="muted">${played} completed matchups · ${selected==='all'?'2025–present':selected}</p><div class="h2h-scroll"><table class="standings-table h2h-table"><thead><tr><th>Opponent</th><th>W–L–T</th><th>Games</th><th>PF</th><th>PA</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>${warning}<p class="muted h2h-note">Includes completed regular-season and postseason matchups. For historical franchises whose names or ownership changed, configure the roster mapping before relying on totals.</p>`;
}
function rebuildWeekOptions(){const ws=$('#weekSelect');const max=seasonWeeks(state.coverageSeason);ws.replaceChildren(new Option('All weeks','all'));for(let w=1;w<=max;w++)ws.add(new Option(`Week ${w}`,String(w)));if(state.week!=='all'&&Number(state.week)>max)state.week='all';ws.value=state.week;$('#coverageSeason').value=state.coverageSeason;}
// Responsive browser-only navigation: no installation or PWA features.
const mobilePrimaryViews=['home','standings','playoffs','teams'];
function updateMobileNavigation(){
 const active=mobilePrimaryViews.includes(state.view)?state.view:'more';
 $$('.mobile-tab[data-mobile-view]').forEach(button=>{
  const selected=button.dataset.mobileView===active;
  button.classList.toggle('is-current',selected);
  button.setAttribute('aria-current',selected?'page':'false');
 });
}
function mobileNavigate(view){
 if(!['home','standings','playoffs','teams','archive','scoring','transactions','players','drafts','constitution'].includes(view))return;
 state.view=view;state.article=null;
 if(!['home','teams','archive'].includes(view))state.team='all';
 const sheet=$('#mobileMoreSheet'),toggle=$('#mobileMoreButton');
 if(sheet)sheet.hidden=true;
 if(toggle)toggle.setAttribute('aria-expanded','false');
 change();pageTop();
}
function setupMobileNavigation(){
 const nav=$('#mobileBottomNav'),sheet=$('#mobileMoreSheet'),toggle=$('#mobileMoreButton');
 if(!nav||!sheet||!toggle)return;
 nav.addEventListener('click',e=>{
  const target=e.target.closest('[data-mobile-view]');
  if(!target)return;
  const view=target.dataset.mobileView;
  if(view==='more'){
   const open=sheet.hidden;
   sheet.hidden=!open;toggle.setAttribute('aria-expanded',String(open));
   if(open)sheet.querySelector('[data-mobile-dismiss]')?.focus();
  }else mobileNavigate(view);
 });
 sheet.addEventListener('click',e=>{
  if(e.target===sheet||e.target.closest('[data-mobile-dismiss]')){
   sheet.hidden=true;toggle.setAttribute('aria-expanded','false');toggle.focus();return;
  }
  const target=e.target.closest('[data-mobile-destination]');
  if(target)mobileNavigate(target.dataset.mobileDestination);
 });
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!sheet.hidden){sheet.hidden=true;toggle.setAttribute('aria-expanded','false');toggle.focus()}
 });
 updateMobileNavigation();
}
function setupSelectors(){
 const ts=$('#teamSelect'),ws=$('#weekSelect'),picker=$('#teamLogoPicker');
 for(const t of state.config.teams)ts.add(new Option(t.name,t.id));
 if(picker){
  const all=document.createElement('button');all.type='button';all.className='team-choice team-choice-all';all.dataset.teamChoice='all';all.textContent='All';all.title='All Teams';picker.appendChild(all);
  for(const t of state.config.teams){
   const btn=document.createElement('button');btn.type='button';btn.className='team-choice';btn.dataset.teamChoice=t.id;btn.title=t.name;btn.setAttribute('aria-label',`Select ${t.name}`);
   const img=document.createElement('img');img.src=teamLogoSrc(t.id);img.alt='';img.loading='lazy';btn.appendChild(img);picker.appendChild(btn);
  }
  picker.addEventListener('click',event=>{const btn=event.target.closest('button[data-team-choice]');if(!btn)return;state.team=btn.dataset.teamChoice;state.article=null;change();pageTop();});
 }
 rebuildWeekOptions();
 ts.addEventListener('change',e=>{state.team=e.target.value;state.article=null;change();pageTop()});
 $('#coverageSeason').addEventListener('change',e=>{state.coverageSeason=e.target.value;state.week='all';state.article=null;rebuildWeekOptions();change()});
 ws.addEventListener('change',e=>{state.week=e.target.value;state.article=null;change();pageTop()});
 $('#resetFilters').addEventListener('click',()=>{state.team='all';state.week='all';state.type='all';state.coverageSeason=String(state.config.season);state.article=null;rebuildWeekOptions();change()});
 $$('[data-view]').forEach(b=>b.onclick=()=>{state.view=b.dataset.view;state.article=null;if(!['teams','archive','home'].includes(state.view))state.team='all';change()});
 $$('[data-go]').forEach(b=>b.onclick=()=>{state.view=b.dataset.go;state.article=null;if(!['teams','archive','home'].includes(state.view))state.team='all';change()});
 $$('[data-type]').forEach(b=>b.onclick=()=>{state.type=b.dataset.type;change()});
 setupTransactionControls();setupPlayerControls();
 const standingsPicker=$('#standingsSeason');if(standingsPicker)standingsPicker.addEventListener('change',e=>{state.standingsSeason=e.target.value;render()});$('#scoringSeason').onchange=e=>{state.scoringSeason=e.target.value;renderScoring()};
 $('#backToArchive').onclick=()=>{state.view='archive';state.article=null;change()};
 window.addEventListener('popstate',()=>{urlState();rebuildWeekOptions();render();pageTop()});
}
function articleMatches(a){const teamMatch=state.team==='all'||a.teams?.includes('all')||a.teams?.includes(state.team);return teamMatch&&String(a.season)===state.coverageSeason&&(state.week==='all'||String(a.week)===state.week)&&(state.type==='all'||a.type===state.type);}
function sortedStories(){return state.stories.filter(articleMatches).sort((a,b)=>b.season-a.season||b.week-a.week||String(b.date).localeCompare(String(a.date)))}
function leagueEditorialThumbnail(a){
 const themes={
  '7-recap':'Contenders & pretenders',
  '8-recap':'Unbeaten leader',
  '8-preview':'First place on the line',
  '9-recap':'One perfect record',
  '10-recap':'Escape & heartbreak',
  '10-preview':'The pressure builds',
  '11-recap':'Rivalry week results',
  '11-preview':'The byepocalypse',
  '12-recap':'Perfect season ends',
  '12-preview':'Thanksgiving rivalries',
  '13-recap':'The penultimate twist',
  '13-preview':'Two weeks to decide',
  '14-recap':'Playoff field set',
  '14-preview':'Playoff decision day',
  '15-recap':'Quarterfinal results',
  '15-preview':'Playoff quarterfinals',
  '16-recap':'Semifinal results',
  '16-preview':'Christmas semifinals',
  '17-preview':'Championship weekend'
 };
 const preview=a.type==='preview',type=preview?'PREVIEW':'RECAP';
 const title=(String(a.season)==='2026'?themes[a.week+'-'+a.type]:null)||(preview?'Matchup watch':'League roundup');
 // Use the complete, unfiltered same-week coverage to pick the participating franchise marks.
 const participating=new Set(state.stories.filter(x=>String(x.season)===String(a.season)&&Number(x.week)===Number(a.week)&&x.type===a.type).flatMap(articleTeamIds));
 const ids=state.config.teams.map(t=>t.id).filter(id=>!participating.size||participating.has(id)).slice(0,10);
 const columns=Math.max(2,Math.min(5,Math.ceil(ids.length/2)));
 return '<div class="league-editorial-thumb '+(preview?'league-editorial-preview':'league-editorial-recap')+'">'+
  '<div class="league-editorial-copy"><span class="league-editorial-kicker">WEEK '+safe(a.week)+' · '+type+'</span>'+
  '<span class="league-editorial-title">'+safe(title)+'</span></div>'+
  '<div class="league-editorial-logos league-editorial-cols-'+columns+'">'+ids.map(id=>
    '<img class="league-editorial-logo" src="'+safe(teamLogoSrc(id))+'" alt="" width="24" height="24" loading="lazy">').join('')+'</div></div>';
}
function storyCard(a){const art=document.createElement('article');art.className='story';const ids=articleTeamIds(a);const editorial=!ids.length&&a.teams?.includes('all')&&['recap','preview'].includes(a.type);const hero=ids.length?`<div class="story-logo-row">${ids.slice(0,2).map(id=>teamLogoMarkup(id,teamName(id),'story-logo')).join(ids.length===2?'<span class="story-versus">VS</span>':'')}</div>`:editorial?leagueEditorialThumbnail(a):`<div class="story-mark">${a.type==='preview'?'VS':a.type==='recap'?'W':'H'}</div>`;art.innerHTML=`<div class="story-image${editorial?' story-image-editorial':''}" aria-hidden="true">${hero}</div><div class="story-body"><span class="tag">${safe(a.type)} · ${safe(a.season)} · WEEK ${safe(a.week)}</span><h3>${safe(a.title)}</h3><p>${safe(a.summary)}</p><button type="button">Read story →</button></div>`;art.querySelector('button').onclick=()=>{state.article=a.id;state.view='article';change()};return art;}
function renderStories(el,stories){el.replaceChildren();if(!stories.length){el.innerHTML='<div class="empty">No coverage matches these filters yet. Upload a recap or preview Markdown file to the articles folder.</div>';return}stories.forEach(a=>el.appendChild(storyCard(a)))}
// Rank movement is shown only when the displayed ranking matches a saved
// completed-week snapshot. Historical comparisons are never inferred from live totals.
function rankMoveMarkup(teamId,rank,season,kind){
 const history=rankHistory.seasons?.[String(season)]?.weeks||{};
 const weeks=Object.keys(history).map(Number).filter(Number.isInteger).sort((a,b)=>b-a);
 const currentWeek=weeks[0];
 const latest=history[currentWeek];
 // A matching rank alone does not prove the live table is from that week.
 // Withhold movement if the current season has advanced past the saved snapshot.
 const scoring=state.scoring?.[String(season)];
 const currentExport=state.playerFiles?.[String(season)];
 const correctWeek=Number(scoring?.upto)===currentWeek && !scoring.failed && !scoring.unmapped &&
  (kind!=='power'||Number(currentExport?.weeks)===currentWeek);
 if(!correctWeek||!teamId||!latest||Number(latest[kind]?.[teamId])!==Number(rank))return '<span class="rank-move rank-move-na" title="Weekly movement unavailable or awaiting snapshot">N/A</span>';
 const previous=history[currentWeek-1];
 if(!previous||!Number.isInteger(Number(previous[kind]?.[teamId]))||!previous[kind]?.[teamId])return '<span class="rank-move rank-move-na" title="Previous weekly snapshot unavailable">N/A</span>';
 const change=Number(previous[kind][teamId])-Number(rank);
 if(!change)return '<span class="rank-move rank-move-flat" title="Unchanged from previous week">—</span>';
 const up=change>0;
 return `<span class="rank-move ${up?'rank-move-up':'rank-move-down'}" title="${up?'Up':'Down'} ${Math.abs(change)} place${Math.abs(change)===1?'':'s'} since week ${currentWeek-1}" aria-label="${up?'Up':'Down'} ${Math.abs(change)} places">${up?'▲':'▼'}${Math.abs(change)}</span>`;
}
function rankCell(rank,teamId,season,kind){
 return `<span class="rank-with-movement"><strong>${safe(rank)}</strong>${rankMoveMarkup(teamId,rank,season,kind)}</span>`;
}
async function loadRankHistory(){
 try{const res=await fetch('data/rank-history.json',{cache:'no-store'});if(!res.ok)throw Error('Rank history not published');
 const data=await res.json();if(data?.schema!==1||typeof data.seasons!=='object')throw Error('Unrecognized rank history');
 rankHistory.seasons=data.seasons;renderTable($('#fullStandings'));renderPowerAndTools();
 }catch(err){console.info('Historical rank movement unavailable:',err.message)}
}
// Postseason indicators are deliberately conservative. A marker appears only when
// qualification is mathematically unavoidable even with unfavorable results/tiebreaks.
// HUSCFFL regular season ends Week 14; seeds 1-2 receive first-round byes.
function postseasonStatuses(){
 // Standings position and clinch status are separate concepts. Only prove a
 // clinch when every remaining possible regular-season outcome preserves it.
 // Teams may have unequal games played during a live week, so use each team's
 // own remaining-game count rather than hiding all markers midweek.
 const rows=state.standings;
 const out=new Map();
 if(!state.live||rows.length!==10||rows.some(r=>!r.teamId||![r.wins,r.losses,r.ties].every(v=>Number.isInteger(Number(v))&&Number(v)>=0)))return out;
 if(new Set(rows.map(r=>r.teamId)).size!==10)return out;
 const regularSeasonGames=14;
 const bounds=rows.map(r=>{
  const played=Number(r.wins)+Number(r.losses)+Number(r.ties);
  return {id:r.teamId,played,low:Number(r.wins)+Number(r.ties)/2,high:Number(r.wins)+Number(r.ties)/2+regularSeasonGames-played};
 });
 if(bounds.some(r=>r.played>regularSeasonGames))return out;
 // Sleeper's official ordered table is authoritative after the regular season.
 if(bounds.every(r=>r.played===regularSeasonGames)){
  rows.forEach((r,i)=>out.set(r.teamId,i<2?'bye':i<6?'playoffs':'toilet'));
  return out;
 }
 for(const team of bounds){
  const other=bounds.filter(r=>r.id!==team.id);
  // Ties at the boundary count against the franchise unless all relevant
  // tiebreak information is available; never mark an unproven clinch.
  const couldFinishAhead=other.filter(r=>r.high>=team.low).length;
  const guaranteedAhead=other.filter(r=>r.low>team.high).length;
  if(couldFinishAhead<=1)out.set(team.id,'bye');
  else if(couldFinishAhead<=5)out.set(team.id,'playoffs');
  else if(guaranteedAhead>=6)out.set(team.id,'toilet');
 }
 return out;
}
function postseasonBadge(teamId){
 const status=postseasonStatuses().get(teamId);
 if(!status)return '';
 const labels={bye:'Clinched Bye',playoffs:'Clinched Playoffs',toilet:'Clinched Toilet Bowl'};
 const symbols={bye:'◆',playoffs:'✓',toilet:'◆'};
 return `<span class="postseason-badge postseason-${status}" title="${labels[status]} · mathematically secured" aria-label="${labels[status]}">${symbols[status]} ${labels[status]}</span>`;
}
function postseasonZone(teamId){
 const index=state.standings.findIndex(r=>r.teamId===teamId);
 return index<0?'':index<6?'postseason-zone-playoff':'postseason-zone-toilet';
}
function renderTable(el,limit=Infinity,season=state.standingsSeason){
 const raw=(season===String(state.config.season)?state.standings:state.historicalStandings[season]||[]).slice(0,limit);
 if(!raw.length){el.innerHTML='<p class="muted">Standings will appear when Sleeper data becomes available.</p>';return}
 const scope=el.id==='homeStandings'?'home':'full',sort=standingsSort[scope];
 const rows=raw.map((r,i)=>({...r,officialRank:i+1}));
 const key=sort.key,dir=sort.direction==='asc'?1:-1;
 rows.sort((a,b)=>{let cmp=key==='name'?teamName(a.teamId||'').localeCompare(teamName(b.teamId||'')):key==='rank'?a.officialRank-b.officialRank:Number(a[key]??0)-Number(b[key]??0);return cmp*dir || a.officialRank-b.officialRank});
 const table=document.createElement('table');table.className='standings-table';table.setAttribute('aria-label',season+' standings including maximum potential points');
 const headers=[['rank','Rank'],['name','Team'],['wins','W'],['losses','L'],['pf','PF'],['pa','PA'],['maxpf','Max PF']];
 const thead=document.createElement('thead'),headerRow=document.createElement('tr');
 for(const [k,label] of headers){const th=document.createElement('th');if(['rank','name','pf','pa','maxpf'].includes(k)){const button=document.createElement('button');button.type='button';button.className='sort-header';button.textContent=label+(sort.key===k?(sort.direction==='asc'?' ▲':' ▼'):' ↕');button.setAttribute('aria-label',`Sort by ${label}`);th.setAttribute('aria-sort',sort.key===k?(sort.direction==='asc'?'ascending':'descending'):'none');button.onclick=()=>{if(sort.key===k)sort.direction=sort.direction==='asc'?'desc':'asc';else{sort.key=k;sort.direction=['pf','pa','maxpf'].includes(k)?'desc':'asc'}renderTable(el,limit,season)};th.appendChild(button)}else th.textContent=label;headerRow.appendChild(th)}thead.appendChild(headerRow);table.appendChild(thead);
 const tbody=document.createElement('tbody');
 rows.forEach(r=>{const tr=document.createElement('tr');const label=r.teamId?teamName(r.teamId):r.displayName;const current=season===String(state.config.season);if(current){tr.classList.add(postseasonZone(r.teamId));if(sort.key==='rank'&&sort.direction==='asc'&&r.officialRank===7)tr.classList.add('postseason-cutoff')}tr.innerHTML=`<td>${rankCell(r.officialRank,r.teamId,season,'standings')}</td><td><div class="team-cell">${r.teamId?teamLogoMarkup(r.teamId,label,'table-team-logo'):''}<button class="teamlink">${safe(label)}</button>${current?postseasonBadge(r.teamId):''}</div></td><td>${r.wins}</td><td>${r.losses}</td><td>${fmt(r.pf)}</td><td>${fmt(r.pa)}</td><td>${fmt(r.maxpf)}</td>`;tr.querySelector('.teamlink').onclick=()=>{if(r.teamId){state.team=r.teamId;state.view='teams';state.article=null;change();pageTop()}};tbody.appendChild(tr)});table.appendChild(tbody);el.replaceChildren(table)
}
function renderTeamPanel(){const el=$('#teamPanel');el.hidden=state.team==='all'||!['teams','home'].includes(state.view);if(el.hidden)return;const r=selectedRoster();const match=state.matchups.find(m=>Number(m.roster_id)===Number(r?.roster_id));const opponent=match&&state.matchups.find(m=>m.matchup_id===match.matchup_id&&m.roster_id!==match.roster_id);const oppRoster=opponent&&state.rosters.find(a=>a.roster_id===opponent.roster_id);const season=state.coverageSeason;const rosterRows=season===String(state.config.season)?state.standings:(state.historicalStandings[season]||[]);const s=rosterRows.find(a=>a.teamId===state.team);const record=s?`${s.wins}–${s.losses}${s.ties?'–'+s.ties:''}`:'—';const rank=s?rosterRows.indexOf(s)+1:'—';el.innerHTML=`<div class="eyebrow franchise-heading">FRANCHISE HEADQUARTERS</div><div class="team-hero">${teamLogoMarkup(state.team,teamName(state.team),'team-hero-logo')}<div><h2>${safe(teamName(state.team))}</h2><div class="muted">Season: ${safe(season)} · Use the Season and Week selectors above to explore history.</div><div class="muted">${r?`Manager: ${safe(r.managerName)}`:'Map this team to its Sleeper roster to show its stats.'}</div></div></div><div class="metrics"><div class="metric"><small>Record</small><b>${record}</b></div><div class="metric"><small>League rank</small><b>${rank}${rank==='—'?'':' / '+rosterRows.length}</b></div><div class="metric"><small>Power rank</small><b id="teamPowerRank">—</b><small id="teamPowerMovement"></small></div>${season===String(state.config.season)&&postseasonStatuses().has(state.team)?`<div class="metric postseason-metric"><small>Postseason</small>${postseasonBadge(state.team)}</div>`:''}<div class="metric"><small>Points for</small><b>${s?fmt(s.pf):'—'}</b></div><div class="metric"><small>Points against</small><b>${s?fmt(s.pa):'—'}</b></div><div class="metric"><small>Max PF</small><b>${s?fmt(s.maxpf):'—'}</b></div></div><div class="team-details"><div class="detail"><strong>Current roster</strong>${r?`${r.players?.length||0} players on roster · ${r.starters?.length||0} starter slots`:'Live roster not matched'}<br><span class="muted">Roster/player details can be expanded in the next version.</span></div><div class="detail"><strong>Weekly matchup</strong>${oppRoster?`Vs. ${safe(oppRoster.teamId?teamName(oppRoster.teamId):oppRoster.displayName)} · ${fmt(Number(match.custom_points??match.points))} – ${fmt(Number(opponent.custom_points??opponent.points))}`:'Select a week to view a matchup, if available.'}</div></div><section class="h2h-section">${renderHeadToHead(r)}</section><section id="teamScoring" class="panel team-scoring"></section><section id="teamRankings" class="panel team-scoring"></section><section id="topPlayersPanel" class="panel team-scoring"></section><section class="team-transactions"><h3>Recent transactions</h3><div class="muted">2026 season · auto-updated</div>${renderTransactionCards('2026',state.team,5)}<p><button type="button" id="viewAllTeamTransactions" class="text-button">View All Transactions →</button></p></section><section id="teamRecentArticles" class="team-recent-articles panel"><div class="panel-head"><div><div class="eyebrow">FROM THE ARCHIVE</div><h3>Recent Articles</h3></div><button class="text-button" type="button" id="viewAllTeamArticles">View All Team Articles →</button></div><div id="teamRecentArticleList" class="stories"></div></section>`;const selector=el.querySelector("#h2hSeasonSelect");if(selector)selector.addEventListener("change",e=>{state.h2hSeason=e.target.value;render()});const allTx=$('#viewAllTeamTransactions');if(allTx)allTx.onclick=()=>{state.transactionTeam=state.team;state.view='transactions';change();window.scrollTo(0,0)};}
function renderTeamArticles(){
 const el=$('#teamRecentArticleList');if(!el||state.team==='all')return;
 const articles=state.stories.filter(a=>a.teams?.includes(state.team)||a.teams?.includes('all')).sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))||Number(b.season)-Number(a.season)||Number(b.week)-Number(a.week)).slice(0,3);
 renderStories(el,articles);
 const link=$('#viewAllTeamArticles');if(link)link.onclick=()=>{state.type='all';state.week='all';state.coverageSeason=String(state.config.season);state.view='archive';state.article=null;rebuildWeekOptions();change();window.scrollTo({top:0,behavior:'instant'})};
}
function renderTeams(){const el=$('#teamGrid');el.replaceChildren();state.config.teams.forEach(t=>{const r=state.rosters.find(r=>r.teamId===t.id);const b=document.createElement('button');b.className='team-tile';b.innerHTML=`${teamLogoMarkup(t.id,t.name,'team-tile-logo')}<h3>${safe(t.name)}</h3><p>${r?`${r.settings?.wins||0}–${r.settings?.losses||0} · ${safe(r.managerName)}`:'View franchise dashboard'} →</p>`;b.onclick=()=>{state.team=t.id;state.view='teams';state.article=null;change();pageTop()};el.appendChild(b)})}
function renderArticle(){const el=$('#articleBody');const a=state.stories.find(s=>s.id===state.article);if(!a){el.innerHTML='<h1>Article not found</h1><p>Check the link or return to coverage.</p>';return}const ids=articleTeamIds(a);const isMatchup=ids.length===2;const hero=isMatchup?`<section class="matchup-hero"><div class="matchup-team">${teamLogoMarkup(ids[0],teamName(ids[0]),'matchup-hero-logo')}<div class="matchup-team-name">${safe(teamName(ids[0]))}</div></div><div class="matchup-center"><div class="matchup-vs">VS</div><div class="matchup-meta">${safe(a.type)} · WEEK ${safe(a.week)}</div></div><div class="matchup-team">${teamLogoMarkup(ids[1],teamName(ids[1]),'matchup-hero-logo')}<div class="matchup-team-name">${safe(teamName(ids[1]))}</div></div></section>`:(ids.length?`<div class="article-logo-row">${ids.map(id=>`<div class="article-logo-chip">${teamLogoMarkup(id,teamName(id),'article-logo')}<span>${safe(teamName(id))}</span></div>`).join('')}</div>`:'');el.innerHTML=`<div class="eyebrow">${safe(a.type)} · SEASON ${safe(a.season)} · WEEK ${safe(a.week)}</div>${hero}<h1>${safe(a.title)}</h1><p class="lead">${safe(a.summary)}</p><div class="article-content">${a.bodyHtml || (a.paragraphs||[]).map(p=>`<p>${safe(p)}</p>`).join('')}</div>`;document.title=`${a.title} | HUSCFFL`}


/* v24.4 Postseason brackets: read-only Sleeper API; no modifications to editorial stories or statistics. */
const POSTSEASON_ROUNDS=[15,16,17]; // Championship W15–17, inverted Toilet Bowl W15–16
function bracketRosterTeam(rid){
 const n=Number(rid);
 if(!Number.isInteger(n)||n<=0)return null;
 return Object.entries(state.config?.rosterOverrides||{}).find(([,v])=>Number(v)===n)?.[0]||state.rosters.find(r=>Number(r.roster_id)===n)?.teamId||null;
}
function bracketSeeds(){
 if(state.standings.length===10){return state.standings.map((r,i)=>({id:r.teamId,rosterId:Number(r.roster_id),seed:i+1})).filter(r=>r.id)}
 return [];
}
function bracketRound(item){return Number(item?.r)||0}
function bracketSides(item){
 // Sleeper exposes both sides and optional source match references. Never invent team participants.
 return [item?.t1,item?.t2].map(x=>Number.isInteger(Number(x))&&Number(x)>0?Number(x):null);
}
function bracketSourceParticipant(source,byId){
 if(!source||typeof source!=='object')return null;
 const type=Object.keys(source).find(x=>x==='w'||x==='l');
 if(!type)return null;
 const previous=byId.get(Number(source[type]));
 return previous&&Number.isInteger(Number(previous[type]))&&Number(previous[type])>0?Number(previous[type]):null;
}
function bracketScorecard(item,kind){
 const round=bracketRound(item),week=14+round;
 const byId=new Map(postseasonLive.brackets[kind].map(m=>[Number(m.m),m]));
 const sides=bracketSides(item);
 const sources=[item.t1_from,item.t2_from];
 for(let i=0;i<2;i++)if(!sides[i])sides[i]=bracketSourceParticipant(sources[i],byId);
 const rows=postseasonLive.weeks[week]||[];
 const a=rows.find(x=>Number(x.roster_id)===sides[0]);
 const b=rows.find(x=>Number(x.roster_id)===sides[1]);
 const sameMatch=!!(a&&b&&a.matchup_id!=null&&a.matchup_id===b.matchup_id);
 const scoreOf=x=>{if(!x)return null;const p=Number(x.custom_points??x.points);return Number.isFinite(p)?p:null};
 // Scores are displayed only for the actual Sleeper pairing; missing opponent means no reliable score.
 let scores=sameMatch?[scoreOf(a),scoreOf(b)]:[null,null];
 // An unstarted pairing commonly appears as 0.00–0.00 in Sleeper. Display
 // em dashes unless there is a recorded result; real nonzero scores and
 // actual zero-point performances after a game begins remain visible.
 if(sameMatch&&scores[0]===0&&scores[1]===0&&!(Number(item.w)>0||Number(item.l)>0))scores=[null,null];
 let advanced=Number(item.w)||null;
 if(kind==='toilet'){
   // In the HUSCFFL Toilet Bowl the lower score advances toward the last-place final.
   // Only call an advancement when Sleeper has finalized a participant or scores are unequivocal.
   const lower=Number(item.l)||null;
   const decided=!!(Number(item.w)>0||Number(item.l)>0);
   // Sleeper may mark the high scorer as the 'loser' of a losers-bracket
   // placement matchup. The HUSCFFL inverted Toilet Bowl advances the
   // LOW scorer. Prioritize confirmed actual fantasy scores over w/l labels.
   if(decided&&sameMatch&&scores.every(v=>v!==null)&&scores[0]!==scores[1]){
     advanced=scores[0]<scores[1]?sides[0]:sides[1];
   }else{
     advanced=lower&&sides.includes(lower)?lower:null;
   }
 }
 if(advanced&&!sides.includes(advanced))advanced=null;
 return {week,sides,scores,advanced,confirmed:!!advanced};
}
function bracketSideMarkup(rid,score,advanced,kind){
 const tid=bracketRosterTeam(rid);
 const name=tid?teamName(tid):rid?'Roster '+rid:'To be decided';
 const seed=bracketSeeds().find(s=>s.rosterId===rid)?.seed;
 const active=!!(rid&&rid===advanced);
 return `<div class="bracket-side ${active?'bracket-side-advances':''} ${rid?'':'bracket-side-pending'}">${tid?teamLogoMarkup(tid,name,'bracket-team-logo'):'<span class="bracket-logo-placeholder" aria-hidden="true">?</span>'}<span class="bracket-team-name">${seed?'<small class="bracket-seed">#'+seed+'</small> ':''}${safe(name)}</span><strong class="bracket-score">${score!==null?fmt(score):'—'}</strong>${active?'<span class="bracket-advance" title="Advanced">✓</span>':''}</div>`;
}
// Sleeper's `p` is a placement code and does not consistently identify the
// inverted HUSCFFL Toilet Bowl final. The WEEK 16 last-place final is between
// the *losers* of the two Week 15 Toilet Bowl opening games. The winners play
// the seventh-place game. Never infer which is which from 'p' alone.
function bracketIsTitleFinal(item,kind){
 const round=bracketRound(item);
 if(kind!=='toilet')return round===3&&Number(item?.p)===1;
 if(round!==2)return false;
 const opening=(postseasonLive.brackets.toilet||[]).filter(x=>bracketRound(x)===1);
 const sides=bracketSides(item);
 // The commissioner-verified 2026 pairing takes precedence over unreliable
 // placement/source codes when both roster IDs are published.
 if(Number(state.config?.season)===2026&&sides.every(Boolean)){
  const overrides=state.config.rosterOverrides||{};
  const expected=[Number(overrides['tampa-bay-tyranny']),Number(overrides['dalla-dalla-dallas'])];
  if(expected.every(x=>Number.isInteger(x)&&x>0))return sides.every(x=>expected.includes(x));
 }
 const sources=[item.t1_from,item.t2_from].filter(Boolean);
 if(sources.length===2){
  // Both slots sourced from opening-round losers means last-place final.
  // Both sourced from winners means seventh-place match.
  if(sources.every(x=>x&&Object.prototype.hasOwnProperty.call(x,'l')))return true;
  if(sources.some(x=>x&&Object.prototype.hasOwnProperty.call(x,'w')))return false;
 }
 // If Sleeper already resolved Week 15, compare roster identities directly.
 const losers=opening.map(x=>Number(x.l)).filter(x=>Number.isInteger(x)&&x>0);
 const winners=opening.map(x=>Number(x.w)).filter(x=>Number.isInteger(x)&&x>0);
 if(sides.every(Boolean)&&losers.length===2&&new Set(losers).size===2){
  if(sides.every(x=>losers.includes(x)))return true;
  if(winners.length===2&&sides.every(x=>winners.includes(x)))return false;
 }
 return false;
}
function bracketMatchMarkup(item,kind){
 const match=bracketScorecard(item,kind);
 const isFinal=bracketIsTitleFinal(item,kind);
 const finalClass=isFinal?(kind==='toilet'?' bracket-match-toilet-final':' bracket-match-championship-final'):'';
 const finalEmoji=isFinal?(kind==='toilet'?'<span class="bracket-final-emoji" role="img" aria-label="Toilet Bowl final">💩</span>':'<span class="bracket-final-emoji" role="img" aria-label="Championship trophy">🏆</span>'):'';
 const round=bracketRound(item),place=Number(item?.p);
 const isSeventh=kind==='toilet'&&round===2&&!isFinal;
 // Sleeper placement metadata identifies the consolation matches. These must
 // never receive final-match styling, and absent metadata isn't guessed.
 const isThird=kind==='championship'&&round===3&&place===3&&!isFinal;
 const isFifth=kind==='championship'&&round===2&&place===5&&!isFinal;
 const caption=isFinal?(kind==='toilet'?'Toilet Bowl Final':'HUSCFFL Bowl Championship'):isThird?'3rd-Place Match':isFifth?'5th-Place Match':isSeventh?'7th-Place Match':match.confirmed?(kind==='toilet'?'Lower scorer advances':'Winner advances'):'Matchup pending';
 const placementName=isFinal?(kind==='toilet'?'Toilet Bowl Final':'HUSCFFL Bowl Championship'):isThird?'3rd-Place Match':isFifth?'5th-Place Match':isSeventh?'7th-Place Match':'';
 return `<article class="bracket-match${finalClass}" data-match-id="${safe(item.m)}" data-round="${round}" aria-label="Week ${match.week} matchup${placementName?' · '+placementName:''}">${bracketSideMarkup(match.sides[0],match.scores[0],match.advanced,kind)}${bracketSideMarkup(match.sides[1],match.scores[1],match.advanced,kind)}<div class="bracket-match-caption">${finalEmoji}${caption} · W${match.week}</div></article>`;
}
function bracketPreview(kind){
 const seeds=bracketSeeds().filter(x=>kind==='championship'?x.seed<=6:x.seed>=7);
 if(!seeds.length)return '<p class="muted">Awaiting finalized playoff seedings and Sleeper bracket matchups.</p>';
 return `<p class="muted">Awaiting published postseason pairings. Current league standings are shown as a provisional seeding preview; seeds may change until the regular season is final.</p><div class="bracket-seed-preview">${seeds.map(s=>`<div>${teamLogoMarkup(s.id,teamName(s.id),'bracket-team-logo')}<strong>#${s.seed}</strong><span>${safe(teamName(s.id))}</span>${kind==='championship'&&s.seed<=2?'<small>First-round bye if seed holds</small>':''}</div>`).join('')}</div>`;
}
function bracketCompetitionMarkup(kind,compact=false){
 const championship=kind==='championship';
 const title=championship?'Championship Playoffs':'Toilet Bowl';
 const note=championship?'Six teams · Weeks 15–17 · Top two seeds earn opening-round byes':'Four teams · Weeks 15–16 · Lower scorer advances toward last place';
 // The Sleeper losers_bracket may contain placement matchups beyond the Toilet Bowl final;
 // HUSCFFL's Toilet Bowl is two rounds only, ending in Week 16.
 const data=(postseasonLive.brackets[kind]||[]).filter(m=>bracketRound(m)>=1&&bracketRound(m)<=(championship?3:2));
 let content='';
 if(postseasonLive.status==='loading')content='<p class="muted">Checking Sleeper postseason brackets…</p>';
 else if(!data.length)content=bracketPreview(kind);
 else {
  const roundCount=championship?3:2;
  const headings=championship?['Wild Card','Semifinals','Championship']:['Opening Round','Last-Place Final'];
  const roundColumns=Array.from({length:roundCount},(_,index)=>{
    const r=index+1;
    const matches=data.filter(m=>bracketRound(m)===r);
    const cards=matches.length?matches.map(m=>bracketMatchMarkup(m,kind)).join(''):'<div class="bracket-awaiting">Awaiting bracket matchups</div>';
    return `<div class="bracket-tree-column" data-bracket-round="${r}"><div class="bracket-round-heading"><strong>Week ${14+r}</strong><small>${headings[index]}</small></div><div class="bracket-tree-matches">${cards}</div></div>`;
  }).join('');
  content=`<div class="bracket-tree-scroll" role="region" tabindex="0" aria-label="${safe(title)} tournament tree; scroll horizontally on smaller screens"><div class="bracket-tree bracket-tree-${kind}" data-bracket-kind="${kind}"><svg class="bracket-connectors" aria-hidden="true"></svg>${roundColumns}</div></div>`;
 }
 // Sleeper recorded advancement is authoritative; do not infer the final if the outcome is pending.
 const finalRound=championship?3:2;
 const final=data.find(x=>bracketIsTitleFinal(x,kind));
 const finalMatch=final?bracketScorecard(final,kind):null;
 // Sleeper's losers-bracket w/l fields describe bracket progression, NOT
 // the HUSCFFL inverted Toilet Bowl's actual last-place finisher. The lower
 // Week 16 FINAL score is 10th place; never announce a result before final.
 let rosterId=null;
 if(championship){
  if(final&&Number(final.w)>0)rosterId=Number(final.w);
 }else if(finalMatch&&finalMatch.confirmed&&finalMatch.sides.every(Boolean)
   &&finalMatch.scores.every(v=>v!==null&&Number.isFinite(v))
   &&finalMatch.scores[0]!==finalMatch.scores[1]){
  rosterId=finalMatch.sides[finalMatch.scores[0]<finalMatch.scores[1]?0:1];
 }
 const result=rosterId?bracketRosterTeam(rosterId):null;
 const banner=result&&!compact?`<div class="bracket-final-result"><span role="img" aria-label="${championship?'Championship trophy':'Toilet Bowl'}">${championship?'🏆':'💩'}</span> ${championship?'League Champion':'Last-Place Finisher'}: ${teamLogoMarkup(result,teamName(result),'bracket-team-logo')}<strong>${safe(teamName(result))}</strong></div>`:'';
 return `<section class="postseason-competition panel ${championship?'bracket-title':'bracket-toilet'}"><div class="bracket-competition-head"><div><div class="eyebrow">${championship?'THE ROAD TO THE TITLE':'THE ROAD TO THE TOILET BOWL'}</div><h3>${title}</h3><p class="muted">${note}</p></div><span class="bracket-count">${championship?'6 TEAMS':'4 TEAMS'}</span></div>${content}${banner}</section>`;
}
// Bracket feeds contain FUTURE rounds. Home should show the latest *started*
// week, not the largest bracket round number. Only published Sleeper scoring
// (or a recorded outcome) advances the preview. In the absence of results,
// the official NFL week is a fallback, never the furthest scheduled round.
function postseasonCurrentWeek(){
 const started=[];
 for(const week of POSTSEASON_ROUNDS){
  const rows=postseasonLive.weeks[week]||[];
  const realScore=rows.some(row=>{
   const raw=row.custom_points??row.points;
   return raw!=null&&Number.isFinite(Number(raw))&&Number(raw)!==0;
  });
  const decided=['championship','toilet'].some(kind=>(postseasonLive.brackets[kind]||[]).some(m=>14+bracketRound(m)===week&&(Number(m.w)>0||Number(m.l)>0)));
  if(realScore||decided)started.push(week);
 }
 if(started.length)return Math.max(...started);
 const official=Number(postseasonLive.nflWeek);
 if(Number.isInteger(official)&&official>=15&&official<=17)return official;
 return 15;
}
function postseasonHomeSummary(kind){
 const championship=kind==='championship',label=championship?'Championship Playoffs':'Toilet Bowl';
 const max=championship?3:2;
 const current=Math.min(postseasonCurrentWeek(),championship?17:16);
 const data=(postseasonLive.brackets[kind]||[]).filter(m=>bracketRound(m)>=1&&bracketRound(m)<=max);
 const matches=data.filter(x=>14+bracketRound(x)===current).sort((a,b)=>Number(bracketIsTitleFinal(b,kind))-Number(bracketIsTitleFinal(a,kind)));
 const seeding=bracketSeeds().filter(x=>championship?x.seed<=6:x.seed>=7);
 const body=postseasonLive.status==='loading'?'<p class="muted">Loading Sleeper bracket…</p>':matches.length
   ?`<div class="postseason-home-matches">${matches.slice(0,2).map(m=>bracketMatchMarkup(m,kind)).join('')}</div>`
   :`<p class="muted">${seeding.length?seeding.map(s=>'#'+s.seed+' '+safe(teamName(s.id))).join(' · '):'Waiting for official playoff seeding.'}</p>`;
 return `<section class="postseason-home-summary ${championship?'postseason-home-championship':'postseason-home-toilet'}"><div class="eyebrow">WEEK ${current} · ${championship?'CHAMPIONSHIP PLAYOFFS':'TOILET BOWL'}</div><h4>${label}</h4>${body}</section>`;
}
let bracketResizeQueued=false;
if(typeof window!=='undefined')window.addEventListener('resize',()=>{if(bracketResizeQueued)return;bracketResizeQueued=true;requestAnimationFrame(()=>{bracketResizeQueued=false;drawBracketConnectors()})});
function drawBracketConnectors(){
 // Only draw the path that leads to the title or last-place final. Placement
 // games (5th/3rd/7th) stand alone, without misleading connectors.
 $$('.bracket-tree').forEach(tree=>{
  const svg=tree.querySelector('.bracket-connectors');if(!svg)return;
  const kind=tree.dataset.bracketKind;
  const data=(postseasonLive.brackets[kind]||[]).filter(m=>bracketRound(m)<=(kind==='toilet'?2:3));
  const byId=new Map(data.map(m=>[Number(m.m),m]));
  const nodes=new Map([...tree.querySelectorAll('.bracket-match[data-match-id]')].map(el=>[Number(el.dataset.matchId),el]));
  const bounds=tree.getBoundingClientRect();
  const width=tree.scrollWidth,height=tree.scrollHeight;
  svg.setAttribute('viewBox',`0 0 ${width} ${height}`);
  svg.setAttribute('width',width);svg.setAttribute('height',height);
  const midpoint=(el,side)=>{const r=el.getBoundingClientRect();return {x:(side==='out'?r.right:r.left)-bounds.left,y:r.top+r.height/2-bounds.top}};
  const isPlacement=(m)=>kind==='toilet'?bracketRound(m)===2&&!bracketIsTitleFinal(m,'toilet'):
   (bracketRound(m)===2&&Number(m.p)===5)||(bracketRound(m)===3&&Number(m.p)===3);
  const paths=[];
  const addPath=(source,target)=>{
   if(!source||!target||source===target)return;
   const a=midpoint(source,'out'),b=midpoint(target,'in');
   if(b.x<=a.x+8)return;
   const elbow=(a.x+b.x)/2;
   const delta=b.y-a.y;
   // Rounded orthogonal corners, dynamically sized for narrow/mobile gaps.
   const radius=Math.min(11,(b.x-a.x)/5,Math.abs(delta)/3);
   if(radius<0.8){paths.push(`M ${a.x.toFixed(1)} ${a.y.toFixed(1)} H ${b.x.toFixed(1)}`);return}
   const dir=delta>0?1:-1;
   const r=radius.toFixed(1),ey=elbow.toFixed(1),sx=a.x.toFixed(1),sy=a.y.toFixed(1),ty=b.y.toFixed(1),tx=b.x.toFixed(1);
   const first=(elbow-radius).toFixed(1),middleStart=(a.y+dir*radius).toFixed(1),middleEnd=(b.y-dir*radius).toFixed(1),last=(elbow+radius).toFixed(1);
   paths.push(`M ${sx} ${sy} H ${first} Q ${ey} ${sy} ${ey} ${middleStart} V ${middleEnd} Q ${ey} ${ty} ${last} ${ty} H ${tx}`);
  };
  if(kind==='toilet'){
   const final=data.find(m=>bracketIsTitleFinal(m,'toilet'));
   const target=final?nodes.get(Number(final.m)):null;
   if(target){
    const opening=data.filter(m=>bracketRound(m)===1);
    const sides=bracketSides(final),refs=[final.t1_from,final.t2_from].filter(Boolean);
    const feeders=opening.filter(m=>refs.some(ref=>[Number(ref.w),Number(ref.l)].includes(Number(m.m)))||bracketSides(m).some(rid=>rid&&sides.includes(rid)));
    for(const m of feeders)addPath(nodes.get(Number(m.m)),target);
   }
  }else{
   for(const m of data){
    if(isPlacement(m)||bracketRound(m)<2)continue;
    const target=nodes.get(Number(m.m));if(!target)continue;
    const refs=[m.t1_from,m.t2_from].filter(x=>x&&typeof x==='object');
    const sourceIds=new Set();
    for(const ref of refs){const key=Object.keys(ref).find(k=>k==='w'||k==='l');if(key)sourceIds.add(Number(ref[key]))}
    if(!refs.length){
     for(const p of data.filter(p=>bracketRound(p)===bracketRound(m)-1)){
      if(Number(p.w)>0&&bracketSides(m).includes(Number(p.w)))sourceIds.add(Number(p.m));
     }
    }
    for(const id of sourceIds){const prior=byId.get(id);if(prior&&!isPlacement(prior))addPath(nodes.get(id),target)}
   }
   // Fallback only for a title game with no published source references.
   if(!paths.length){
    const final=data.find(m=>bracketIsTitleFinal(m,'championship'));
    if(final){const target=nodes.get(Number(final.m));for(const m of data.filter(x=>bracketRound(x)===2&&!isPlacement(x)))addPath(nodes.get(Number(m.m)),target)}
   }
  }
  svg.innerHTML=paths.map(d=>`<path d="${d}" />`).join('');
 });
}
function renderPostseasonBrackets(){
 const full=$('#playoffsPostseason'),home=$('#homePostseason');
 if(full)full.innerHTML=bracketCompetitionMarkup('championship')+bracketCompetitionMarkup('toilet')+`<p class="postseason-source muted">Sleeper postseason brackets and matchup scores · Championship Weeks 15–17 · Toilet Bowl Weeks 15–16. ${postseasonLive.lastChecked?'Last checked '+safe(new Date(postseasonLive.lastChecked).toLocaleString())+'. ':''} Unresolved participants and scores are not invented.${postseasonLive.errors.length?' Some Sleeper data could not be fetched; refresh to retry.':''} <button type="button" id="refreshPostseason" class="text-button">Refresh brackets ↻</button></p>`;
 if(home)home.innerHTML='<div class="postseason-home-grid">'+postseasonHomeSummary('championship')+postseasonHomeSummary('toilet')+'</div>';
 const refresh=$('#refreshPostseason'),refreshTop=$('#playoffsRefreshTop');
 if(refresh)refresh.onclick=()=>loadPostseasonBrackets(true);
 if(refreshTop)refreshTop.onclick=()=>loadPostseasonBrackets(true);
 const open=$('#homeBracketLink');if(open)open.onclick=()=>{state.view='playoffs';change();pageTop()};
 if(full&&!full.closest('[hidden]'))drawBracketConnectors();
}
async function loadPostseasonBrackets(force=false){
 if(!state.config||postseasonLive.refreshing)return;
 postseasonLive.refreshing=true;
 try{
  const base=`https://api.sleeper.app/v1/league/${encodeURIComponent(state.config.leagueId)}`;
  const get=async path=>{const res=await fetch(base+path,{cache:'no-store'});if(!res.ok)throw Error(`${path}: HTTP ${res.status}`);return res.json()};
  const paths=['/winners_bracket','/losers_bracket',...POSTSEASON_ROUNDS.map(n=>'/matchups/'+n)];
  const results=await Promise.allSettled([...paths.map(get),fetch('https://api.sleeper.app/v1/state/nfl',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('NFL state '+r.status);return r.json()})]);
  const errors=[];
  results.forEach((result,i)=>{
   if(i===paths.length){
    if(result.status==='fulfilled'&&Number(result.value?.season)===Number(state.config.season))postseasonLive.nflWeek=Number(result.value?.week)||null;
    return; // NFL state is supplemental; failure must not erase valid bracket results.
   }
   if(result.status==='rejected'){errors.push(paths[i]);return}
   if(!Array.isArray(result.value)){errors.push(paths[i]);return}
   if(i===0)postseasonLive.brackets.championship=result.value;
   else if(i===1)postseasonLive.brackets.toilet=result.value;
   else postseasonLive.weeks[POSTSEASON_ROUNDS[i-2]]=result.value;
  });
  postseasonLive.errors=errors;
  postseasonLive.status=errors.length===paths.length?'error':'ready';
  postseasonLive.lastChecked=Date.now();
 }catch(err){postseasonLive.status='error';postseasonLive.errors=[String(err)]}
 finally{postseasonLive.refreshing=false;renderPostseasonBrackets()}
}

function render(){if(!state.config)return;if(state.view!=='drafts'&&$('#draftPlayerDialog')?.open)$('#draftPlayerDialog').close();document.title='HUSCFFL | League Headquarters';$('#teamSelect').value=state.team;
 $$('[data-team-choice]').forEach(btn=>{const active=btn.dataset.teamChoice===state.team;btn.classList.toggle('is-selected',active);btn.setAttribute('aria-pressed',String(active));});
 $('#weekSelect').value=state.week;renderTeamPanel();renderTeamScoring();renderTeamRankings();renderTeamArticles();renderScoring();renderTopPlayers();renderPlayerDatabase();setupTeamTabs();renderPowerAndTools();let stories=sortedStories();renderStories($('#featuredStories'),stories.slice(0,6));renderStories($('#archiveStories'),stories);$('#storyCount').textContent=`${stories.length} ${stories.length===1?'story':'stories'}`;renderTable($('#homeStandings'),10,String(state.config.season));renderTable($('#fullStandings'));const standingsPicker=$('#standingsSeason');if(standingsPicker)standingsPicker.value=state.standingsSeason;const toolbar=$('.toolbar');if(toolbar)toolbar.hidden=!['home','archive','teams'].includes(state.view);const leagueSummary=$('.home-league-grid');if(leagueSummary)leagueSummary.hidden=state.team!=='all';renderTeams();$$('[data-type]').forEach(b=>b.classList.toggle('on',b.dataset.type===state.type));$$('.view').forEach(v=>v.hidden=v.id!==`${state.view}View`);$$('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===state.view));updateMobileNavigation();if(state.view==='article')renderArticle();if(state.view==='drafts')renderDraftRecaps();renderTransactions();renderPostseasonBrackets();}

/* Completed historical draft recaps. The archive is a verified snapshot of Sleeper picks. */
const draftArchive={status:'idle',drafts:[],renderedId:null,error:''};
const draftSelection={year:'',team:'all',round:'all',query:'',page:0};
const DRAFT_POSITIONS=['QB','RB','WR','TE','DL','LB','DB'];
const DRAFT_OFFENSE=new Set(['QB','RB','WR','TE']);
const DRAFT_PAGE_SIZE=30;
/* Draft player ranks use the full current-season export, not Players-tab filters. */
let draftRankCache={file:null,ranks:new Map()};
let draftOpenPlayer=null;
function draftSeasonRanks(){
 const year=String(state.config.season),file=state.playerFiles?.[year];
 if(!file?.players||!Number.isInteger(Number(file.weeks))||Number(file.weeks)<1)return {year,weeks:0,ranks:new Map(),status:file?.error?'error':'loading'};
 if(draftRankCache.file===file)return draftRankCache;
 const weeks=Math.min(Number(file.weeks),seasonWeeks(year)),groups=new Map(),ranks=new Map();
 for(const [id,p] of Object.entries(file.players)){
  const pos=normalizePlayerPosition(p.position);if(!pos)continue;
  let points=0,gp=0;
  for(let w=1;w<=weeks;w++){const entry=p.weeks?.[w];if(entry){const n=Number(entry.points||0);if(Number.isFinite(n))points+=n;if(entry.played)gp++}}
  if(!groups.has(pos))groups.set(pos,[]);groups.get(pos).push({id,pos,points,gp,name:p.name||id});
 }
 for(const list of groups.values()){
  list.sort((a,b)=>b.points-a.points||a.name.localeCompare(b.name));
  let prev=null,rank=0;list.forEach((p,i)=>{if(prev===null||Math.abs(p.points-prev)>0.00001)rank=i+1;prev=p.points;ranks.set(p.id,{...p,rank})});
 }
 return draftRankCache={file,year,weeks,ranks,status:'ready'};
}
function draftRankMarkup(p){
 const scoring=draftSeasonRanks(),r=scoring.ranks.get(String(p.playerId));
 return r?'<span class="draft-current-rank" title="'+safe(scoring.year+' total fantasy points through Week '+scoring.weeks)+'">'+safe(r.pos+r.rank)+'</span>':'<span class="draft-rank-missing" title="'+safe(scoring.status==='ready'?'No current-season scoring record':scoring.status==='error'?'Scoring data unavailable':'Loading scoring data')+'">—</span>';
}
function draftPlayerButton(p,cls='draft-player-link'){
 return '<button type="button" class="'+safe(cls)+'" data-draft-player="'+safe(p.playerId)+'" aria-label="'+safe('View '+p.name+' player history')+'">'+safe(p.name)+'</button>';
}
function draftCurrentOwner(pid){
 const year=String(state.config.season),diag=state.playerOwnershipDiagnostics?.[year],map=state.playerRosterMap?.[year];
 if(!diag||!map)return {known:false,teamId:null,label:state.draftOwnershipErrors?.[year]?'Current roster unavailable':'Current roster not yet verified'};
 const own=map[String(pid)];
 if(own)return {known:true,teamId:own.teamId||null,label:own.teamId?teamName(own.teamId):own.label,status:own.status||'Rostered'};
 if(diag.missingRosters?.length||diag.rosters!==state.config.teams.length)return {known:false,teamId:null,label:'Current ownership not fully verified'};
 return {known:true,teamId:null,label:'Free agent',status:'Available'};
}
function draftPlayerJourney(d,p){
 const pid=String(p.playerId),draftStart=Number(d.startedAt)||new Date(d.completedDate+'T00:00:00-04:00').getTime(),events=[];
 let inferred=p.team,uncertain=false,lastUnknown=false;
 const tx=(state.transactions||[]).filter(t=>t.status==='complete'&&Number(t._season)>=Number(d.season)&&(Object.hasOwn(t.adds||{},pid)||Object.hasOwn(t.drops||{},pid)))
 .sort((a,b)=>(a.status_updated||a.created||0)-(b.status_updated||b.created||0));
 for(const t of tx){
  const ms=t.status_updated||t.created||0;
  // Sleeper pick records have no individual pick timestamps. Include moves from the draft's start.
  if(ms&&ms<draftStart)continue;
  const add=Object.hasOwn(t.adds||{},pid),drop=Object.hasOwn(t.drops||{},pid);
  const mapping=state.transactionMappings?.[String(t._season)]||{};
  const from=drop?mapping[String(t.drops[pid])]||null:null,to=add?mapping[String(t.adds[pid])]||null:null;
  const fromLabel=drop?(from?teamName(from):'Unmapped roster '+t.drops[pid]):'';
  const toLabel=add?(to?teamName(to):'Unmapped roster '+t.adds[pid]):'';
  const kind=t.type==='trade'?'Trade':add?(t.type==='waiver'?'Waiver claim':t.type==='free_agent'?'Free-agent signing':'Roster addition'):'Released';
  if(drop&&(!from||(!lastUnknown&&inferred!==from)))uncertain=true;
  if(add&&!drop&&t.type==='trade')uncertain=true;
  if(add&&!drop&&inferred!==null&&!lastUnknown)uncertain=true;
  if(add&&!to)uncertain=true;
  events.push({kind,ms,season:t._season,week:t._week,from,to,fromLabel,toLabel,add,drop,bid:t.type==='waiver'?t.settings?.waiver_bid:null});
  inferred=add?to:null;lastUnknown=add&&!to;
 }
 const owner=draftCurrentOwner(pid);
 const complete=state.transactionStatus==='ready'&&!state.transactionError;
 if(owner.known&&(!owner.teamId&&owner.status!=='Available'||owner.teamId!==inferred))uncertain=true;
 return {owner,events,complete,uncertain};
}
function draftJourneyMarkup(d,p){
 const j=draftPlayerJourney(d,p),s=draftSeasonRanks(),r=s.ranks.get(String(p.playerId)),from=draftLogo(p.team);
 const owner=j.owner;
 const timeline=['<li><div class="draft-timeline-date">'+safe(d.startedAt?new Date(d.startedAt).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'America/New_York'})+' – '+draftDate(d.completedDate):draftDate(d.completedDate))+'</div><div class="draft-timeline-event"><strong>Drafted · '+safe(draftPickLabel(p))+'</strong><div class="draft-timeline-team">'+from+'<span>'+safe(teamName(p.team))+'</span></div>'+(p.team!==p.originalTeam?'<small>Original pick: '+safe(teamName(p.originalTeam))+'</small>':'')+'</div></li>'];
 for(const e of j.events){
  const date=e.ms?new Date(e.ms).toLocaleDateString('en-US',{year:'numeric',month:'short',day:'numeric'}):e.season+' Week '+e.week;
  const teams=(e.drop?'<span class="draft-timeline-team">'+(e.from?draftLogo(e.from):'')+safe(e.fromLabel)+'</span>':'')+(e.drop&&e.add?'<span aria-hidden="true">→</span>':'')+(e.add?'<span class="draft-timeline-team">'+(e.to?draftLogo(e.to):'')+safe(e.toLabel)+'</span>':'<span class="draft-timeline-free">→ Free agent</span>');
  timeline.push('<li><div class="draft-timeline-date">'+safe(date)+'</div><div class="draft-timeline-event"><strong>'+safe(e.kind)+'</strong><div class="draft-timeline-move">'+teams+'</div>'+(e.bid!=null?'<small>FAAB: $'+safe(e.bid)+'</small>':'')+'</div></li>');
 }
 const notice=!j.complete?(state.transactionStatus==='loading'?'Loading completed league transactions…':'Transaction records are incomplete or unavailable. The timeline may omit moves.'):j.uncertain?'A gap exists between the available transactions and verified ownership. Unrecorded or unmapped moves are not inferred.':!j.events.length?'No subsequent completed player moves were found in Sleeper’s available transaction history.':'';
 return '<div class="draft-player-summary"><div><span>Current HUSCFFL franchise</span><div class="draft-current-owner">'+(owner.teamId?draftLogo(owner.teamId):'')+'<strong>'+safe(owner.label)+'</strong></div>'+(owner.status?'<small>'+safe(owner.status)+'</small>':'')+'</div><div><span>'+safe(s.year)+' positional rank</span><strong>'+(r?safe(r.pos+r.rank):'—')+'</strong><small>'+(r?safe(fmt(r.points)+' FP · '+r.gp+' GP · Weeks 1–'+s.weeks):s.status==='ready'?'No scoring record':s.status==='error'?'Scoring export unavailable':'Loading scoring data…')+'</small></div></div><h3>Franchise history</h3><ol class="draft-timeline">'+timeline.join('')+'</ol>'+(notice?'<p class="draft-history-notice" role="status">'+safe(notice)+'</p>':'')+'<p class="draft-footnote">Completed Sleeper transactions from the draft opening onward. Individual draft pick timestamps are unavailable. Current ownership is checked separately against the league’s latest rosters; unrecorded moves are not guessed.</p>';
}
function renderDraftPlayerDialog(){
 const d=activeDraft(),p=d?.picks.find(x=>String(x.playerId)===draftOpenPlayer);
 const dialog=$('#draftPlayerDialog');if(!dialog||!dialog.open||!p)return;
 $('#draftPlayerTitle').textContent=p.name;
 $('#draftPlayerBody').innerHTML=draftJourneyMarkup(d,p);
}
function openDraftPlayer(pid){
 const d=activeDraft(),p=d?.picks.find(x=>String(x.playerId)===String(pid)),dialog=$('#draftPlayerDialog');
 if(!p||!dialog)return;
 draftOpenPlayer=String(pid);
 $('#draftPlayerClose').onclick=()=>dialog.close();
 dialog.onclose=()=>{draftOpenPlayer=null};
 if(!dialog.open)dialog.showModal();
 renderDraftPlayerDialog();
}
function refreshDraftLive(){
 if(state.view!=='drafts'||draftArchive.status!=='ready')return;
 const d=activeDraft();if(!d)return;
 const s=draftSeasonRanks(),rankStatus=$('#draftRankStatus');
 if(rankStatus)rankStatus.textContent=s.status==='ready'?s.year+' total fantasy points · Weeks 1–'+s.weeks+' · Rank among all players at their current position':s.status==='error'?s.year+' scoring export unavailable. Historical picks remain visible.':'Loading '+s.year+' positional rankings…';
 if($('#draftFirstRoundResults'))$('#draftFirstRoundResults').innerHTML=draftFirstRound(d);
 if($('#draftClassResults'))$('#draftClassResults').innerHTML=draftClassTable(d);
 renderDraftPickResults(d);renderDraftPlayerDialog();
}

function draftPickLabel(p){return String(p.round)+'.'+String(p.inRound).padStart(2,'0')}
function draftPositionCounts(picks){return Object.fromEntries(DRAFT_POSITIONS.map(pos=>[pos,picks.filter(p=>p.position===pos).length]))}
function draftStats(picks){const offense=picks.filter(p=>DRAFT_OFFENSE.has(p.position)).length;return {total:picks.length,offense,defense:picks.length-offense,traded:picks.filter(p=>p.team!==p.originalTeam).length}}
function draftFilterPicks(picks,selection){
 const q=String(selection.query||'').trim().toLowerCase();
 return picks.filter(p=>(selection.team==='all'||p.team===selection.team)&&(selection.round==='all'||String(p.round)===String(selection.round))&&(!q||[p.name,p.position,p.nflTeam,teamName(p.team),teamName(p.originalTeam),draftPickLabel(p)].some(x=>String(x).toLowerCase().includes(q))));
}
function draftFranchiseClasses(picks){
 return state.config.teams.map(t=>{const selected=picks.filter(p=>p.team===t.id);return {id:t.id,name:t.name,picks:selected,first:selected[0],...draftStats(selected)}}).sort((a,b)=>(a.first?.pick??Infinity)-(b.first?.pick??Infinity));
}
function draftDate(value){const dt=new Date(value+'T12:00:00');return Number.isNaN(dt.getTime())?value:dt.toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric'})}
function draftFormat(d){return d.format==='snake'?(d.reversalRound===3?'Snake · 3rd-round reversal':'Snake'):d.format==='linear'?'Linear':d.format}
function activeDraft(){return draftArchive.drafts.find(d=>String(d.season)===draftSelection.year)||draftArchive.drafts[0]}
async function loadDraftRecaps(){
 if(draftArchive.status==='loading')return;
 draftArchive.status='loading';draftArchive.error='';draftArchive.renderedId=null;
 if(state.view==='drafts')renderDraftRecaps();
 try{
  const r=await fetch('data/draft-recaps.json',{cache:'no-cache'});if(!r.ok)throw Error('Draft archive unavailable');
  const data=await r.json();const teamIds=new Set(state.config.teams.map(t=>t.id));
  if(data.schema!==1||!Array.isArray(data.drafts)||!data.drafts.length)throw Error('Draft archive is incomplete');
  for(const d of data.drafts){
   if(!Array.isArray(d.picks)||d.picks.length!==d.rounds*d.teamCount||!Array.isArray(d.recap)||d.picks.some(p=>!teamIds.has(p.team)||!teamIds.has(p.originalTeam)||!DRAFT_POSITIONS.includes(p.position)))throw Error('Invalid draft snapshot');
  }
  draftArchive.drafts=data.drafts.slice().sort((a,b)=>b.season-a.season);draftArchive.status='ready';
 }catch(err){draftArchive.status='error';draftArchive.error=err.message||'Unable to load the completed drafts.'}
 if(state.view==='drafts')renderDraftRecaps();
}
function draftLogo(id,cls='draft-team-logo'){return teamLogoMarkup(id,teamName(id),cls)}
function draftKpi(label,value,detail){return '<div class="draft-kpi"><span>'+safe(label)+'</span><strong>'+safe(value)+'</strong><small>'+safe(detail)+'</small></div>'}
function draftPositionBreakdown(d){
 const counts=draftPositionCounts(d.picks),max=Math.max(1,...Object.values(counts));
 return '<div class="draft-position-chart">'+DRAFT_POSITIONS.map(pos=>'<div class="draft-position-row"><strong>'+pos+'</strong><div class="draft-bar-track"><div class="draft-bar-fill '+(DRAFT_OFFENSE.has(pos)?'draft-offense':'draft-defense')+'" style="width:'+(100*counts[pos]/max).toFixed(2)+'%"></div></div><b>'+counts[pos]+'</b></div>').join('')+'</div><div class="draft-chart-legend"><span><i class="draft-offense"></i>Offense</span><span><i class="draft-defense"></i>IDP</span></div>';
}
function draftFirstRound(d){
 return '<div class="draft-first-grid">'+d.picks.filter(p=>p.round===1).map(p=>'<div class="draft-first-pick"><span class="draft-first-number">'+safe(draftPickLabel(p))+'</span>'+draftLogo(p.team)+'<div>'+draftPlayerButton(p)+' '+draftRankMarkup(p)+'<span>'+safe(teamName(p.team))+' · '+safe(p.position)+'</span>'+(p.team!==p.originalTeam?'<small>via '+safe(teamName(p.originalTeam))+'</small>':'')+'</div></div>').join('')+'</div>';
}
function draftClassTable(d){
 return '<div class="draft-table-scroll"><table class="draft-table draft-class-table"><thead><tr><th>Franchise</th><th class="draft-num">Picks</th><th class="draft-num">Off.</th><th class="draft-num">IDP</th><th>First selection</th></tr></thead><tbody>'+draftFranchiseClasses(d.picks).map(c=>'<tr><td><button class="draft-class-link" type="button" data-draft-class="'+safe(c.id)+'">'+draftLogo(c.id)+'<span>'+safe(c.name)+'</span></button></td><td class="draft-num"><strong>'+c.total+'</strong></td><td class="draft-num">'+c.offense+'</td><td class="draft-num">'+c.defense+'</td><td>'+(c.first?safe(draftPickLabel(c.first))+' · '+draftPlayerButton(c.first)+' '+draftRankMarkup(c.first):'—')+'</td></tr>').join('')+'</tbody></table></div>';
}
function syncDraftControls(d){
 if(!state.config.teams.some(t=>t.id===draftSelection.team))draftSelection.team='all';
 if(draftSelection.round!=='all'&&(!/^\d+$/.test(draftSelection.round)||Number(draftSelection.round)<1||Number(draftSelection.round)>d.rounds))draftSelection.round='all';
 const teamPicker=$('#draftTeamPicker');
 if(teamPicker)teamPicker.innerHTML=teamFilterLogoButtons(draftSelection.team);
 const round=$('#draftRound');if(round)round.value=draftSelection.round;
 const search=$('#draftSearch');if(search&&search.value!==draftSelection.query)search.value=draftSelection.query;
}
function renderDraftPickResults(d){
 const el=$('#draftPickResults');if(!el)return;
 const picks=draftFilterPicks(d.picks,draftSelection),pages=Math.max(1,Math.ceil(picks.length/DRAFT_PAGE_SIZE));
 draftSelection.page=Math.max(0,Math.min(draftSelection.page,pages-1));
 const start=draftSelection.page*DRAFT_PAGE_SIZE,end=Math.min(start+DRAFT_PAGE_SIZE,picks.length);
 const count=$('#draftResultsCount');if(count)count.textContent=picks.length?(start+1)+'–'+end+' of '+picks.length+' picks':'No matching picks';
 if(!picks.length){el.innerHTML='<p class="draft-empty">No picks match your filters. Try another round, team, or player.</p>';return}
 el.innerHTML='<div class="draft-table-scroll"><table class="draft-table draft-pick-table"><thead><tr><th>Pick</th><th>Franchise</th><th>Player</th><th>Pos.</th><th>Current rank</th><th>NFL</th></tr></thead><tbody>'+picks.slice(start,end).map(p=>'<tr><td class="draft-pick-no"><strong>'+safe(draftPickLabel(p))+'</strong><small>#'+p.pick+'</small></td><td><div class="draft-team-cell">'+draftLogo(p.team)+'<div><strong>'+safe(teamName(p.team))+'</strong>'+(p.originalTeam!==p.team?'<small>via '+safe(teamName(p.originalTeam))+'</small>':'')+'</div></div></td><td class="draft-player-name">'+draftPlayerButton(p)+'</td><td><span class="draft-pos-badge '+(DRAFT_OFFENSE.has(p.position)?'draft-pos-off':'draft-pos-idp')+'">'+safe(p.position)+'</span></td><td>'+draftRankMarkup(p)+'</td><td>'+safe(p.nflTeam)+'</td></tr>').join('')+'</tbody></table></div><div class="draft-pagination"><button type="button" class="text-button" data-draft-page="prev" '+(draftSelection.page===0?'disabled':'')+'>← Previous</button><span>Page '+(draftSelection.page+1)+' of '+pages+'</span><button type="button" class="text-button" data-draft-page="next" '+(draftSelection.page+1>=pages?'disabled':'')+'>Next →</button></div>';
 el.querySelectorAll('[data-draft-page]').forEach(b=>b.onclick=()=>{draftSelection.page+=b.dataset.draftPage==='next'?1:-1;renderDraftPickResults(d)});
}
function applyDraftFilters(d,updateUrl=true){
 draftSelection.page=0;if(updateUrl)setUrl();syncDraftControls(d);renderDraftPickResults(d);
}
function renderDraftRecaps(){
 const body=$('#draftRecapBody');if(!body)return;
 if(draftArchive.status==='idle'){loadDraftRecaps();return}
 if(draftArchive.status==='loading'){body.innerHTML='<p class="muted" role="status">Loading historical draft recaps…</p>';return}
 if(draftArchive.status==='error'){body.innerHTML='<div class="panel"><p class="muted" role="status">The historical draft archive is unavailable. '+safe(draftArchive.error)+'</p><button type="button" class="text-button" id="retryDraftRecaps">Try again ↻</button></div>';$('#retryDraftRecaps').onclick=loadDraftRecaps;return}
 const d=activeDraft();if(!d)return;
 draftSelection.year=String(d.season);
 if(draftArchive.renderedId===d.draftId&&$('#draftPickResults')){syncDraftControls(d);refreshDraftLive();return}
 draftArchive.renderedId=d.draftId;
 const stats=draftStats(d.picks),first=d.picks[0];
 body.innerHTML='<div class="draft-edition-tabs" role="group" aria-label="Select draft">'+draftArchive.drafts.map(x=>'<button type="button" class="draft-edition-button '+(x.draftId===d.draftId?'is-selected':'')+'" data-draft-year="'+safe(x.season)+'" aria-pressed="'+(x.draftId===d.draftId)+'"><span>'+safe(x.season)+'</span><strong>'+safe(x.kind)+'</strong></button>').join('')+'</div>'+
  '<section class="draft-hero"><div><div class="draft-hero-kicker">HUSCFFL DRAFT HISTORY · '+safe(draftDate(d.completedDate))+'</div><h2>'+safe(d.title)+'</h2><p>'+safe(draftFormat(d))+' · '+d.teamCount+' franchises</p><a class="draft-source-link" href="'+safe(d.source)+'" target="_blank" rel="noopener noreferrer">View original draft on Sleeper ↗</a></div><div class="draft-hero-first"><span>FIRST OVERALL</span>'+draftLogo(first.team,'draft-hero-logo')+draftPlayerButton(first,'draft-hero-player')+'<small>'+safe(teamName(first.team))+' · '+safe(first.position)+'</small></div></section>'+
  '<div class="draft-kpis">'+draftKpi('Selections',stats.total,d.rounds+' rounds')+draftKpi('Offensive picks',stats.offense,Math.round(100*stats.offense/stats.total)+'% of the draft')+draftKpi('IDP picks',stats.defense,Math.round(100*stats.defense/stats.total)+'% of the draft')+draftKpi('Transferred slots',stats.traded,'Different final recipient')+'</div>'+
  '<div class="draft-overview"><section class="panel draft-recap-panel"><h3>Draft recap</h3>'+d.recap.map(x=>'<div class="draft-recap-paragraph"><h4>'+safe(x.heading)+'</h4><p>'+safe(x.text)+'</p></div>').join('')+'</section><section class="panel draft-position-panel"><h3>Position breakdown</h3><p class="muted">Selections by position</p>'+draftPositionBreakdown(d)+'</section></div>'+
  '<section class="panel draft-panel" aria-label="First round selections"><div class="panel-head"><h3>First round</h3><span class="muted">All '+d.teamCount+' selections · Current rank</span></div><div id="draftFirstRoundResults">'+draftFirstRound(d)+'</div></section>'+
  '<section class="panel draft-panel"><div class="panel-head"><h3>Franchise draft classes</h3><span class="muted">Select a franchise to filter picks</span></div><div id="draftClassResults">'+draftClassTable(d)+'</div></section>'+
  '<section class="panel draft-panel" id="draftAllPicks"><div class="panel-head"><h3>All selections</h3><span class="muted" role="status" id="draftResultsCount"></span></div><p class="muted draft-rank-status" id="draftRankStatus" role="status"></p><div class="draft-filters"><div><span class="team-selector-label">FRANCHISE</span><div class="team-logo-picker" role="group" aria-label="Filter draft picks by franchise" id="draftTeamPicker"></div></div><div class="draft-filter-fields"><label>Round <select id="draftRound"><option value="all">All rounds</option>'+Array.from({length:d.rounds},(_,i)=>'<option value="'+(i+1)+'">Round '+(i+1)+'</option>').join('')+'</select></label><label>Search picks <input id="draftSearch" type="search" placeholder="Player, team, position…"></label><button type="button" id="draftReset" class="text-button">Clear filters ↺</button></div></div><div id="draftPickResults"></div><p class="draft-footnote">Franchise refers to the team that made the selection, not current ownership. “Via” identifies the original franchise slot. NFL team and position reflect the draft metadata.</p></section>';
 body.querySelectorAll('[data-draft-year]').forEach(b=>b.onclick=()=>{draftSelection.year=b.dataset.draftYear;draftSelection.team='all';draftSelection.round='all';draftSelection.query='';draftSelection.page=0;setUrl();renderDraftRecaps()});
 body.onclick=e=>{const player=e.target.closest('[data-draft-player]');if(player){openDraftPlayer(player.dataset.draftPlayer);return}const b=e.target.closest('[data-draft-class]');if(b){draftSelection.team=b.dataset.draftClass;draftSelection.round='all';draftSelection.query='';applyDraftFilters(d);$('#draftAllPicks').scrollIntoView({behavior:'smooth',block:'start'})}};
 $('#draftTeamPicker').onclick=e=>{const b=e.target.closest('[data-filter-team]');if(b){draftSelection.team=b.dataset.filterTeam;applyDraftFilters(d)}};
 $('#draftRound').onchange=e=>{draftSelection.round=e.target.value;applyDraftFilters(d)};
 $('#draftSearch').oninput=e=>{draftSelection.query=e.target.value;draftSelection.page=0;renderDraftPickResults(d)};
 $('#draftReset').onclick=()=>{draftSelection.team='all';draftSelection.round='all';draftSelection.query='';applyDraftFilters(d)};
 syncDraftControls(d);refreshDraftLive();
}

/* Sleeper transaction history, read-only. Weekly transactions may contain pending / failed records. */
function setupTransactionControls(){
  const team=$('#transactionTeam');
  for(const t of state.config.teams){const o=document.createElement('option');o.value=t.id;o.textContent=t.name;team.appendChild(o)}
  $('#transactionSeason').onchange=e=>{state.transactionSeason=e.target.value;renderTransactions()};
  $('#transactionType').onchange=e=>{state.transactionType=e.target.value;renderTransactions()};
  team.onchange=e=>{state.transactionTeam=e.target.value;setUrl();renderTransactions()};
  const picker=$('#transactionLogoPicker');
  picker.addEventListener('click',event=>{
   const button=event.target.closest('button[data-filter-team]');if(!button)return;
   state.transactionTeam=button.dataset.filterTeam;
   setUrl();renderTransactions();
  });
  $('#refreshTransactions').onclick=()=>loadTransactions(true);
}
function txType(t){return t.type==='trade'?'Trade':t.type==='waiver'?'Waiver claim':t.type==='free_agent'?'Free-agent move':(t.type||'Roster move')}
function txTeamName(s,rid){const tid=state.transactionMappings[s]?.[String(rid)];return tid?teamName(tid):`Roster ${rid}`}
function txTeams(t){const ids=new Set([...(t.roster_ids||[]),...Object.keys(t.adds||{}).map(k=>t.adds[k]),...Object.keys(t.drops||{}).map(k=>t.drops[k]),...(t.consenter_ids||[])]);return [...ids].map(x=>String(x));}
function txPlayer(id){return state.transactionNames[String(id)]||(/^[A-Z]{2,3}$/.test(String(id))?`${id} D/ST`:`Player ${id}`)}
function tradeReceives(t,season){
 const participants=txTeams(t),groups=new Map(participants.map(rid=>[rid,[]]));
 for(const [pid,rid] of Object.entries(t.adds||{})){const key=String(rid);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(txPlayer(pid))}
 for(const p of t.draft_picks||[]){const rid=String(p.owner_id??'');if(!groups.has(rid))groups.set(rid,[]);const original=p.roster_id&&p.roster_id!==p.owner_id?` (originally ${txTeamName(season,p.roster_id)})`:'';groups.get(rid).push(`${p.season} Round ${p.round} pick${original}`)}
 return [...groups].filter(([,assets])=>assets.length).map(([rid,assets])=>{const id=state.transactionMappings[season]?.[rid];return `<div class="trade-recipient">${id?teamLogoMarkup(id,teamName(id),'compact-team-logo'):''}<div><strong>${safe(txTeamName(season,rid))} receives</strong><span>${assets.map(safe).join(' · ')}</span></div></div>`}).join('');
}
function txSummary(t,season){
 const adds=Object.entries(t.adds||{}).map(([player,rid])=>`${txPlayer(player)} → ${txTeamName(season,rid)}`);
 const drops=Object.entries(t.drops||{}).map(([player,rid])=>`${txPlayer(player)} dropped by ${txTeamName(season,rid)}`);
 const picks=(t.draft_picks||[]).map(p=>`${p.season} round ${p.round} pick`);
 const faab=t.settings?.waiver_bid;
 let lines=[];
 if(adds.length)lines.push(`Added: ${adds.join(' · ')}`);
 if(drops.length)lines.push(`Dropped: ${drops.join(' · ')}`);
 if(picks.length)lines.push(`Draft picks: ${picks.join(' · ')}`);
 if(faab!=null&&t.type==='waiver')lines.push(`Waiver bid: ${faab}`);
 if(!lines.length)lines.push('Transaction completed · See Sleeper for full details');
 return lines;
}
function txFiltered(season,team='all',type='all'){
 return state.transactions.filter(x=>x._season===season&&(type==='all'||x.type===type)&&(team==='all'||txTeams(x).some(r=>state.transactionMappings[season]?.[r]===team)));
}
function renderTransactionCards(season,team='all',max=30,type='all'){
 const list=txFiltered(season,team,type).slice(0,max);
 if(!list.length)return '<div class="transaction-empty">No completed transactions available for these filters.</div>';
 return list.map(t=>{
 const ms=t.status_updated||t.created||0;
 const date=ms?new Date(ms).toLocaleString('en-US',{dateStyle:'medium',timeStyle:'short'}):`Week ${t._week}`;
 const tids=txTeams(t).map(r=>state.transactionMappings[season]?.[r]).filter(Boolean);
 const teams=txTeams(t).map(r=>txTeamName(season,r)).join(' · ');
 const chips=tids.length?`<div class="transaction-logo-row">${tids.map(id=>teamLogoMarkup(id,teamName(id),'transaction-logo')).join('')}</div>`:'';
 return `<article class="transaction-card"><div class="transaction-meta">${safe(date)} · WEEK ${safe(t._week)} · ${safe(txType(t))}</div>${chips}<h3>${safe(txType(t))}</h3><div class="transaction-team">${safe(teams)}</div>${t.type==='trade'?tradeReceives(t,season):txSummary(t,season).map(line=>`<p>${safe(line)}</p>`).join('')}</article>`;
 }).join('');
}
function renderHomeTransactions(){
 const el=$('#homeTransactionList'),status=$('#homeTransactionStatus');if(!el||!status)return;
 const season=String(state.config.season),items=txFiltered(season,state.team,'all').slice(0,5);
 status.textContent=state.transactionStatus==='loading'?'Loading recent moves…':state.transactionStatus==='error'?'Transaction feed unavailable':items.length?`5 most recent moves at most · ${season}`:'No completed transactions found';
 el.innerHTML=items.map(t=>{
  const tids=txTeams(t).map(r=>state.transactionMappings[season]?.[r]).filter(Boolean);
  const teams=txTeams(t).map(r=>txTeamName(season,r)).join(' · ');
  const adds=Object.keys(t.adds||{}).map(txPlayer),drops=Object.keys(t.drops||{}).map(txPlayer);
  const detail=[adds.length?`+ ${adds.slice(0,2).join(', ')}${adds.length>2?` +${adds.length-2}`:''}`:'',drops.length?`− ${drops.slice(0,2).join(', ')}${drops.length>2?` +${drops.length-2}`:''}`:'',t.draft_picks?.length?`${t.draft_picks.length} pick(s)`:'' ].filter(Boolean).join(' · ');
  return `<div class="compact-transaction"><div class="compact-top"><span class="compact-type">${safe(txType(t))}</span><span class="compact-logos">${tids.slice(0,3).map(id=>teamLogoMarkup(id,teamName(id),'compact-team-logo')).join('')}</span></div>${t.type==='trade'?tradeReceives(t,season):`<strong>${safe(teams)}</strong><span class="compact-detail">${safe(detail||'Completed transaction')}</span>`}</div>`;
 }).join('')||'<div class="transaction-empty">No transactions to display.</div>';
}

/* Prefer the small player-name catalog committed daily by GitHub Actions. Fallback
   to Sleeper's full player directory when an ID is still missing. */
async function loadPlayerNames(){
 const key='huscffl-player-names-v2';
 try{const saved=JSON.parse(localStorage.getItem(key)||'null');if(saved?.names)Object.assign(state.transactionNames,saved.names)}catch(e){}
 const needed=new Set(state.transactions.flatMap(t=>[...Object.keys(t.adds||{}),...Object.keys(t.drops||{})]));
 const names=state.transactionNames;
 try{const response=await fetch('data/player-names.json?cache='+Math.floor(Date.now()/3600000),{cache:'no-cache'});if(response.ok){const local=await response.json();Object.assign(names,local.names||local);Object.assign(state.playerPositions,local.positions||{});recalculatePositionalTotals();renderTeamRankings();renderLeaguePositionalComparison()}}catch(e){console.warn('Local player name catalog unavailable',e)}
 let missing=[...needed].filter(id=>!names[id]);
 if(missing.length){
   const checkedKey='huscffl-player-catalog-last-try-v2';let last=0;try{last=Number(localStorage.getItem(checkedKey)||0)}catch(e){}
   if(Date.now()-last>3600000){
    try{
      const response=await fetch('https://api.sleeper.app/v1/players/nfl');
      if(!response.ok)throw Error('Player catalog HTTP '+response.status);
      const players=await response.json();
      for(const id of missing){const pl=players[id];if(pl){const name=pl.full_name||[pl.first_name,pl.last_name].filter(Boolean).join(' ');if(name)names[id]=name}}
      try{localStorage.setItem(checkedKey,String(Date.now()))}catch(e){}
    }catch(e){console.warn('Could not resolve missing player IDs',e)}
   }
 }
 try{localStorage.setItem(key,JSON.stringify({names}))}catch(e){}
 recalculatePositionalTotals();renderTeamRankings();renderLeaguePositionalComparison();renderTransactions();
}
function renderTransactions(){
 if(!state.config||!$('#transactionList'))return;
 $('#transactionSeason').value=state.transactionSeason;
 $('#transactionType').value=state.transactionType;
 $('#transactionTeam').value=state.transactionTeam;
 $('#transactionLogoPicker').innerHTML=teamFilterLogoButtons(state.transactionTeam);
 const list=txFiltered(state.transactionSeason,state.transactionTeam,state.transactionType);
 const backlink=$('#transactionTeamBack');if(backlink){backlink.hidden=state.transactionTeam==='all';backlink.onclick=()=>{state.team=state.transactionTeam;state.view='teams';change()}}const stamp=state.transactionsLastUpdated?` · Last checked ${state.transactionsLastUpdated.toLocaleTimeString()}`:'';
 $('#transactionStatus').textContent=(state.transactionStatus==='error'?`Sleeper transaction data unavailable: ${state.transactionError}`:state.transactionStatus==='loading'?'Loading Sleeper transaction history…':`${list.length} completed moves shown${stamp}`);
 $('#transactionList').innerHTML=renderTransactionCards(state.transactionSeason,state.transactionTeam,200,state.transactionType);
 renderHomeTransactions();
}
async function loadTransactions(force=false){
 if(!state.config||window.__txBusy)return;
 window.__txBusy=true;
 try{
  const seasons=Object.entries(state.config.leagueIds||{[String(state.config.season)]:state.config.leagueId});
  const data=await Promise.all(seasons.map(async ([season,id])=>{
   const base=`https://api.sleeper.app/v1/league/${id}`;
   const [league,rosters,users]=await Promise.all(['', '/rosters','/users'].map(s=>fetch(base+s).then(r=>{if(!r.ok)throw Error(`${season}: Sleeper ${r.status}`);return r.json()})));
   const owners=new Map(state.rosters.filter(r=>r.teamId).map(r=>[String(r.owner_id),r.teamId]));
   const nameMap=new Map(state.config.teams.map(t=>[slug(t.name),t.id]));
   const uMap=new Map(users.map(u=>[String(u.user_id),u]));
   const overrides=season===String(state.config.season)?(state.config.rosterOverrides||{}):(state.config.historicalRosterOverrides?.[season]||{});
   const mapping={};
   rosters.forEach(r=>{const u=uMap.get(String(r.owner_id));const names=[u?.metadata?.team_name,r.metadata?.team_name,u?.display_name];const manual=Object.entries(overrides).find(([,num])=>Number(num)===Number(r.roster_id))?.[0];const tid=manual||names.map(n=>nameMap.get(slug(n))).find(Boolean)||owners.get(String(r.owner_id));if(tid)mapping[String(r.roster_id)]=tid;});
   const weeks=seasonWeeks(season);
   const fetched=await Promise.allSettled(Array.from({length:weeks},(_,i)=>fetch(`${base}/transactions/${i+1}`).then(r=>{if(!r.ok)throw Error('transaction week unavailable');return r.json()}).then(arr=>(arr||[]).map(x=>({...x,_week:i+1,_season:season})))));
   const tx=fetched.filter(r=>r.status==='fulfilled').flatMap(r=>r.value).filter(t=>t.status==='complete');
   if(!fetched.some(r=>r.status==='fulfilled'))throw Error(`${season}: all transaction weeks failed`);
   return {season,tx,mapping,rosters,partial:fetched.some(r=>r.status==='rejected')};
  }));
  state.transactionMappings=Object.fromEntries(data.map(d=>[d.season,d.mapping]));
  for(const d of data)state.rawPlayerRosters[d.season]=d.rosters;
  reconcilePlayerOwnership();
  state.transactions=data.flatMap(d=>d.tx).filter((t,i,arr)=>arr.findIndex(x=>x._season===t._season&&x.transaction_id===t.transaction_id)===i).sort((a,b)=>(b.status_updated||b.created||0)-(a.status_updated||a.created||0));
  state.transactionStatus='ready';state.transactionsLastUpdated=new Date();state.transactionError=data.some(d=>d.partial)?'Some weeks could not be retrieved; history may be incomplete.':'';
  render();
  await loadPlayerNames();
 }catch(e){console.warn(e);state.transactionStatus='error';state.transactionError=e.message;renderTransactions();refreshDraftLive()}
 finally{window.__txBusy=false}
}


async function loadConstitution(){
 const root=$('#constitutionBody'),nav=$('#constitutionNav'),toc=$('#constitutionToc');if(!root||!nav)return;
 try{
  const res=await fetch('data/constitution.html');if(!res.ok)throw Error('Constitution file missing');
  root.innerHTML=await res.text();
  const sections=[...root.querySelectorAll('.constitution-section')];
  nav.innerHTML=sections.map(sec=>{const h=sec.querySelector('h2');return `<a href="#${sec.id}" data-constitution-anchor="${sec.id}">${safe(h?.textContent||'')}</a>`}).join('');
  if(window.matchMedia('(max-width:900px)').matches)toc.open=false;
  nav.addEventListener('click',event=>{
   const a=event.target.closest('a[data-constitution-anchor]');if(!a)return;
   event.preventDefault();
   const target=document.getElementById(a.dataset.constitutionAnchor);
   if(!target)return;
   if(window.matchMedia('(max-width:900px)').matches)toc.open=false;
   history.replaceState(null,'',location.pathname+location.search+'#'+encodeURIComponent(target.id));
   requestAnimationFrame(()=>requestAnimationFrame(()=>target.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'})));
  });
  const links=[...nav.querySelectorAll('a')];
  const update=()=>{
   let current=sections[0];const offset=160;
   for(const sec of sections){if(sec.getBoundingClientRect().top<=offset)current=sec;else break;}
   links.forEach(a=>{const isActive=a.dataset.constitutionAnchor===current?.id;a.classList.toggle('is-current',isActive);if(isActive)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});
  };
  window.addEventListener('scroll',update,{passive:true});update();
 }catch(e){root.innerHTML='<p>The Constitution could not be loaded.</p>';console.warn(e);}
}

/* v21 NFL-wide player database: reads weekly, league-scored data generated by a scheduled action. */
const playerPositions=['QB','RB','WR','TE','DL','LB','DB'];
const playerEligible={ALL:playerPositions,QB:['QB'],RB:['RB'],WR:['WR'],TE:['TE'],FLEX:['RB','WR','TE'],SFLEX:['QB','RB','WR','TE'],DL:['DL'],LB:['LB'],DB:['DB'],IDPFLEX:['DL','LB','DB']};
const selectedYears=()=>state.playerYears.length?state.playerYears:['2026'];
const rosterYear=()=>selectedYears().slice().sort().at(-1);
const maxPlayerWeeks=()=>Math.max(...selectedYears().map(seasonWeeks));
const selectedPositionKeys=()=>state.playerPositionsSelected.length?state.playerPositionsSelected:Object.keys(playerEligible).filter(x=>x!=='ALL');
const eligibleSelectedPositions=()=>[...new Set(selectedPositionKeys().flatMap(x=>playerEligible[x]||[]))];
function multiDropdown(key,label,choices,selected){
 const summary=selected.length===0?'All':selected.length===choices.length?'All selected':selected.length===1?(choices.find(x=>String(x[0])===String(selected[0]))?.[1]||selected[0]):`${selected.length} selected`;
 return `<details class="multi-dropdown" data-multi="${key}"><summary>${safe(label)} <span class="multi-summary">${safe(String(summary))}</span></summary><div class="multi-menu"><div class="multi-actions"><button type="button" data-multi-action="all" data-key="${key}">Select All</button><button type="button" data-multi-action="clear" data-key="${key}">Clear</button></div><div class="multi-items">${choices.map(([value,text])=>`<label><input type="checkbox" data-multi-key="${key}" value="${safe(String(value))}" ${selected.map(String).includes(String(value))?'checked':''}> ${safe(String(text))}</label>`).join('')}</div></div></details>`;
}
function filterDropdowns(onlyRoster=false){
 const years=[['2025','2025'],['2026','2026']];
 const weekOpts=Array.from({length:maxPlayerWeeks()},(_,i)=>[String(i+1),`Week ${i+1}`]);
 return `<div class="player-multi-grid">${multiDropdown('years','Seasons',years,state.playerYears)}${multiDropdown('weeks','Scoring Weeks',weekOpts,state.playerWeeks)}</div>${onlyRoster?'':`<div class="player-team-filter"><span class="team-selector-label" id="playerTeamLogoLabel">FANTASY TEAMS <span class="muted">(select multiple; none means all)</span></span><div class="team-logo-picker" role="group" aria-labelledby="playerTeamLogoLabel">${teamFilterLogoButtons(state.playerTeamsSelected,'multi')}</div></div>`}`;
}
function playerPositionButtons(){
 const choices=Object.keys(playerEligible).filter(p=>p!=='ALL');
 return `<div class="player-position-filter" role="group" aria-label="Positions"><div class="player-position-label">POSITIONS <span class="muted">(select multiple; none means all)</span></div><div class="player-position-buttons">${choices.map(p=>`<button type="button" class="player-position-button ${state.playerPositionsSelected.includes(p)?'is-selected':''}" data-position-choice="${p}" aria-pressed="${state.playerPositionsSelected.includes(p)}">${p==='SFLEX'?'SFLEX':p==='IDPFLEX'?'IDP FLEX':p}</button>`).join('')}</div></div>`;
}
function playerControlsHTML(){
 const opt=(value,text,current)=>`<option value="${safe(value)}" ${String(current)===String(value)?'selected':''}>${safe(text)}</option>`;
 return `${filterDropdowns()}<div class="player-controls"><label>Roster status <select data-player-control="status">${[['all','All players'],['available','Available only'],['rostered','Rostered only']].map(([v,t])=>opt(v,t,state.playerStatus)).join('')}</select></label><label>Player name <input data-player-control="search" value="${safe(state.playerSearch)}" placeholder="Search players"></label><label>Metric <select data-player-control="metric">${opt('total','Total fantasy points',state.playerMetric)}${opt('average','Average per game',state.playerMetric)}</select></label></div>${playerPositionButtons()}`;
}
function applyMultiChange(key,val,checked){
 const prop={years:'playerYears',weeks:'playerWeeks',positions:'playerPositionsSelected',teams:'playerTeamsSelected'}[key];if(!prop)return;
 let updated=checked?[...new Set([...state[prop],key==='weeks'?Number(val):val])]:state[prop].filter(x=>String(x)!==String(val));
 if(key==='years'&&!updated.length)updated=[val];
 state[prop]=key==='weeks'?updated.sort((a,b)=>a-b):updated;
 if(key==='years')state.playerWeeks=state.playerWeeks.filter(w=>w<=maxPlayerWeeks());
 state.playerYear=rosterYear();state.playerPage=0;
}
function attachMultiEvents(root){
 if(!root||root.dataset.multiBound==='yes')return;root.dataset.multiBound='yes';
 root.addEventListener('change',e=>{
  const box=e.target.closest('[data-multi-key]');if(!box)return;
  const details=box.closest('details'),key=box.dataset.multiKey;
  applyMultiChange(key,box.value,box.checked);
  const prop={years:'playerYears',weeks:'playerWeeks',positions:'playerPositionsSelected',teams:'playerTeamsSelected'}[key];
  details.querySelector('.multi-summary').textContent=(state[prop].length||'All')+' selected';
  if(key==='years'){
   const weekPanel=root.querySelector('[data-multi="weeks"]');
   if(weekPanel)weekPanel.outerHTML=multiDropdown('weeks','Scoring Weeks',Array.from({length:maxPlayerWeeks()},(_,i)=>[String(i+1),`Week ${i+1}`]),state.playerWeeks);
  }
  renderPlayerRows();renderTopPlayers(false);
 });
 root.addEventListener('click',e=>{
  const teamButton=e.target.closest('.player-team-filter button[data-filter-team]');
  if(teamButton){
   const id=teamButton.dataset.filterTeam;
   state.playerTeamsSelected=id==='all'?[]:(state.playerTeamsSelected.includes(id)?state.playerTeamsSelected.filter(t=>t!==id):[...state.playerTeamsSelected,id]);
   const picker=teamButton.closest('.player-team-filter').querySelector('.team-logo-picker');
   picker.innerHTML=teamFilterLogoButtons(state.playerTeamsSelected,'multi');
   state.playerPage=0;renderPlayerRows();return;
  }
  const position=e.target.closest('[data-position-choice]');
  if(position){
   const key=position.dataset.positionChoice;
   state.playerPositionsSelected=state.playerPositionsSelected.includes(key)?state.playerPositionsSelected.filter(x=>x!==key):[...state.playerPositionsSelected,key];
   position.classList.toggle('is-selected',state.playerPositionsSelected.includes(key));
   position.setAttribute('aria-pressed',String(state.playerPositionsSelected.includes(key)));
   state.playerPage=0;
   renderPlayerRows();renderTopPlayers(false);
   return;
  }
  const btn=e.target.closest('[data-multi-action]');if(!btn)return;
  const key=btn.dataset.key,details=btn.closest('details');const values=[...details.querySelectorAll('[data-multi-key]')].map(x=>x.value);
  const selection=btn.dataset.multiAction==='all'?values:[];
  if(key==='years'&&!selection.length)return;
  const prop={years:'playerYears',weeks:'playerWeeks',positions:'playerPositionsSelected',teams:'playerTeamsSelected'}[key];
  state[prop]=key==='weeks'?selection.map(Number):selection;
  state.playerYear=rosterYear();state.playerPage=0;
  details.querySelectorAll('[data-multi-key]').forEach(x=>x.checked=selection.includes(x.value));
  details.querySelector('.multi-summary').textContent=(selection.length||'All')+' selected';
  if(key==='years'){
   state.playerWeeks=state.playerWeeks.filter(w=>w<=maxPlayerWeeks());
   const weekPanel=root.querySelector('[data-multi="weeks"]');
   if(weekPanel)weekPanel.outerHTML=multiDropdown('weeks','Scoring Weeks',Array.from({length:maxPlayerWeeks()},(_,i)=>[String(i+1),`Week ${i+1}`]),state.playerWeeks);
  }
  renderPlayerRows();renderTopPlayers(false);
 });
}
function setupPlayerControls(){
 const root=$('#playersControls');
 root.addEventListener('change',e=>{const c=e.target.dataset.playerControl;if(!c)return;state['player'+c[0].toUpperCase()+c.slice(1)]=e.target.value;state.playerPage=0;renderPlayerRows();renderTopPlayers(false)});
 root.addEventListener('input',e=>{if(e.target.dataset.playerControl==='search'){state.playerSearch=e.target.value;state.playerPage=0;renderPlayerRows();}});
}
function rosterFranchise(year,roster){
 const rid=String(roster.roster_id);
 const overrides=String(year)===String(state.config.season)?state.config.rosterOverrides||{}:state.config.historicalRosterOverrides?.[year]||{};
 const direct=Object.entries(overrides).find(([,rosterId])=>String(rosterId)===rid)?.[0];
 if(direct&&state.config.teams.some(t=>t.id===direct))return direct;
 const tx=state.transactionMappings[year]?.[rid];
 if(tx)return tx;
 const current=String(year)===String(state.config.season)?state.rosters.find(r=>String(r.roster_id)===rid):null;
 if(current?.teamId)return current.teamId;
 const user=state.users.find(u=>String(u.user_id)===String(roster.owner_id));
 const label=[roster.metadata?.team_name,user?.metadata?.team_name,user?.display_name].map(slug);
 return state.config.teams.find(t=>label.includes(slug(t.name)))?.id||null;
}
function rebuildPlayerOwnership(year,rosters){
 const ownership={};let mappedRosters=0,missingRosters=[];
 for(const r of rosters){
  const rid=String(r.roster_id);const team=rosterFranchise(year,r);
  if(team)mappedRosters++;else missingRosters.push(rid);
  const players=[...(r.players||[]),...(r.reserve||[]),...(r.taxi||[])].map(String);
  const reserves=new Set((r.reserve||[]).map(String)),taxi=new Set((r.taxi||[]).map(String));
  for(const id of players)ownership[id]={teamId:team,label:team?teamName(team):`Unmapped roster ${rid}`,rosterId:rid,status:taxi.has(id)?'Taxi':reserves.has(id)?'IR':'Rostered'};
 }
 state.playerRosterMap[year]=ownership;
 state.playerOwnershipDiagnostics=state.playerOwnershipDiagnostics||{};
 state.playerOwnershipDiagnostics[year]={rosters:rosters.length,mappedRosters,missingRosters,players:Object.keys(ownership).length};
 renderPlayerRows();renderTopPlayers();renderPowerAndTools();refreshDraftLive();
}
function reconcilePlayerOwnership(){for(const [year,rosters] of Object.entries(state.rawPlayerRosters||{}))rebuildPlayerOwnership(year,rosters)}
async function loadPlayerScores(){
 for(const y of Object.keys(state.config.leagueIds)){
  fetch(`data/player-stats-${y}.json?refresh=${Math.floor(Date.now()/3600000)}`,{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('No player data for '+y);return r.json()}).then(data=>{state.playerFiles[y]=data;renderPlayerDatabase();renderTopPlayers();renderPowerAndTools();refreshDraftLive()}).catch(e=>{state.playerFiles[y]={error:String(e)};renderPlayerDatabase();renderTopPlayers();renderPowerAndTools();refreshDraftLive()});
  fetch(`https://api.sleeper.app/v1/league/${state.config.leagueIds[y]}/rosters`).then(r=>r.ok?r.json():Promise.reject(Error('roster unavailable'))).then(rosters=>{
   state.rawPlayerRosters[y]=rosters;rebuildPlayerOwnership(y,rosters);
  }).catch(e=>{console.warn('Roster ownership '+y,e);state.draftOwnershipErrors=state.draftOwnershipErrors||{};state.draftOwnershipErrors[y]=true;refreshDraftLive()});
 }
}
function playerRows(options={}){
 const yearList=selectedYears(), weeks=state.playerWeeks;
 const positions=options.allPositions?playerPositions:eligibleSelectedPositions();
 const combined=new Map();
 for(const y of yearList){const file=state.playerFiles[y];if(!file?.players)continue;
  for(const [id,p] of Object.entries(file.players)){
   const pos=normalizePlayerPosition(p.position);if(!pos||!positions.includes(pos))continue;
   let item=combined.get(id);if(!item){item={id,name:p.name||state.transactionNames[id]||`Player ${id}`,pos,nflTeam:p.team||'FA',points:0,gp:0};combined.set(id,item)}
   for(const w of weeks){if(w>seasonWeeks(y))continue;const entry=p.weeks?.[w];if(entry){item.points+=Number(entry.points||0);if(entry.played)item.gp++}}
  }
 }
 const ownerMap=state.playerRosterMap[rosterYear()]||{};
 const list=[];
 for(const p of combined.values()){
  const ownership=ownerMap[p.id];if(!options.unfiltered){
   if(state.playerStatus==='available'&&ownership)continue;
   if(state.playerStatus==='rostered'&&!ownership)continue;
   if(state.playerTeamsSelected.length&&(!ownership?.teamId||!state.playerTeamsSelected.includes(ownership.teamId)))continue;
   if(state.playerSearch&&!p.name.toLowerCase().includes(state.playerSearch.toLowerCase()))continue;
  }
  const average=p.gp?p.points/p.gp:0;list.push({...p,average,metric:state.playerMetric==='average'?average:p.points,ownership});
 }
 return list.sort((a,b)=>b.metric-a.metric||b.points-a.points||a.name.localeCompare(b.name));
}
function rankedPlayerRows(){
 const pool=playerRows({unfiltered:true,allPositions:true});const ranks=new Map();for(const pos of playerPositions){let rank=0,prev=null;pool.filter(p=>p.pos===pos).forEach((p,i)=>{if(prev===null||Math.abs(prev-p.metric)>0.00001)rank=i+1;prev=p.metric;ranks.set(p.id,rank)})}return ranks;
}
function playerRankLabel(p,ranks){return p.pos+(ranks.get(p.id)||'—')}
function renderPlayerRows(){const el=$('#playerDatabaseTable');if(!el)return;const status=$('#playerDatabaseStatus');const missing=selectedYears().filter(y=>!state.playerFiles[y]?.players);
 if(missing.length){status.textContent=`Player scoring data unavailable for ${missing.join(', ')}. Run the GitHub Actions player statistics workflow.`;el.innerHTML='';return}
 if(!state.playerWeeks.length){status.textContent='Select at least one week to calculate player rankings.';el.innerHTML='';return}
 const rows=playerRows(),ranks=rankedPlayerRows(),per=50,pages=Math.max(1,Math.ceil(rows.length/per));state.playerPage=Math.min(state.playerPage,pages-1);const visible=rows.slice(state.playerPage*per,(state.playerPage+1)*per);
 const diag=state.playerOwnershipDiagnostics?.[rosterYear()];
 const mapMessage=!diag?' · Loading franchise roster ownership…':diag.missingRosters.length?` · Warning: ${diag.missingRosters.length} unmapped Sleeper roster(s): ${diag.missingRosters.join(', ')}`:` · ${diag.mappedRosters}/${diag.rosters} franchise rosters mapped`;
 status.textContent=`${rows.length.toLocaleString()} players · ${selectedYears().join(' + ')} · ${state.playerWeeks.length} selected weeks · Roster status as of ${rosterYear()}${mapMessage}`;
 el.innerHTML=`<table class="standings-table player-table"><thead><tr><th>Player</th><th>Pos</th><th>Rank</th><th>Roster status</th><th>GP</th><th>Total FP</th><th>FP/G</th></tr></thead><tbody>${visible.map(p=>`<tr class="${p.ownership?'':'player-available'}"><td><strong>${safe(p.name)}</strong><small>${safe(p.nflTeam)}</small></td><td>${safe(p.pos)}</td><td>${safe(playerRankLabel(p,ranks))}</td><td>${safe(p.ownership?(p.ownership.status+' · '+(p.ownership.teamId?teamName(p.ownership.teamId):p.ownership.label)):'Available')}</td><td>${p.gp}</td><td>${fmt(p.points)}</td><td>${p.gp?fmt(p.average):'—'}</td></tr>`).join('')}</tbody></table>`;
 const pager=$('#playerDatabasePager');
 const current=state.playerPage+1;
 const first=Math.max(1,Math.min(current-2,pages-4));
 const last=Math.min(pages,first+4);
 const buttons=[];
 const nav=(label,target,disabled,aria)=>`<button type="button" class="player-page-button" data-player-page="${target}" aria-label="${aria}" ${disabled?'disabled':''}>${label}</button>`;
 buttons.push(nav('«',0,current===1,'First page'));
 buttons.push(nav('‹',current-2,current===1,'Previous page'));
 if(first>1){buttons.push(nav('1',0,false,'Page 1'));if(first>2)buttons.push('<span aria-hidden="true">…</span>')}
 for(let n=first;n<=last;n++)buttons.push(`<button type="button" class="player-page-button ${n===current?'active':''}" data-player-page="${n-1}" aria-label="Page ${n}" ${n===current?'aria-current="page"':''}>${n}</button>`);
 if(last<pages){if(last<pages-1)buttons.push('<span aria-hidden="true">…</span>');buttons.push(nav(String(pages),pages-1,false,`Page ${pages}`))}
 buttons.push(nav('›',current,current===pages,'Next page'));
 buttons.push(nav('»',pages-1,current===pages,'Last page'));
 pager.innerHTML=`<span class="player-page-summary">Showing ${rows.length?state.playerPage*per+1:0}–${Math.min((state.playerPage+1)*per,rows.length)} of ${rows.length.toLocaleString()} · Page ${current} of ${pages}</span><div class="player-page-buttons">${buttons.join('')}</div>`;
 pager.querySelectorAll('[data-player-page]').forEach(button=>button.addEventListener('click',()=>{
  const destination=Number(button.dataset.playerPage);
  if(destination===state.playerPage||destination<0||destination>=pages)return;
  state.playerPage=destination;
  renderPlayerRows();
  const heading=document.querySelector('#playersView .section-heading')||document.querySelector('#playerDatabaseTable');
  if(heading)heading.scrollIntoView({behavior:'instant',block:'start'});
 }));
}
function renderPlayerDatabase(){if(!state.config)return;const controls=$('#playersControls');if(!controls)return;controls.innerHTML=playerControlsHTML();attachMultiEvents(controls);renderPlayerRows()}
function renderTopPlayers(rebuild=true){
 const el=$('#topPlayersPanel');if(!el)return;const id=state.team;if(id==='all'){el.innerHTML='';return}
 const ownMap=state.playerRosterMap[rosterYear()]||{};
 const eligible=eligibleSelectedPositions();
 const rows=playerRows({unfiltered:true,allPositions:true});
 const rankByPosition={};for(const pos of playerPositions){const list=rows.filter(p=>p.pos===pos);let rank=0,prev=null;rankByPosition[pos]=new Map();list.forEach((p,i)=>{if(prev===null||Math.abs(p.metric-prev)>0.00001)rank=i+1;prev=p.metric;rankByPosition[pos].set(p.id,rank)})}
 const mine=rows.filter(p=>eligible.includes(p.pos)&&ownMap[p.id]?.teamId===id);const diag=state.playerOwnershipDiagnostics?.[rosterYear()];
 const missing=selectedYears().filter(y=>!state.playerFiles[y]?.players);
 if(rebuild||!el.querySelector('#rosterPlayerData')){
  el.innerHTML=`<div class="panel-head"><div><div class="eyebrow">THE ROSTER</div><h3>Rostered Players by Position</h3></div><button type="button" class="text-button" id="openPlayerDatabase">Full player database →</button></div>${filterDropdowns(true)}<div class="player-controls"><label>Metric <select id="topPlayerMetric"><option value="total" ${state.playerMetric==='total'?'selected':''}>Total fantasy points</option><option value="average" ${state.playerMetric==='average'?'selected':''}>Average per game</option></select></label></div>${playerPositionButtons()}<p class="muted">All current rostered players (including bench, IR, and taxi). Scoring combines checked weeks from selected seasons; ownership reflects ${rosterYear()}.</p><div id="rosterPlayerData"></div>`;
  attachMultiEvents(el);
  el.querySelector('#topPlayerMetric').onchange=e=>{state.playerMetric=e.target.value;renderTopPlayers(false);renderPlayerRows()};
  el.querySelector('#openPlayerDatabase').onclick=()=>{state.view='players';state.playerTeamsSelected=[id];state.article=null;change();window.scrollTo(0,0)};
 }
 const body=el.querySelector('#rosterPlayerData');if(!body)return;
 body.innerHTML=missing.length?`<p class="muted">Missing player statistics for ${missing.join(', ')}.</p>`:!state.playerWeeks.length?'<p class="muted">Select at least one scoring week.</p>':`<div class="standings-scroll"><table class="standings-table"><thead><tr><th>Player</th><th>Rank</th><th>GP</th><th>Total FP</th><th>FP/G</th></tr></thead><tbody>${mine.map(p=>`<tr><td>${safe(p.name)}</td><td>${safe(p.pos)}${rankByPosition[p.pos]?.get(p.id)||'—'}</td><td>${p.gp}</td><td>${fmt(p.points)}</td><td>${p.gp?fmt(p.average):'—'}</td></tr>`).join('')||`<tr><td colspan="5">${!diag?'Loading Sleeper roster ownership…':diag.missingRosters.length?'Some Sleeper rosters are not mapped; check config.json roster IDs.':`No scored rostered players found for ${safe(teamName(id))}. Verify season and week filters.`}</td></tr>`}</tbody></table></div>`;
}


/* HUSCFFL v24: power indices and decision tools. Computed from completed weekly scoring only. */
const HPI_POS=['QB','RB','WR','TE','DL','LB','DB'];
const HPI_MIN_GP=2;
function hpiPct(values,value){if(!values.length)return 0;return 100*values.filter(x=>x<=value).length/values.length}
function hpiClamp(v){return Math.max(0,Math.min(100,v))}
function hpiMedian(values){const s=[...values].sort((a,b)=>a-b);return s.length?s[Math.floor((s.length-1)/2)]:0}
function hpiPlayerData(){
 const season=String(state.config?.season||'2026'), file=state.playerFiles[season];
 if(!file?.players||!Number(file.weeks))return null;
 if(hpiPlayerData._file===file)return hpiPlayerData._cache;
 const players=[];
 for(const [id,p] of Object.entries(file.players)){
  const pos=normalizePlayerPosition(p.position);if(!pos)continue;
  const weeks=Object.entries(p.weeks||{}).filter(([w,x])=>Number(w)<=Number(file.weeks)&&x?.played).sort((a,b)=>Number(a[0])-Number(b[0]));
  const scores=weeks.map(([,x])=>Number(x.points||0)).filter(Number.isFinite);
  const gp=scores.length;if(!gp)continue;
  const average=scores.reduce((a,b)=>a+b,0)/gp;
  players.push({id,name:p.name||state.transactionNames[id]||id,pos,gp,average,total:scores.reduce((a,b)=>a+b,0),scores,nflTeam:p.team||'FA'});
 }
 const byPos={};HPI_POS.forEach(pos=>{byPos[pos]=players.filter(p=>p.pos===pos&&p.gp>=HPI_MIN_GP).sort((a,b)=>b.average-a.average)});
 const replacement={QB:20,RB:30,WR:45,TE:15,DL:40,LB:40,DB:40};
 for(const player of players){
  const peers=byPos[player.pos], averages=peers.map(x=>x.average);
  const baseline=peers[Math.min((replacement[player.pos]||30)-1,Math.max(0,peers.length-1))]?.average;
  if(player.gp<HPI_MIN_GP||!peers.length||baseline===undefined){player.hpi=null;continue}
  const shrink=Math.min(1,player.gp/4);const adjusted=shrink*player.average+(1-shrink)*baseline;
  const production=hpiPct(averages,adjusted),vor=hpiPct(peers.map(x=>x.average-baseline),adjusted-baseline);
  const sortedScores=[...player.scores].sort((a,b)=>a-b),floor=sortedScores[Math.floor((sortedScores.length-1)*.25)];
  const consistency=hpiClamp(50+50*(Math.max(0,floor)/Math.max(1,player.average)));
  const recent=player.scores.slice(-3),recentAvg=recent.reduce((a,b)=>a+b,0)/recent.length;
  const form=hpiClamp(50+50*(recentAvg-adjusted)/Math.max(1,adjusted));
  const reliable=hpiClamp(100*player.gp/Math.max(4,Number(file.weeks)));
  player.components={production,vor,consistency,form,reliable};
  player.hpi=Number((.40*production+.30*vor+.15*consistency+.10*form+.05*reliable).toFixed(1));
 }
 const positionRanks=new Map();for(const pos of HPI_POS){let prev=null,rank=0;byPos[pos].forEach((q,i)=>{if(prev===null||Math.abs(q.average-prev)>0.00001)rank=i+1;prev=q.average;positionRanks.set(q.id,pos+rank)})}
 const byId=new Map(players.map(x=>[x.id,x]));const result={players,byId,positionRanks,season,weeks:Number(file.weeks),updated:file.updated};hpiPlayerData._file=file;hpiPlayerData._cache=result;return result;
}
function hpiBestLineup(players){
 // Maximum-weight one-to-one assignment: 20 actual league starting slots,
 // eligibility restrictions for FLEX/SFLEX/IDP FLEX, no player double counted.
 const slots=['QB','RB','RB','WR','WR','WR','TE','FLEX','FLEX','SFLEX',
              'DL','DL','DL','LB','LB','LB','DB','DB','DB','IDP_FLEX'];
 const eligible={QB:['QB'],RB:['RB'],WR:['WR'],TE:['TE'],FLEX:['RB','WR','TE'],
                 SFLEX:['QB','RB','WR','TE'],DL:['DL'],LB:['LB'],DB:['DB'],IDP_FLEX:['DL','LB','DB']};
 const roster=players.filter(p=>Number.isFinite(p.hpi));
 const n=slots.length,m=Math.max(n,roster.length);
 // Hungarian assignment (minimization of negative player ratings). Dummy
 // columns represent vacancies; ineligible real-player slots are prohibitively costly.
 const cost=(i,j)=>{
  if(j>roster.length)return 0;
  const p=roster[j-1];return eligible[slots[i-1]].includes(p.pos)?-p.hpi:1000000;
 };
 const u=Array(n+1).fill(0),v=Array(m+1).fill(0),assignment=Array(m+1).fill(0),way=Array(m+1).fill(0);
 for(let i=1;i<=n;i++){
  assignment[0]=i;let j0=0;const minv=Array(m+1).fill(Infinity),used=Array(m+1).fill(false);
  do{
   used[j0]=true;const i0=assignment[j0];let delta=Infinity,j1=0;
   for(let j=1;j<=m;j++){if(used[j])continue;
    const cur=cost(i0,j)-u[i0]-v[j];if(cur<minv[j]){minv[j]=cur;way[j]=j0}
    if(minv[j]<delta){delta=minv[j];j1=j}
   }
   for(let j=0;j<=m;j++){if(used[j]){u[assignment[j]]+=delta;v[j]-=delta}else minv[j]-=delta}
   j0=j1;
  }while(assignment[j0]!==0);
  do{const j1=way[j0];assignment[j0]=assignment[j1];j0=j1}while(j0!==0);
 }
 const starters=[],used=new Set();
 for(let j=1;j<=m;j++){
  const i=assignment[j];if(!i||j>roster.length)continue;
  const p=roster[j-1];if(!eligible[slots[i-1]].includes(p.pos))continue;
  starters.push(p);used.add(p.id);
 }
 return {starters,used};
}
function hpiFranchiseData(pd){
 if(!pd)return null;const owners=state.playerRosterMap[pd.season];if(!owners||state.playerOwnershipDiagnostics?.[pd.season]?.missingRosters?.length)return null;
 const league=state.scoring[pd.season];if(!league||league.error||league.failed||league.unmapped)return null;
 if(hpiFranchiseData._pd===pd&&hpiFranchiseData._owners===owners&&hpiFranchiseData._league===league)return hpiFranchiseData._cache;
 const out=[];
 for(const t of state.config.teams){const own=pd.players.filter(p=>owners[p.id]?.teamId===t.id);if(!own.length)return null;
  const line=hpiBestLineup(own),bench=own.filter(p=>!line.used.has(p.id)&&p.hpi!=null).sort((a,b)=>b.hpi-a.hpi);
  const starter=(line.starters.reduce((sum,p)=>sum+p.hpi,0))/20;
  const depth=bench.length?bench.slice(0,10).reduce((sum,p)=>sum+p.hpi,0)/10:0;
  const weekly=league.rows?.[t.id]||[];if(!weekly.length)return null;
  const avg=weekly.reduce((sum,w)=>sum+Number(w.total||0),0)/weekly.length;
  const recent=weekly.slice(-3).reduce((sum,w)=>sum+Number(w.total||0),0)/Math.min(3,weekly.length);
  out.push({id:t.id,name:t.name,starter,depth,avg,recent,starterCount:line.starters.length,players:own,bench});
 }
 // Fixed scoring reference for within-season analysis; do not claim these are external projections.
 const scoredAvg=out.map(t=>t.avg),recentVals=out.map(t=>t.recent);
 for(const t of out){const seasonPerf=hpiPct(scoredAvg,t.avg),form=hpiPct(recentVals,t.recent);
   t.seasonPerf=seasonPerf;t.form=form;
   t.rating=Number((.45*t.starter+.25*t.depth+.20*seasonPerf+.10*form).toFixed(1));
 }
 out.sort((a,b)=>b.rating-a.rating||b.avg-a.avg);out.forEach((t,i)=>t.rank=i+1);
 hpiFranchiseData._pd=pd;hpiFranchiseData._owners=owners;hpiFranchiseData._league=league;hpiFranchiseData._cache=out;return out;
}
function setupTeamTabs(){
 const panel=$('#teamPanel');if(!panel||panel.hidden)return;
 // Freshly rendered teamPanel: arrange sections in stable, broad-to-specific order.
 const heading=panel.querySelector('.franchise-heading');if(!heading)return;
 const tabs=document.createElement('div');tabs.className='team-tabs';tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','Franchise headquarters sections');
 tabs.innerHTML='<button type="button" role="tab" id="teamTabOverview" data-team-tab="overview">Overview</button><button type="button" role="tab" id="teamTabAnalysis" data-team-tab="analysis">Roster &amp; Analysis</button>';
 heading.after(tabs);
 const overview=document.createElement('div'),analysis=document.createElement('div');overview.id='teamOverview';analysis.id='teamAnalysis';overview.className='team-tab-panel';analysis.className='team-tab-panel';
 overview.setAttribute('role','tabpanel');analysis.setAttribute('role','tabpanel');overview.setAttribute('aria-labelledby','teamTabOverview');analysis.setAttribute('aria-labelledby','teamTabAnalysis');
 const move=(selector,dest)=>{const node=panel.querySelector(selector);if(node)dest.appendChild(node)};
 ['.team-hero','.metrics','.team-details','.h2h-section','.team-transactions','.team-recent-articles'].forEach(sel=>move(sel,overview));
 ['#teamScoring','#teamRankings'].forEach(sel=>move(sel,analysis));
 const quick=document.createElement('nav');quick.className='analysis-quicklinks';quick.setAttribute('aria-label','Roster and analysis sections');
 quick.innerHTML='<a href="#teamScoring">Offense / Defense</a><a href="#teamRankings">Positions</a><a href="#rosterNeeds">Roster Needs</a><a href="#topPlayersPanel">Roster</a><a href="#playerComparisonPanel">Player Comparison</a><a href="#tradePartnerPanel">Trade Partners</a>';
 analysis.prepend(quick);
 for(const [id,title] of [['rosterNeeds','Roster Needs Analyzer'],['playerComparisonPanel','Player Comparison'],['tradePartnerPanel','Trade Partner Finder']]){
  const el=document.createElement('section');el.id=id;el.className='panel team-scoring';el.innerHTML='<h3>'+title+'</h3><p class="muted">Loading player analytics…</p>';
  if(id==='rosterNeeds')analysis.appendChild(el);
  if(id==='playerComparisonPanel')analysis.appendChild(el);
  if(id==='tradePartnerPanel')analysis.appendChild(el);
 }
 const roster=panel.querySelector('#topPlayersPanel');if(roster){analysis.insertBefore(roster,analysis.querySelector('#playerComparisonPanel'));analysis.insertBefore(analysis.querySelector('#rosterNeeds'),roster)}
 panel.append(overview,analysis);
 const selectTab=()=>{const which=state.teamTab==='analysis'?'analysis':'overview';overview.hidden=which!=='overview';analysis.hidden=which!=='analysis';tabs.querySelectorAll('button').forEach(b=>{const active=b.dataset.teamTab===which;b.classList.toggle('active',active);b.setAttribute('aria-selected',String(active));b.tabIndex=active?0:-1;});};
 tabs.addEventListener('click',e=>{const btn=e.target.closest('[data-team-tab]');if(!btn)return;state.teamTab=btn.dataset.teamTab;try{sessionStorage.setItem('huscffl-team-tab',state.teamTab)}catch(err){}selectTab()});selectTab();
 quick.addEventListener('click',e=>{const a=e.target.closest('a');if(!a)return;const target=panel.querySelector(a.getAttribute('href'));if(target){e.preventDefault();target.scrollIntoView({behavior:'smooth',block:'start'});}});
}
function renderPowerAndTools(){
 if(!state.config)return;
 const pd=hpiPlayerData(),teams=hpiFranchiseData(pd),panel=$('#franchisePowerPanel');
 const placeholder='Ratings unavailable until the NFL-wide player statistics export, current roster ownership, and completed matchup scores are available and validated.';
 if(panel){if(!teams){panel.innerHTML='<h3>Franchise Power Rankings · HPI-F</h3><p class="muted">'+placeholder+'</p>'}
 else {
  panel.innerHTML='<h3>Franchise Power Rankings · HPI-F</h3>'+
   '<p class="muted">Competitive-strength estimate: 45% optimized starters, 25% bench depth, 20% season scoring, 10% last-three-week form. Updated from completed data; not official standings or a game prediction.</p>'+
   '<div class="standings-scroll" role="region" aria-label="Franchise power rankings and component grades" tabindex="0"><table class="standings-table hpi-power-table"><thead><tr><th>Power Rank</th><th>Franchise</th><th>HPI-F</th><th>Record</th><th>Lineup</th><th>Depth</th><th>Season Scoring</th><th>Last 3 Weeks</th></tr></thead><tbody>'+
   teams.map(t=>{const roster=state.standings.find(r=>r.teamId===t.id);
    return '<tr class="'+postseasonZone(t.id)+'"><td>'+rankCell(t.rank,t.id,String(state.config.season),'power')+'</td><td><div class="team-cell">'+teamLogoMarkup(t.id,t.name,'table-team-logo')+'<button type="button" class="teamlink" data-power-team="'+safe(t.id)+'">'+safe(t.name)+'</button>'+postseasonBadge(t.id)+'</div></td><td><b>'+t.rating.toFixed(1)+'</b></td><td>'+(roster?roster.wins+'–'+roster.losses:'—')+'</td><td>'+t.starter.toFixed(1)+'</td><td>'+t.depth.toFixed(1)+'</td><td>'+t.seasonPerf.toFixed(1)+'</td><td>'+t.form.toFixed(1)+'</td></tr>';
   }).join('')+'</tbody></table></div><p class="muted">All four component grades use a 0–100 scale. Week-over-week changes compare saved completed-week snapshots; N/A means the historical comparison is not yet available.</p>';
  panel.querySelectorAll('[data-power-team]').forEach(button=>button.addEventListener('click',()=>{
   const teamId=button.dataset.powerTeam;
   if(!state.config.teams.some(t=>t.id===teamId))return;
   state.team=teamId;state.view='teams';state.article=null;change();pageTop();
  }));
 } }
 const rank=$('#teamPowerRank');if(rank)rank.textContent=teams?.find(t=>t.id===state.team)?.rank?('#'+teams.find(t=>t.id===state.team).rank+' / 10'):'—';
 const movement=$('#teamPowerMovement');if(movement)movement.textContent='';
 const needs=$('#rosterNeeds'),comparison=$('#playerComparisonPanel'),partner=$('#tradePartnerPanel');if(!needs&&!comparison&&!partner)return;
 if(!teams||!pd){for(const el of [needs,comparison,partner])if(el)el.innerHTML='<h3>'+safe(el===needs?'Roster Needs Analyzer':el===comparison?'Player Comparison':'Trade Partner Finder')+'</h3><p class="muted">'+placeholder+'</p>';return}
 const own=teams.find(t=>t.id===state.team);if(!own)return;
 const positionStats=(fr,pos)=>{const arr=fr.players.filter(p=>p.pos===pos).sort((a,b)=>b.hpi-a.hpi);return {pos,starters:arr.slice(0,{QB:2,RB:3,WR:4,TE:2,DL:4,LB:4,DB:4}[pos]).reduce((sum,p)=>sum+(p.hpi||0),0)/({QB:2,RB:3,WR:4,TE:2,DL:4,LB:4,DB:4}[pos]),depth:arr.slice({QB:2,RB:3,WR:4,TE:2,DL:4,LB:4,DB:4}[pos],{QB:4,RB:6,WR:7,TE:4,DL:7,LB:7,DB:7}[pos]).reduce((a,p)=>a+(p.hpi||0),0)/Math.max(1,{QB:2,RB:3,WR:3,TE:2,DL:3,LB:3,DB:3}[pos]),count:arr.length};};
 const stats=HPI_POS.map(p=>positionStats(own,p));const rankings=stats.map(x=>({...x,league:teams.map(t=>positionStats(t,x.pos).starters)}));
 const deficits=rankings.map(x=>({...x,leagueMedian:hpiMedian(x.league),gap:x.starters-hpiMedian(x.league)})).sort((a,b)=>a.gap-b.gap);
 if(needs)needs.innerHTML='<h3>Roster Needs Analyzer</h3><p class="muted">Starting strength is compared with the ten-team median; depth is shown separately. All scores are model estimates, not dynasty values.</p><div class="standings-scroll"><table class="standings-table"><thead><tr><th>Position</th><th>Starting strength</th><th>League median</th><th>Gap</th><th>Bench depth</th><th>Players</th></tr></thead><tbody>'+deficits.map(x=>'<tr><td><b>'+x.pos+'</b></td><td>'+x.starters.toFixed(1)+'</td><td>'+x.leagueMedian.toFixed(1)+'</td><td class="'+(x.gap<0?'hpi-need':'')+'">'+(x.gap>=0?'+':'')+x.gap.toFixed(1)+'</td><td>'+x.depth.toFixed(1)+'</td><td>'+x.count+'</td></tr>').join('')+'</tbody></table></div><p class="muted">Priority positions: '+deficits.slice(0,3).map(x=>x.pos).join(', ')+'.</p>';
 if(comparison){const otherChoices=teams.filter(t=>t.id!==state.team);if(!state.comparisonOther||state.comparisonOther===state.team)state.comparisonOther=otherChoices[0]?.id||'';
  const options=otherChoices.map(t=>'<option value="'+safe(t.id)+'" '+(state.comparisonOther===t.id?'selected':'')+'>'+safe(t.name)+'</option>').join('');
  comparison.innerHTML='<h3>Player Comparison · HPI-P</h3><p class="muted">Single ranked list. Blue = your roster, orange = selected franchise, green = unrostered. All ranks are NFL-wide within actual positions.</p><div class="player-controls"><label>Other franchise <select id="comparisonOther">'+options+'</select></label><label>Sort by <select id="comparisonMetric"><option value="average" '+(state.comparisonMetric==='average'?'selected':'')+'>Average PPG</option><option value="total" '+(state.comparisonMetric==='total'?'selected':'')+'>Total FP</option><option value="hpi" '+(state.comparisonMetric==='hpi'?'selected':'')+'>HPI-P</option></select></label><label><input type="checkbox" id="comparisonAvailable" '+(state.comparisonAvailable?'checked':'')+'> Include available players</label></div><div class="hpi-position-filters">'+HPI_POS.map(pos=>'<button type="button" data-hpi-pos="'+pos+'" class="chip '+(state.comparisonPositions.includes(pos)?'on':'')+'">'+pos+'</button>').join('')+'</div><div id="comparisonResults" class="standings-scroll"></div>';
  comparison.querySelector('#comparisonOther').onchange=e=>{state.comparisonOther=e.target.value;renderPowerAndTools()};comparison.querySelector('#comparisonMetric').onchange=e=>{state.comparisonMetric=e.target.value;renderPowerAndTools()};comparison.querySelector('#comparisonAvailable').onchange=e=>{state.comparisonAvailable=e.target.checked;renderPowerAndTools()};
  comparison.querySelectorAll('[data-hpi-pos]').forEach(button=>button.onclick=()=>{const pos=button.dataset.hpiPos;state.comparisonPositions=state.comparisonPositions.includes(pos)?state.comparisonPositions.filter(x=>x!==pos):[...state.comparisonPositions,pos];renderPowerAndTools()});
  const owners=state.playerRosterMap[pd.season]||{},selected=state.comparisonPositions;
  const listing=pd.players.filter(p=>p.hpi!==null&&(!selected.length||selected.includes(p.pos))).map(p=>({...p,category:owners[p.id]?.teamId===state.team?'own':owners[p.id]?.teamId===state.comparisonOther?'other':!owners[p.id]&&state.comparisonAvailable?'available':'hidden'})).filter(p=>p.category!=='hidden').sort((a,b)=>b[state.comparisonMetric]-a[state.comparisonMetric]||a.name.localeCompare(b.name)).slice(0,250);
  comparison.querySelector('#comparisonResults').innerHTML='<table class="standings-table"><thead><tr><th>Player</th><th>Owner</th><th>Position</th><th>Pos rank (PPG)</th><th>HPI-P</th><th>GP</th><th>Total FP</th><th>FP/G</th></tr></thead><tbody>'+listing.map(p=>'<tr class="hpi-'+p.category+'"><td><b>'+safe(p.name)+'</b></td><td>'+safe(p.category==='own'?'My Team':p.category==='other'?teamName(state.comparisonOther):'Available')+'</td><td>'+p.pos+'</td><td>'+safe(pd.positionRanks.get(p.id)||'—')+'</td><td>'+p.hpi.toFixed(1)+'</td><td>'+p.gp+'</td><td>'+fmt(p.total)+'</td><td>'+fmt(p.average)+'</td></tr>').join('')+'</tbody></table><p class="muted">Showing '+listing.length+' matching players sorted by selected metric (maximum 250); minimum two played games for reliable positional ranking.</p>';
 }
 if(partner){const partnerRows=teams.filter(t=>t.id!==state.team).map(t=>{const theirs=HPI_POS.map(p=>positionStats(t,p));const matches=deficits.filter(d=>d.gap<0).map(d=>{const their=theirs.find(x=>x.pos===d.pos);return {pos:d.pos,advantage:their.starters-d.starters}}).filter(x=>x.advantage>0).sort((a,b)=>b.advantage-a.advantage);const reverse=theirs.filter(x=>x.starters<positionStats(own,x.pos).starters).map(x=>x.pos);return {...t,matches,reverse,fit:matches.slice(0,3).reduce((a,b)=>a+b.advantage,0)}}).sort((a,b)=>b.fit-a.fit);
  partner.innerHTML='<h3>Trade Partner Finder</h3><p class="muted">Potential complementary roster strengths, not offers or fairness/market-value estimates. Identify candidates to review with Player Comparison.</p><div class="hpi-partner-grid">'+partnerRows.map(t=>'<div class="detail"><strong>'+safe(t.name)+'</strong><p>May help you at: '+(t.matches.slice(0,3).map(x=>x.pos).join(', ')||'No clear positional match')+'</p><p>Potential reciprocal need: '+(t.reverse.slice(0,3).join(', ')||'Not evident')+'</p><p>Players to review: '+(t.matches.slice(0,2).flatMap(m=>t.players.filter(p=>p.pos===m.pos&&p.hpi!==null).sort((a,b)=>b.hpi-a.hpi).slice(0,2)).map(p=>safe(p.name)+' ('+p.pos+')').join(', ')||'No candidates identified')+'</p><button class="text-button" type="button" data-partner="'+safe(t.id)+'">Compare roster →</button></div>').join('')+'</div>';
  partner.querySelectorAll('[data-partner]').forEach(b=>b.onclick=()=>{state.comparisonOther=b.dataset.partner;renderPowerAndTools();comparison.scrollIntoView({behavior:'smooth',block:'start'})});
 }
}

async function init(){try{const [config,stories]=await Promise.all([fetch('data/config.json').then(r=>{if(!r.ok)throw Error('config.json missing');return r.json()}),fetch('data/stories.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('stories.json missing');return r.json()})]);state.config=config;state.stories=stories;state.playerYears=[state.playerYear];state.playerWeeks=Array.from({length:seasonWeeks(state.playerYear)},(_,i)=>i+1);urlState();setupSelectors();setupMobileNavigation();render();loadRankHistory();loadConstitution();loadLive();loadPostseasonBrackets();setInterval(()=>{if(!document.hidden)loadPostseasonBrackets()},300000);setInterval(loadTransactions,300000);loadPlayerScores();}catch(err){console.error(err);$('#dataStatus').textContent='Unable to load site files. Use GitHub Pages or a local server.'}}
function setupBackToTop(){const b=$('#backToTop');if(!b)return;const update=()=>{b.hidden=window.scrollY<500};window.addEventListener('scroll',update,{passive:true});update();b.addEventListener('click',()=>window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}))}
setupBackToTop();
init();

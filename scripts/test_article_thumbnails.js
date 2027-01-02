#!/usr/bin/env node
const assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const config=JSON.parse(read('data/config.json')),stories=JSON.parse(read('data/stories.json'));
const js=read('assets/app.js'),css=read('assets/styles.css');
const state={config,stories,team:'all',week:'all',type:'all'};
const sandbox={state,document:{createElement:()=>({querySelector:()=>({})})},safe:s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),teamLogoSrc:id=>'assets/team-logos/'+id+'.png',teamName:id=>config.teams.find(t=>t.id===id)?.name,teamLogoMarkup:(id,name,cls)=>'<img class="'+cls+'" src="assets/team-logos/'+id+'.png" alt="'+name+'">',change:()=>{}};
const line=name=>js.split('\n').find(l=>l.startsWith('function '+name+'('));
const begin=js.indexOf('function leagueEditorialThumbnail('),end=js.indexOf('function storyCard(',begin);
vm.runInNewContext(line('articleTeamIds')+'\n'+js.slice(begin,end)+'\n'+line('storyCard'),sandbox);
let league=0,matchup=0,other=0,photos=0;const thumbs=new Set();
for(const a of stories){
 const markup=sandbox.storyCard(a).innerHTML;
 const ids=sandbox.articleTeamIds(a);
 if(!ids.length&&a.teams.includes('all')&&['recap','preview'].includes(a.type)){
  league++;assert(markup.includes('story-image-editorial'),a.id);assert(markup.includes('WEEK '+a.week+' · '+a.type.toUpperCase()),a.id);
  assert(markup.includes('league-editorial-'+a.type),a.id);assert(!markup.includes('class="story-mark"'),a.id);
  const thumbnail=markup.match(/<div class="league-editorial-copy">[\s\S]*?<\/div>/)[0];
  assert(!thumbs.has(thumbnail),a.id+' duplicate descriptive title');thumbs.add(thumbnail);
  const marks=[...markup.matchAll(/class="league-editorial-logo" src="([^"]+)"/g)].map(m=>m[1]);photos+=marks.length;
  assert(marks.length>=2&&marks.length<=10,a.id+' incorrect logo count');
  assert.equal(marks.length,new Set(marks).size,a.id+' duplicate team logo');
  for(const src of marks)assert(fs.existsSync(path.join(root,src)),a.id+' missing '+src);
  if(a.week===17&&a.type==='preview')assert.deepEqual([...marks].sort(),['hou-you-like-that','new-york-noodles','njz-bunniez','seattle-supersonics'].map(x=>'assets/team-logos/'+x+'.png').sort());
 }else if(ids.length){matchup++;assert(markup.includes('story-logo-row'),a.id);assert(!markup.includes('story-image-editorial'),a.id);}
 else{other++;assert(markup.includes('story-mark'),a.id);}
}
assert.equal(league+matchup+other,stories.length);
assert.equal(league,19);
assert(css.includes('.story-image.story-image-editorial:after{content:none}'));
assert(css.includes('grid-template-columns:minmax(0,1fr) auto'));
assert(css.includes('border-radius:7px'));
console.log('PASS: '+league+' unique league thumbnails, '+photos+' existing franchise logo references; '+matchup+' original franchise thumbnails and '+other+' other thumbnails preserved.');

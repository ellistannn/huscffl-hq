#!/usr/bin/env python3
"""Build a historical draft archive from completed Sleeper drafts.
No current-roster ownership is substituted for historical pick recipients.
Usage: python scripts/build_draft_recaps.py [--snapshot-dir /path/to/raw-exports]
With --snapshot-dir, read YEAR-drafts.json, YEAR-rosters.json, YEAR-users.json,
YEAR-picks.json, and YEAR-traded_picks.json for each selected league.
"""
import argparse, json, re, urllib.request
from collections import Counter
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT=Path(__file__).resolve().parents[1]
CONFIG=json.loads((ROOT/'data/config.json').read_text())
API='https://api.sleeper.app/v1'
OFFENSE={'QB','RB','WR','TE'}
DEFENSE={'DL','LB','DB'}
def slug(text):return re.sub(r'[^a-z0-9]+','-',str(text).lower()).strip('-')
def fetch(url):
    req=urllib.request.Request(API+url,headers={'User-Agent':'HUSCFFL-Draft-Archive/1.0','Accept':'application/json'})
    with urllib.request.urlopen(req,timeout=30) as resp:return json.load(resp)
def local_or_live(year,key,url,directory):
    if directory:return json.loads((directory/f'{year}-{key}.json').read_text())
    return fetch(url)
def normalize_position(v):
    p=str(v).upper()
    return {'DE':'DL','DT':'DL','EDGE':'DL','CB':'DB','S':'DB','FS':'DB','SS':'DB'}.get(p,p)
def draft_story(year,draft,picks):
    bypos=Counter(p['position'] for p in picks)
    offense=sum(bypos[pos] for pos in OFFENSE)
    defense=sum(bypos[pos] for pos in DEFENSE)
    transferred=sum(p['team']!=p['originalTeam'] for p in picks)
    teams={t['id']:t['name'] for t in CONFIG['teams']}
    if year=='2025':
        return [
            {'heading':'The beginning of HUSCFFL','text':"Tampa Bay Tyranny opened the startup with Ja’Marr Chase at 1.01. New York selected Josh Allen at 1.02, followed by LALALALA's CeeDee Lamb and Utah's Lamar Jackson. Four quarterbacks, three wide receivers and three running backs went in the opening round — a clear illustration of the league's superflex foundation."},
            {'heading':'Building both sides of the ball','text':f"The 50-round startup used a snake format with a third-round reversal. Managers selected {defense} individual defenders and {offense} offensive players. Linebackers led all positions with {bypos['LB']} selections, followed by defensive backs ({bypos['DB']}) and wide receivers ({bypos['WR']}), reflecting the league's deep IDP requirements."},
            {'heading':'Draft-day movement','text':"Three picks finished with a different franchise than their original draft slot: LALALALA acquired the pick used on Isaac TeSlaa, while Tampa Bay received the picks used on Rashod Bateman and Talanoa Hufanga. The final selection counts were 51 for Tampa Bay, 49 for LA, and 50 for every other franchise."}
        ]
    if year=='2026':
        return [
            {'heading':'A new rookie class','text':"LALALALA led off the rookie draft by selecting Jeremiyah Love, followed by District of Daebak taking Carnell Tate and Utah selecting Fernando Mendoza. The first round also included three individual defensive players: Sonny Styles, Rueben Bain and Arvell Reese."},
            {'heading':'The balance of the draft','text':f"The five-round linear draft added {offense} offensive players and {defense} individual defenders. Wide receiver was the most selected position ({bypos['WR']}), ahead of defensive back ({bypos['DB']}) and running back ({bypos['RB']}). Quarterbacks and tight ends each accounted for {bypos['QB']} picks."},
            {'heading':'Traded draft capital','text':f"{transferred} selections were made by a franchise other than the original slot holder. LALALALA used Tampa Bay's original first-round slot on Arvell Reese, and Daebak used New York's original first-round slot on Kenyon Sadiq. Houston, Seattle and Daebak finished with six selections each; New York's first pick came at 2.02."}
        ]
    first=picks[0]
    return [{'heading':'Draft overview','text':f"{teams[first['team']]} selected {first['name']} first overall. The completed draft contained {len(picks)} picks, including {offense} offensive players, {defense} individual defenders and {transferred} selections made from another franchise's original slot."}]

def build(year,league_id,directory):
    get=lambda key,url:local_or_live(year,key,url,directory)
    drafts=get('drafts',f'/league/{league_id}/drafts')
    completed=[d for d in drafts if d.get('status')=='complete']
    if not completed:return []
    # The current HUSCFFL archive covers one completed draft per season.
    if len(completed)!=1:raise ValueError(f'{year}: multiple completed drafts; resolve draft archive explicitly')
    d=completed[0];did=str(d['draft_id'])
    rosters=get('rosters',f'/league/{league_id}/rosters')
    users={str(u['user_id']):u for u in get('users',f'/league/{league_id}/users')}
    known={t['id'] for t in CONFIG['teams']}
    owner_to_team={};rid_to_team={}
    overrides=CONFIG.get('rosterOverrides',{}) if year==str(CONFIG['season']) else CONFIG.get('historicalRosterOverrides',{}).get(year,{})
    for r in rosters:
        rid=str(r['roster_id']);oid=str(r['owner_id'])
        label=slug(users[oid].get('metadata',{}).get('team_name',''))
        tid=next((k for k,v in overrides.items() if str(v)==rid),None) or (label if label in known else None)
        if tid not in known:raise ValueError(f'{year}: unmapped roster {rid}, {label}')
        if label in known and tid!=label:raise ValueError(f'{year}: conflicting franchise mapping for roster {rid}')
        owner_to_team[oid]=tid;rid_to_team[rid]=tid
    if set(rid_to_team.values())!=known:raise ValueError(f'{year}: incomplete franchise mapping')
    slots={int(slot):owner_to_team[str(owner)] for owner,slot in d['draft_order'].items()}
    size=len(known);rounds=int(d['settings']['rounds'])
    if sorted(slots)!=list(range(1,size+1)):raise ValueError('Invalid draft slot assignment')
    raw=get('picks',f'/draft/{did}/picks')
    picks=[]
    for p in sorted(raw,key=lambda x:int(x['pick_no'])):
        m=p.get('metadata') or {};team=rid_to_team[str(p['roster_id'])]
        if p.get('picked_by') and owner_to_team.get(str(p['picked_by'])) not in (None,team):
            raise ValueError(f'{year}: draft pick recipient mismatch at {p["pick_no"]}')
        name=' '.join(filter(None,(m.get('first_name'),m.get('last_name')))).strip()
        position=normalize_position(m.get('position',''))
        if not name or position not in OFFENSE|DEFENSE:raise ValueError(f'{year}: missing draft metadata at {p["pick_no"]}')
        pickno=int(p['pick_no']); rnd=int(p['round'])
        if rnd!=(pickno-1)//size+1:raise ValueError('Pick/round inconsistency')
        picks.append({'pick':pickno,'round':rnd,'inRound':(pickno-1)%size+1,'slot':int(p['draft_slot']),'playerId':str(p['player_id']),'name':name,'position':position,'nflTeam':m.get('team') or 'FA','team':team,'originalTeam':slots[int(p['draft_slot'])]})
    if len(picks)!=rounds*size or [p['pick'] for p in picks]!=list(range(1,rounds*size+1)):raise ValueError(f'{year}: incomplete draft archive')
    if len({p['playerId'] for p in picks})!=len(picks):raise ValueError(f'{year}: duplicate selections')
    # A traded-picks endpoint can contain picks later returned to the original franchise.
    # Use the original slot vs. actual recipient to report final transferred selections.
    trade_records=get('traded_picks',f'/draft/{did}/traded_picks')
    kind='Startup Draft' if int(d['settings'].get('player_type',0))==0 else 'Rookie Draft'
    result={'season':int(year),'draftId':did,'title':f'{year} {kind}','kind':kind,'format':str(d['type']),'reversalRound':int(d['settings'].get('reversal_round',0)) if d['type']=='snake' else 0,'startedAt':int(d['start_time']),'completedAt':int(d['last_picked']),'completedDate':datetime.fromtimestamp(d['last_picked']/1000,ZoneInfo('America/New_York')).date().isoformat(),'rounds':rounds,'teamCount':size,'tradeRecordCount':len(trade_records),'source':f'https://sleeper.com/draft/nfl/{did}','picks':picks}
    result['recap']=draft_story(year,d,picks)
    return [result]
def main():
    parser=argparse.ArgumentParser();parser.add_argument('--snapshot-dir',type=Path);args=parser.parse_args()
    # Build all configured, completed drafts; refuse to replace an existing archive
    # if an earlier completed draft unexpectedly disappears.
    results=[]
    for year,league_id in sorted(CONFIG['leagueIds'].items()):
        results+=build(year,str(league_id),args.snapshot_dir)
    if not results:raise ValueError('No completed drafts found')
    out=ROOT/'data/draft-recaps.json'
    if out.exists():
        existing={d['draftId'] for d in json.loads(out.read_text())['drafts']}
        if not existing.issubset({d['draftId'] for d in results}):raise ValueError('Historical draft missing; archive not overwritten')
    out.write_text(json.dumps({'schema':1,'drafts':results},ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
    print(f'Published {len(results)} completed drafts, {sum(len(d["picks"]) for d in results)} selections.')
if __name__=='__main__':main()

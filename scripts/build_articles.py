#!/usr/bin/env python3
"""Compile user-authored articles/*.md to data/stories.json (standard library only)."""
from pathlib import Path
import json, re, html, datetime

ROOT = Path(__file__).resolve().parents[1]
TEAMS = {t['id'] for t in json.loads((ROOT/'data/config.json').read_text())['teams']}
ALLOWED_TYPES = {'recap', 'preview', 'feature'}

def inline(text):
    s = html.escape(text)
    s = re.sub(r'\[([^\]]+)\]\((https?://[^\s)]+)\)', lambda m: f'<a href="{html.escape(m.group(2), quote=True)}" rel="noopener noreferrer">{m.group(1)}</a>', s)
    s = re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', s)
    s = re.sub(r'(?<!\*)\*([^*\n]+)\*(?!\*)', r'<em>\1</em>', s)
    s = re.sub(r'`([^`\n]+)`', r'<code>\1</code>', s)
    return s


WEEK10_STATS = json.loads((ROOT/'data/week10_preview_visuals.json').read_text(encoding='utf-8'))

def week10_chart_html(team_a, team_b):
    """Responsive, accessible historical charts using only validated export data."""
    a, b = WEEK10_STATS[team_a], WEEK10_STATS[team_b]
    tnames = [a['name'], b['name']]
    def bars(entries, maxvalue, kind):
        result = []
        for idx, (label, value) in enumerate(entries):
            width = max(0, min(100, 100 * float(value) / maxvalue))
            cls = "w10-team-a" if idx == 0 else "w10-team-b"
            result.append(
                f'<div class="w10-barrow"><span class="w10-barname">{html.escape(label)}</span>'
                f'<span class="w10-bartrack"><span class="w10-barfill {cls}" style="width:{width:.2f}%"></span></span>'
                f'<strong class="w10-barvalue">{value:.2f}</strong></div>'
            )
        return ''.join(result)
    trend = []
    for week in (7, 8, 9):
        trend.append(f'<div class="w10-subhead">Week {week}</div>')
        trend.append(bars([(tnames[0], a['weekly'][str(week)]), (tnames[1], b['weekly'][str(week)])], 360, 'trend'))
    splits = []
    for label, metric in (("Offensive starters", "offense"), ("Defensive starters", "defense")):
        splits.append(f'<div class="w10-subhead">{label}</div>')
        splits.append(bars([(tnames[0], a[metric]), (tnames[1], b[metric])], 200, metric))
    return (
        '<section class="w10-visuals" aria-label="Week 10 matchup historical scoring visualizations">'
        '<div class="w10-chart"><h4>Recent Scoring Form</h4>'
        '<p class="w10-chart-caption">Fantasy points scored in Weeks 7–9</p>'
        + ''.join(trend) + '</div>'
        '<div class="w10-chart"><h4>Week 9: Offense vs. Defense</h4>'
        '<p class="w10-chart-caption">Points from the 10 offensive and 10 defensive starters</p>'
        + ''.join(splits) + '</div>'
        '<p class="w10-footnote">Historical results only; these are not Week 10 projections.</p>'
        '</section>'
    )


WEEK10_RECAP = json.loads((ROOT/'data/week10_recap_scoring.json').read_text(encoding='utf-8'))

def week10_recap_chart(which):
    items = WEEK10_RECAP
    title = 'WEEK 10 · ALL-TEAM SCORING'
    field = 'score'
    if which == 'offense':
        items = sorted(items, key=lambda x:-x['offense'])[:3]
        field = 'offense'; title = 'WEEK 10 · TOP 3 OFFENSES'
    elif which == 'defense':
        items = sorted(items, key=lambda x:-x['defense'])[:3]
        field = 'defense'; title = 'WEEK 10 · TOP 3 DEFENSES'
    elif which.startswith('matchup:'):
        ident = which[8:]
        pair = {
            '2026-week-10-okc-utah': ('Good Things We OKC!','Utah Yetis'),
            '2026-week-10-noodles-dallas': ('New York Noodles','Dalla Dalla Dallas'),
            '2026-week-10-bunniez-hou': ('NJz Bunniez','HOU You Like That'),
            '2026-week-10-tampa-lalalala': ('Tampa Bay Tyranny','LALALALA'),
            '2026-week-10-seattle-daebak': ('Seattle Supersonics','District of Daebak')
        }.get(ident)
        if pair is None: raise ValueError('Invalid matchup chart '+ident)
        items = [x for n in pair for x in WEEK10_RECAP if x['name']==n]
        title = 'WEEK 10 · MATCHUP SCORING'
    elif which != 'overall':
        raise ValueError('Invalid Week 10 chart '+which)
    maximum = max(x[field] for x in items) * 1.05
    graph = [f'<div class="wk9-chart" role="img" aria-label="{html.escape(title)}"><div class="wk9-chart-title">{html.escape(title)}</div>']
    for item in items:
        v = item[field]
        graph.append(f'<div class="wk9-chart-row"><span class="wk9-chart-name">{html.escape(item["name"])}</span><span class="wk9-chart-track"><span class="wk9-chart-fill" style="width:{100*v/maximum:.2f}%"></span></span><strong class="wk9-chart-value">{v:.2f}</strong></div>')
    graph.append('</div>')
    if which.startswith('matchup:'):
        graph.append('<p><strong>Where the points came from:</strong> Week 10 starting offense and defense.</p>')
        for metric,label in (('offense','OFFENSE'),('defense','DEFENSE')):
            graph.append(f'<div class="wk9-chart"><div class="wk9-chart-title">{label}</div>')
            limit=max(x[metric] for x in items)*1.05
            for item in items:
                v=item[metric]
                graph.append(f'<div class="wk9-chart-row"><span class="wk9-chart-name">{html.escape(item["name"])}</span><span class="wk9-chart-track"><span class="wk9-chart-fill" style="width:{100*v/limit:.2f}%"></span></span><strong class="wk9-chart-value">{v:.2f}</strong></div>')
            graph.append('</div>')
    return ''.join(graph)


WEEK11_PREVIEW = json.loads((ROOT/'data/week11_preview_snapshot.json').read_text(encoding='utf-8'))
WEEK11_MATCHUPS = {
    'noodles-daebak': ('New York Noodles 🍜', 'District of Daebak'),
    'tyranny-seattle': ('Tampa Bay Tyranny ☠️', 'Seattle Supersonics'),
    'hou-lalalala': ('HOU You Like That', 'LALALALA 🍒'),
    'okc-dallas': ('Good Things We OKC!', 'Dalla Dalla Dallas'),
    'bunniez-utah': ('NJz Bunniez', 'Utah Yetis'),
}

def week11_bars(title, rows, ceiling):
    parts=[f'<div class="wk9-chart" role="img" aria-label="{html.escape(title,quote=True)}"><div class="wk9-chart-title">{html.escape(title)}</div>']
    for name, value in rows:
        pct=max(0,min(100,100*value/ceiling))
        parts.append(f'<div class="wk9-chart-row"><span class="wk9-chart-name">{html.escape(name)}</span><span class="wk9-chart-track"><span class="wk9-chart-fill" style="width:{pct:.2f}%"></span></span><strong class="wk9-chart-value">{value:.2f}</strong></div>')
    parts.append('</div>');return ''.join(parts)

def week11_compare(key):
    a,b=WEEK11_MATCHUPS[key]; A,B=WEEK11_PREVIEW[a],WEEK11_PREVIEW[b]
    recent=[]
    for week in [8,9,10]:
        for x in [A,B]:
            v=next(v['points'] for v in x['recent'] if v['week']==week)
            recent.append((f"W{week} · {x['name']}",v))
    out=['<section aria-label="Week 11 preview historical scoring charts">',week11_bars('WEEKS 8–10 · SCORING FORM',recent,340)]
    out.append(week11_bars('WEEK 10 · OFFENSE',[(x['name'],x['offense']) for x in [A,B]],200))
    out.append(week11_bars('WEEK 10 · DEFENSE',[(x['name'],x['defense']) for x in [A,B]],200))
    out.append('<p><em>These are historical scoring comparisons, not Week 11 projections.</em></p></section>')
    return ''.join(out)

def week11_bye_exposure():
    ranked=sorted(WEEK11_PREVIEW.values(),key=lambda v:-len(v['prior_starting_byes']))
    out=[f'<div class="wk9-chart" role="img" aria-label="Bye-exposed Week 10 starters across all 10 franchises"><div class="wk9-chart-title">BYEPOCALYPSE · LAST WEEK’S STARTERS AT RISK</div>']
    for team in ranked:
        n=len(team['prior_starting_byes']);out.append(f'<div class="wk9-chart-row"><span class="wk9-chart-name">{html.escape(team["name"])}</span><span class="wk9-chart-track"><span class="wk9-chart-fill" style="width:{100*n/10:.2f}%"></span></span><strong class="wk9-chart-value">{n} / 20</strong></div>')
    out.append('</div><p><em>Count of players started in Week 10 whose NFL teams are on Week 11 bye. Not a forecast of the submitted Week 11 lineup.</em></p>');return ''.join(out)


RECAP_SCORECARDS = {9: [('new-york-noodles', 302.25, 'good-things-we-okc', 199.8), ('lalalala', 280.81, 'district-of-daebak', 223.85), ('utah-yetis', 248.34, 'hou-you-like-that', 198.74), ('njz-bunniez', 281.69, 'tampa-bay-tyranny', 263.1), ('seattle-supersonics', 274.74, 'dalla-dalla-dallas', 202.64)], 10: [('new-york-noodles', 213.16, 'dalla-dalla-dallas', 204.79), ('seattle-supersonics', 249.3, 'district-of-daebak', 230.51), ('tampa-bay-tyranny', 267.08, 'lalalala', 248.04), ('njz-bunniez', 298.92, 'hou-you-like-that', 236.58), ('good-things-we-okc', 186.3, 'utah-yetis', 185.67)]}
TEAM_LABELS = {t['id']:t['name'] for t in json.loads((ROOT/'data/config.json').read_text())['teams']}
def style_legacy_matchup_cards(markup):
    """Apply self-contained styles only to the two legacy matchup-card generators."""
    card_style = 'display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;column-gap:8px;padding:14px 10px;margin:10px 0;border:1px solid #e1e6ef;border-radius:12px;background:#f8fafc;color:#151c30;max-width:100%;box-sizing:border-box'
    side_style = 'display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:5px;min-width:0;font-size:13px;line-height:1.3;font-weight:600;overflow-wrap:anywhere'
    center_style = 'font-size:12px;line-height:1.25;font-weight:700;color:#657087;text-align:center;max-width:85px;overflow-wrap:anywhere'
    for classname in ('recap-scorecard', 'w11-matchup-line'):
        markup = markup.replace(f'<div class="{classname}">', f'<div class="{classname}" style="{card_style}">')
    for classname in ('recap-scoreteam', 'side'):
        markup = markup.replace(f'<div class="{classname}">', f'<div class="{classname}" style="{side_style}">')
    for classname in ('recap-score-vs', 'score'):
        markup = markup.replace(f'<span class="{classname}">', f'<span class="{classname}" style="{center_style}">')
    markup = markup.replace('<strong>', '<strong style="font-size:19px;line-height:1.15;font-variant-numeric:tabular-nums">')
    logo_attrs = ' width="48" height="48" style="display:block;width:48px;height:48px;max-width:100%;object-fit:contain;flex:none;border-radius:14px;background:#fff;border:1px solid #e1e6ef;box-shadow:0 3px 8px #00000012;box-sizing:border-box"'
    markup = re.sub(r'(<img loading="lazy" src="assets/team-logos/[^"]+" alt="[^"]+")>', r'\1'+logo_attrs+'>', markup)
    return markup


def recap_scorecards(week):
    blocks = ['<section class="recap-scorecards" aria-label="Week %s matchup scores with franchise logos">' % week]
    for a,score_a,b,score_b in RECAP_SCORECARDS[week]:
        name_a, name_b = TEAM_LABELS[a], TEAM_LABELS[b]
        blocks.append('<div class="recap-scorecard">'
            +f'<div class="recap-scoreteam"><img loading="lazy" src="assets/team-logos/{a}.png" alt="{html.escape(name_a,quote=True)} logo"><span>{html.escape(name_a)}</span><strong>{score_a:.2f}</strong></div>'
            +'<span class="recap-score-vs">FINAL</span>'
            +f'<div class="recap-scoreteam"><img loading="lazy" src="assets/team-logos/{b}.png" alt="{html.escape(name_b,quote=True)} logo"><span>{html.escape(name_b)}</span><strong>{score_b:.2f}</strong></div>'
            +'</div>')
    return style_legacy_matchup_cards(''.join(blocks)+'</section>')


W11W12 = json.loads((ROOT/'data/week11_recap_week12_preview.json').read_text(encoding='utf-8'))
W11_TEAMS={str(x['id']):x for x in W11W12['teams']}
HOLIDAY_GAMES=[('THANKSGIVING EVE · WED NOV 25','GB at LAR','8:00 PM ET'),('THANKSGIVING DAY · THU NOV 26','CHI at DET','1:00 PM ET'),('THANKSGIVING DAY · THU NOV 26','PHI at DAL','4:30 PM ET'),('THANKSGIVING DAY · THU NOV 26','KC at BUF','8:20 PM ET'),('BLACK FRIDAY · FRI NOV 27','DEN at PIT','3:00 PM ET')]
def w11_bars(title, pairs):
    ceiling=max((float(score) for _,score in pairs),default=1)*1.05 or 1
    parts=[f'<div class="wk9-chart" role="img" aria-label="{html.escape(title,quote=True)}"><div class="wk9-chart-title">{html.escape(title)}</div>']
    for name,score in pairs:
        width=100*float(score)/ceiling
        parts.append(f'<div class="wk9-chart-row"><span class="wk9-chart-name">{html.escape(name)}</span><span class="wk9-chart-track"><span class="wk9-chart-fill" style="width:{width:.2f}%"></span></span><strong class="wk9-chart-value">{score:.2f}</strong></div>')
    return ''.join(parts)+'</div>'
def w11_charts(which,first=None,second=None):
    allteams=W11W12['teams']
    if which in ('overall','offense','defense'):
        field={'overall':'score','offense':'offense','defense':'defense'}[which]
        top=sorted(allteams,key=lambda t:-t[field])[:(10 if field=='score' else 3)]
        return w11_bars('WEEK 11 · '+('TOTAL SCORING' if field=='score' else 'TOP 3 '+field.upper()),[(t['name'],t[field]) for t in top])
    a,b=W11_TEAMS[first],W11_TEAMS[second]
    if which=='recap':
        return (w11_bars('WEEK 11 · FINAL POINTS',[(t['name'],t['score']) for t in (a,b)])
           +w11_bars('OFFENSE · STARTERS',[(t['name'],t['offense']) for t in (a,b)])
           +w11_bars('DEFENSE · STARTERS',[(t['name'],t['defense']) for t in (a,b)]))
    if which=='preview':
        r=[]
        for wk in (9,10,11):
            r.extend([(f'W{wk} · {t["name"]}',t['last3'][str(wk)]) for t in (a,b)])
        return (w11_bars('WEEKS 9–11 · SCORING FORM',r)
           +w11_bars('WEEK 11 · OFFENSE',[(t['name'],t['offense']) for t in (a,b)])
           +w11_bars('WEEK 11 · DEFENSE',[(t['name'],t['defense']) for t in (a,b)])
           +'<p><em>Historical values, not a Week 12 projection.</em></p>')
    raise ValueError('Invalid W11/W12 visual '+which)
def holiday_games_html():
    return ('<div class="holiday-ribbon">THANKSGIVING RIVALRY WEEK · WEDNESDAY TO MONDAY · FIVE NFL GAME DAYS</div>'
            +'<div class="holiday-game-grid">'+''.join('<div class="holiday-game"><strong>'+html.escape(day)+'</strong>'+html.escape(team)+'<br>'+html.escape(time)+'</div>' for day,team,time in HOLIDAY_GAMES)+'</div>')
def w11_cards(items,week):
    def card(a,b,scorea=None,scoreb=None):
        na,nb=W11_TEAMS[str(a)],W11_TEAMS[str(b)]
        value=f'<span class="score">{scorea:.2f} – {scoreb:.2f}</span>' if scorea is not None else '<span class="score">RIVALRY</span>'
        return ('<div class="w11-matchup-line"><div class="side"><img loading="lazy" src="assets/team-logos/'+na['slug']+'.png" alt="'+html.escape(na['name'],quote=True)+' logo"><span>'+html.escape(na['name'])+'</span></div>'+value+'<div class="side"><img loading="lazy" src="assets/team-logos/'+nb['slug']+'.png" alt="'+html.escape(nb['name'],quote=True)+' logo"><span>'+html.escape(nb['name'])+'</span></div></div>')
    return style_legacy_matchup_cards('<section aria-label="Week '+str(week)+' franchise matchups">'+''.join(card(x['a'],x['b'],x.get('score_a'),x.get('score_b')) for x in items)+'</section>')

W12W13 = json.loads((ROOT/'data/week12_recap_week13_preview.json').read_text(encoding='utf-8'))

def w12_cards(pairs, final):
    out=[]
    for a,b in pairs:
        A,B=(W12W13['teams'][x] for x in (a,b))
        def side(k,t):
            return f'<div class="side"><img loading="lazy" src="assets/team-logos/{k}.png" alt="{html.escape(t["name"],quote=True)} logo"><span>{html.escape(t["name"])}</span></div>'
        score=f'{A["score"]:.2f} – {B["score"]:.2f}' if final else f'{A["record"]} vs {B["record"]}'
        out.append('<div class="w11-matchup-line">'+side(a,A)+'<span class="score">'+score+'</span>'+side(b,B)+'</div>')
    return style_legacy_matchup_cards('<section aria-label="Franchise matchups">'+''.join(out)+'</section>')

def w12_bars(title, pairs):
    # Existing edition charts have local styles to remain visible without site CSS.
    ceiling=max((float(v) for _,v in pairs),default=1)*1.05 or 1
    out=[f'<figure style="margin:24px 0;padding:16px;background:#f8fafc;border:1px solid #dce4ee;border-radius:12px"><figcaption style="font-size:15px;font-weight:800;color:#172942;margin-bottom:14px">{html.escape(title)}</figcaption>']
    for name,v in pairs:
        out.append(f'<div style="margin:10px 0"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px;font-size:13px;line-height:1.4;color:#24364d"><span>{html.escape(name)}</span><strong style="white-space:nowrap">{v:.2f}</strong></div><div style="height:10px;background:#e5ebf1;border-radius:5px;margin-top:4px;overflow:hidden"><div style="display:block;height:10px;width:{max(0,100*v/ceiling):.2f}%;background:#245a91;border-radius:5px"></div></div></div>')
    return ''.join(out)+'</figure>'

def w12_visual(key):
    t=W12W13['teams']
    if key=='efficiency-all':
        return w12_bars('WEEK 12 · ACTUAL / OPTIMAL POINTS',[(f'{x["name"]} · {label}',x[field]) for x in sorted(t.values(),key=lambda x:-x['score']) for label,field in [('actual','score'),('optimal','optimal')]])
    if key=='bye-all':
        return w12_bars('WEEK 13 · BYE EXPOSURE (W12 POINTS)',[(x['name'],x['bye_points']) for x in sorted(t.values(),key=lambda x:-x['bye_points'])])
    if key.startswith('drivers:'):
        _,a,b=key.split(':'); A,B=t[a],t[b]
        return w12_bars('WEEK 12 · TOP STARTERS',[(f'{x["name"]} · {p["name"]}',p['points']) for x in (A,B) for p in x['top_players']])+w12_bars('WEEK 12 · ACTUAL / OPTIMAL POINTS',[(f'{x["name"]} · {label}',x[field]) for x in (A,B) for label,field in [('actual','score'),('optimal','optimal')]])
    if key.startswith('exposure:'):
        _,a,b=key.split(':'); A,B=t[a],t[b]
        return w12_bars('WEEK 13 · BYE EXPOSURE (W12 POINTS)',[(x['name'],x['bye_points']) for x in (A,B)])+w12_bars('SEASON VS RECENT SCORING AVERAGE',[(f'{x["name"]} · {label}',x[field]) for x in (A,B) for label,field in [('season','season_avg'),('last 3','recent_avg')]])
    if key=='recap-all':
        return w12_cards(W12W13['matchups'],True)+''.join(w12_bars(title,[(x['name'],x[field]) for x in sorted(t.values(),key=lambda x:-x[field])[:limit]]) for title,field,limit in [('WEEK 12 · SCORING','score',10),('WEEK 12 · TOP 3 OFFENSES','offense',3),('WEEK 12 · TOP 3 DEFENSES','defense',3)])
    if key=='preview-all':
        return w12_cards(W12W13['upcoming'],False)
    mode,a,b=key.split(':'); A,B=t[a],t[b]
    out=w12_cards([(a,b)],mode=='recap')
    if mode=='recap':
        out+=w12_bars('WEEK 12 · TOTAL POINTS',[(x['name'],x['score']) for x in (A,B)])
    else:
        out+=w12_bars('WEEKS 10–12 · SCORING FORM',[(f'W{w} · {x["name"]}',x['recent'][str(w)]) for w in (10,11,12) for x in (A,B)])
    out+=w12_bars('WEEK 12 · OFFENSIVE STARTERS',[(x['name'],x['offense']) for x in (A,B)])
    out+=w12_bars('WEEK 12 · DEFENSIVE STARTERS',[(x['name'],x['defense']) for x in (A,B)])
    if mode=='preview': out+='<p><em>Historical scoring, not Week 13 projections.</em></p>'
    return out


def edition_graphic(key):
    """Self-contained responsive SVG: no external stylesheet or chart library."""
    import math
    t=W12W13['teams']; parts=key.split(':'); kind=parts[0]; a,b=(parts[1:] if len(parts)==3 else (None,None))
    palette=['#245a91','#b64b65','#27826d','#bb8033']; esc=lambda x:html.escape(str(x),quote=True)
    def frame(title,subtitle,h,body,desc):
        return (f'<figure style="margin:24px 0;padding:0;max-width:100%;"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 {h}" role="img" aria-label="{esc(title)}" style="display:block;width:100%;height:auto;background:#f8fafc;border:1px solid #dce4ee;border-radius:12px;font-family:Arial,sans-serif;overflow:hidden;"><title>{esc(title)}</title><desc>{esc(desc)}</desc><rect width="680" height="{h}" fill="#f8fafc" rx="12"/><text x="22" y="30" fill="#172942" font-size="20" font-weight="700">{esc(title)}</text><text x="22" y="52" fill="#53647a" font-size="13">{esc(subtitle)}</text>{body}<text x="22" y="{h-12}" fill="#65748a" font-size="11" letter-spacing="1">HUSCFFL  /  2026 SEASON  /  SLEEPER EXPORT</text></svg></figure>')
    def label(x,y,s,sz=13,fill='#24364d',anchor='start',weight=400):
        return f'<text x="{x}" y="{y}" font-size="{sz}" fill="{fill}" text-anchor="{anchor}" font-weight="{weight}">{esc(s)}</text>'
    def bars(title,subtitle,rows,limit=None):
        # Rows: label, value, color. Leave enough room for names, even on narrow layouts.
        mx=limit or max(1,max(v for _,v,_ in rows))*1.08; h=90+len(rows)*47; out=[]
        for i,(n,v,c) in enumerate(rows):
            y=75+i*47; width=max(0,636*v/mx)
            out += [label(22,y,n,15,weight=600),label(658,y,f'{v:.2f}',15,anchor='end',weight=700),f'<rect x="22" y="{y+8}" width="636" height="11" rx="5" fill="#e5ebf1"/>',f'<rect x="22" y="{y+8}" width="{min(636,width):.2f}" height="11" rx="5" fill="{c}"/>']
        return frame(title,subtitle,h,''.join(out),'; '.join(f'{n}: {v:.2f}' for n,v,_ in rows))
    def grouped(title,subtitle,categories,series):
        # Rows grouped by category; bars share a zero baseline.
        mx=max(1,max(v for _,vals,_ in series for v in vals))*1.08; h=111+len(categories)*(29+28*len(series));out=[]
        for j,(n,_,c) in enumerate(series):
            x=22+j*325;out.extend([f'<rect x="{x}" y="68" width="12" height="12" rx="2" fill="{c}"/>',label(x+19,79,n,14,weight=600)])
        for i,cat in enumerate(categories):
            y=103+i*(29+28*len(series));out.append(label(22,y,cat,14,weight=700))
            for j,(_,vals,c) in enumerate(series):
                v=vals[i];yy=y+9+j*28;w=max(0,570*v/mx);out.extend([f'<rect x="22" y="{yy}" width="570" height="17" rx="4" fill="#e5ebf1"/>',f'<rect x="22" y="{yy}" width="{w:.2f}" height="17" rx="4" fill="{c}"/>',label(658,yy+14,f'{v:.2f}',14,anchor='end',weight=700)])
        return frame(title,subtitle,h,''.join(out),'; '.join(f'{cat}: '+', '.join(f'{n} {vals[i]:.2f}' for n,vals,c in series) for i,cat in enumerate(categories)))
    if a:
        A,B=t[a],t[b]; names=[A['name'],B['name']]
        if kind=='form':
            h=350;out=[]; lo=0;hi=math.ceil(max(A['history']+B['history'])/50)*50; xx=lambda i:45+i*55;yy=lambda v:270-v/hi*178
            for v in range(0,hi+1,100):
                y=yy(v);out.extend([f'<line x1="45" y1="{y}" x2="650" y2="{y}" stroke="#dbe3ed"/>',label(39,y+4,v,11,anchor='end')])
            for j,X in enumerate([A,B]):
                c=palette[j];out.extend([f'<circle cx="{24+j*325}" cy="72" r="5" fill="{c}"/>',label(36+j*325,77,X['name'],14,weight=700),f'<polyline points="'+ ' '.join(f'{xx(i)},{yy(v):.1f}' for i,v in enumerate(X['history']))+f'" stroke="{c}" stroke-width="3" fill="none" stroke-linejoin="round"/>'])
                for i,v in enumerate(X['history']):out.append(f'<circle cx="{xx(i)}" cy="{yy(v):.1f}" r="3.5" fill="{c}"><title>Week {i+1}: {v:.2f}</title></circle>')
            for i in range(12):out.append(label(xx(i),289,i+1,12,anchor='middle'))
            out.append(label(347,312,'NFL week',13,anchor='middle'))
            return frame('The season in 12 games','Weekly fantasy points • completed weeks only',h,''.join(out),'; '.join(X['name']+': '+', '.join(str(v) for v in X['history']) for X in [A,B]))
        if kind=='slots':
            cats=list(A['slot_totals']); return grouped('The positional battle','Week 12 actual points by starting roster slot',cats,[(X['name'],[X['slot_totals'][c] for c in cats],palette[i]) for i,X in enumerate([A,B])])
        if kind=='efficiency':return grouped('Actual vs. available ceiling','Calculated optimal lineup is a hindsight benchmark',['Actual score','Optimal score','Unrealized points'],[(X['name'],[X['score'],X['optimal'],X['optimal']-X['score']],palette[i]) for i,X in enumerate([A,B])])
        if kind=='players':return bars('Six standout starters','Week 12 individual fantasy points',[(p['name']+' · '+X['name'],p['points'],palette[i]) for i,X in enumerate([A,B]) for p in X['top_players']])
        if kind=='windows':return grouped('When the points could arrive','Week 12 points grouped by Week 13 NFL kickoff window',[v['label'] for v in A['windows']],[(X['name'],[v['points'] for v in X['windows']],palette[i]) for i,X in enumerate([A,B])])
        if kind=='bye':return bars('Production to replace','Week 12 starters on NFL byes • not projected lost points',[(X['name']+f' ({len(X["bye_players"])} starters)',X['bye_points'],palette[i]) for i,X in enumerate([A,B])])
        if kind=='distribution':
            # Simple frequency histogram with four fixed score bands.
            cats=['Below 200','200–239.99','240–269.99','270+']; bounds=[(0,200),(200,240),(240,270),(270,float('inf'))]
            return grouped('How often do they hit their ceiling?','Number of games in each scoring band • weeks 1–12',cats,[(X['name'],[sum(l<=v<u for v in X['history']) for l,u in bounds],palette[i]) for i,X in enumerate([A,B])])
    if kind=='league-units':
        order=sorted(t.values(),key=lambda X:-X['score']);return grouped('Offense and defense across the league','Actual Week 12 starting points',[X['name'] for X in order],[('Offense',[X['offense'] for X in order],palette[0]),('IDP defense',[X['defense'] for X in order],palette[2])])
    if kind=='league-luck':
        order=sorted(t.values(),key=lambda X:-X['wins']);return grouped('Actual wins vs. all-play expected wins','Through Week 12 • expected wins are schedule-neutral',[X['name'] for X in order],[('Actual wins',[X['wins'] for X in order],palette[0]),('Expected wins',[X['expected_wins'] for X in order],palette[3])])
    if kind=='league-efficiency':return bars('How much of the ceiling was realized?','Week 12 calculated lineup efficiency • percent',[(X['name'],X['efficiency'],palette[2] if X['efficiency']>=85 else palette[0]) for X in sorted(t.values(),key=lambda X:-X['efficiency'])],100)
    if kind=='league-form':
        order=sorted(t.values(),key=lambda X:-X['season_avg']);return grouped('Full season vs. recent form','Average points • last three completed games',[X['name'] for X in order],[('Season average',[X['season_avg'] for X in order],palette[0]),('Last three',[X['recent_avg'] for X in order],palette[1])])
    if kind=='league-bubble':return bars('The points-for tiebreaker','Official snapshot • three teams, two playoff places',[(t[k]['name']+' · '+t[k]['record'],t[k]['pf'],palette[i]) for i,k in enumerate(['hou-you-like-that','lalalala','utah-yetis'])])
    if kind=='league-byes':return bars('The bye-week exposure ranking','Week 12 points from starters whose NFL teams are on bye',[(X['name']+f' ({len(X["bye_players"])} starters)',X['bye_points'],palette[1] if X['bye_points']>=50 else palette[0]) for X in sorted(t.values(),key=lambda X:-X['bye_points'])])
    raise ValueError('Unknown edition graphic '+key)


FINALE = json.loads((ROOT/'data/week13_recap_week14_preview.json').read_text(encoding='utf-8'))

def finale_graphic(key):
    """Self-contained responsive SVG: no external stylesheet or chart library."""
    import math
    t=FINALE['teams']; parts=key.split(':'); kind=parts[0]; a,b=(parts[1:] if len(parts)==3 else (None,None))
    palette=['#245a91','#b64b65','#27826d','#bb8033']; esc=lambda x:html.escape(str(x),quote=True)
    def frame(title,subtitle,h,body,desc):
        return (f'<figure style="margin:24px 0;padding:0;max-width:100%;"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 {h}" role="img" aria-label="{esc(title)}" style="display:block;width:100%;height:auto;background:#f8fafc;border:1px solid #dce4ee;border-radius:12px;font-family:Arial,sans-serif;overflow:hidden;"><title>{esc(title)}</title><desc>{esc(desc)}</desc><rect width="680" height="{h}" fill="#f8fafc" rx="12"/><text x="22" y="30" fill="#172942" font-size="20" font-weight="700">{esc(title)}</text><text x="22" y="52" fill="#53647a" font-size="13">{esc(subtitle)}</text>{body}<text x="22" y="{h-12}" fill="#65748a" font-size="11" letter-spacing="1">HUSCFFL  /  2026 SEASON  /  SLEEPER EXPORT</text></svg></figure>')
    def label(x,y,s,sz=13,fill='#24364d',anchor='start',weight=400):
        return f'<text x="{x}" y="{y}" font-size="{sz}" fill="{fill}" text-anchor="{anchor}" font-weight="{weight}">{esc(s)}</text>'
    def bars(title,subtitle,rows,limit=None):
        # Rows: label, value, color. Leave enough room for names, even on narrow layouts.
        mx=limit or max(1,max(v for _,v,_ in rows))*1.08; h=90+len(rows)*47; out=[]
        for i,(n,v,c) in enumerate(rows):
            y=75+i*47; width=max(0,636*v/mx)
            out += [label(22,y,n,15,weight=600),label(658,y,f'{v:.2f}',15,anchor='end',weight=700),f'<rect x="22" y="{y+8}" width="636" height="11" rx="5" fill="#e5ebf1"/>',f'<rect x="22" y="{y+8}" width="{min(636,width):.2f}" height="11" rx="5" fill="{c}"/>']
        return frame(title,subtitle,h,''.join(out),'; '.join(f'{n}: {v:.2f}' for n,v,_ in rows))
    def grouped(title,subtitle,categories,series):
        # Rows grouped by category; bars share a zero baseline.
        mx=max(1,max(v for _,vals,_ in series for v in vals))*1.08; h=111+len(categories)*(29+28*len(series));out=[]
        for j,(n,_,c) in enumerate(series):
            x=22+j*325;out.extend([f'<rect x="{x}" y="68" width="12" height="12" rx="2" fill="{c}"/>',label(x+19,79,n,14,weight=600)])
        for i,cat in enumerate(categories):
            y=103+i*(29+28*len(series));out.append(label(22,y,cat,14,weight=700))
            for j,(_,vals,c) in enumerate(series):
                v=vals[i];yy=y+9+j*28;w=max(0,570*v/mx);out.extend([f'<rect x="22" y="{yy}" width="570" height="17" rx="4" fill="#e5ebf1"/>',f'<rect x="22" y="{yy}" width="{w:.2f}" height="17" rx="4" fill="{c}"/>',label(658,yy+14,f'{v:.2f}',14,anchor='end',weight=700)])
        return frame(title,subtitle,h,''.join(out),'; '.join(f'{cat}: '+', '.join(f'{n} {vals[i]:.2f}' for n,vals,c in series) for i,cat in enumerate(categories)))
    if a:
        A,B=t[a],t[b]; names=[A['name'],B['name']]
        if kind=='form':
            h=350;out=[]; lo=0;hi=math.ceil(max(A['history']+B['history'])/50)*50; xx=lambda i:45+i*50;yy=lambda v:270-v/hi*178
            for v in range(0,hi+1,100):
                y=yy(v);out.extend([f'<line x1="45" y1="{y}" x2="650" y2="{y}" stroke="#dbe3ed"/>',label(39,y+4,v,11,anchor='end')])
            for j,X in enumerate([A,B]):
                c=palette[j];out.extend([f'<circle cx="{24+j*325}" cy="72" r="5" fill="{c}"/>',label(36+j*325,77,X['name'],14,weight=700),f'<polyline points="'+ ' '.join(f'{xx(i)},{yy(v):.1f}' for i,v in enumerate(X['history']))+f'" stroke="{c}" stroke-width="3" fill="none" stroke-linejoin="round"/>'])
                for i,v in enumerate(X['history']):out.append(f'<circle cx="{xx(i)}" cy="{yy(v):.1f}" r="3.5" fill="{c}"><title>Week {i+1}: {v:.2f}</title></circle>')
            for i in range(13):out.append(label(xx(i),289,i+1,12,anchor='middle'))
            out.append(label(347,312,'NFL week',13,anchor='middle'))
            return frame('The season in 13 games','Weekly fantasy points • completed weeks only',h,''.join(out),'; '.join(X['name']+': '+', '.join(str(v) for v in X['history']) for X in [A,B]))
        if kind=='slots':
            cats=list(A['slot_totals']); return grouped('The positional battle','Week 13 actual points by starting roster slot',cats,[(X['name'],[X['slot_totals'][c] for c in cats],palette[i]) for i,X in enumerate([A,B])])
        if kind=='efficiency':return grouped('Actual vs. available ceiling','Calculated optimal lineup is a hindsight benchmark',['Actual score','Optimal score','Unrealized points'],[(X['name'],[X['score'],X['optimal'],X['optimal']-X['score']],palette[i]) for i,X in enumerate([A,B])])
        if kind=='players':return bars('Six standout starters','Week 13 individual fantasy points',[(p['name']+' · '+X['name'],p['points'],palette[i]) for i,X in enumerate([A,B]) for p in X['top_players']])
        if kind=='recent':return grouped('Current form and season baseline','Historical averages • not projections',['Season average','Last three games','Week 13'],[(X['name'],[X['season_avg'],X['recent_avg'],X['score']],palette[i]) for i,X in enumerate([A,B])])
        if kind=='windows':return grouped('When the points could arrive','Week 13 points grouped by Week 13 NFL kickoff window',[v['label'] for v in A['windows']],[(X['name'],[v['points'] for v in X['windows']],palette[i]) for i,X in enumerate([A,B])])
        if kind=='bye':return bars('Production to replace','Week 13 starters on NFL byes • not projected lost points',[(X['name']+f' ({len(X["bye_players"])} starters)',X['bye_points'],palette[i]) for i,X in enumerate([A,B])])
        if kind=='distribution':
            # Simple frequency histogram with four fixed score bands.
            cats=['Below 200','200–239.99','240–269.99','270+']; bounds=[(0,200),(200,240),(240,270),(270,float('inf'))]
            return grouped('How often do they hit their ceiling?','Number of games in each scoring band • weeks 1–13',cats,[(X['name'],[sum(l<=v<u for v in X['history']) for l,u in bounds],palette[i]) for i,X in enumerate([A,B])])
    if kind=='league-units':
        order=sorted(t.values(),key=lambda X:-X['score']);return grouped('Offense and defense across the league','Actual Week 13 starting points',[X['name'] for X in order],[('Offense',[X['offense'] for X in order],palette[0]),('IDP defense',[X['defense'] for X in order],palette[2])])
    if kind=='league-luck':
        order=sorted(t.values(),key=lambda X:-X['wins']);return grouped('Actual wins vs. all-play expected wins','Through Week 13 • expected wins are schedule-neutral',[X['name'] for X in order],[('Actual wins',[X['wins'] for X in order],palette[0]),('Expected wins',[X['expected_wins'] for X in order],palette[3])])
    if kind=='league-efficiency':return bars('How much of the ceiling was realized?','Week 13 calculated lineup efficiency • percent',[(X['name'],X['efficiency'],palette[2] if X['efficiency']>=85 else palette[0]) for X in sorted(t.values(),key=lambda X:-X['efficiency'])],100)
    if kind=='league-form':
        order=sorted(t.values(),key=lambda X:-X['season_avg']);return grouped('Full season vs. recent form','Average points • last three completed games',[X['name'] for X in order],[('Season average',[X['season_avg'] for X in order],palette[0]),('Last three',[X['recent_avg'] for X in order],palette[1])])
    if kind=='league-bubble':return bars('The points-for tiebreaker','Official snapshot • three teams, two playoff places',[(t[k]['name']+' · '+t[k]['record'],t[k]['pf'],palette[i]) for i,k in enumerate(['hou-you-like-that','lalalala','utah-yetis'])])
    if kind=='league-byes':return bars('The bye-week exposure ranking','Week 13 points from starters whose NFL teams are on bye',[(X['name']+f' ({len(X["bye_players"])} starters)',X['bye_points'],palette[1] if X['bye_points']>=50 else palette[0]) for X in sorted(t.values(),key=lambda X:-X['bye_points'])])
    raise ValueError('Unknown edition graphic '+key)


PLAYOFF = json.loads((ROOT/'data/week14_recap_week15_playoffs.json').read_text(encoding='utf-8'))

def playoff_graphic(key):
    """Self-contained responsive SVG: no external stylesheet or chart library."""
    import math
    t=PLAYOFF['teams']; parts=key.split(':'); kind=parts[0]; a,b=(parts[1:] if len(parts)==3 else (None,None))
    palette=['#245a91','#b64b65','#27826d','#bb8033']; esc=lambda x:html.escape(str(x),quote=True)
    def frame(title,subtitle,h,body,desc):
        return (f'<figure style="margin:24px 0;padding:0;max-width:100%;"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 {h}" role="img" aria-label="{esc(title)}" style="display:block;width:100%;height:auto;background:#f8fafc;border:1px solid #dce4ee;border-radius:12px;font-family:Arial,sans-serif;overflow:hidden;"><title>{esc(title)}</title><desc>{esc(desc)}</desc><rect width="680" height="{h}" fill="#f8fafc" rx="12"/><text x="22" y="30" fill="#172942" font-size="20" font-weight="700">{esc(title)}</text><text x="22" y="52" fill="#53647a" font-size="13">{esc(subtitle)}</text>{body}<text x="22" y="{h-12}" fill="#65748a" font-size="11" letter-spacing="1">HUSCFFL  /  2026 SEASON  /  WEEK 14</text></svg></figure>')
    def label(x,y,s,sz=13,fill='#24364d',anchor='start',weight=400):
        return f'<text x="{x}" y="{y}" font-size="{sz}" fill="{fill}" text-anchor="{anchor}" font-weight="{weight}">{esc(s)}</text>'
    def bars(title,subtitle,rows,limit=None):
        # Rows: label, value, color. Leave enough room for names, even on narrow layouts.
        mx=limit or max(1,max(v for _,v,_ in rows))*1.08; h=90+len(rows)*47; out=[]
        for i,(n,v,c) in enumerate(rows):
            y=75+i*47; width=max(0,636*v/mx)
            out += [label(22,y,n,15,weight=600),label(658,y,f'{v:.2f}',15,anchor='end',weight=700),f'<rect x="22" y="{y+8}" width="636" height="11" rx="5" fill="#e5ebf1"/>',f'<rect x="22" y="{y+8}" width="{min(636,width):.2f}" height="11" rx="5" fill="{c}"/>']
        return frame(title,subtitle,h,''.join(out),'; '.join(f'{n}: {v:.2f}' for n,v,_ in rows))
    def grouped(title,subtitle,categories,series):
        # Rows grouped by category; bars share a zero baseline.
        mx=max(1,max(v for _,vals,_ in series for v in vals))*1.08; h=111+len(categories)*(29+28*len(series));out=[]
        for j,(n,_,c) in enumerate(series):
            x=22+j*325;out.extend([f'<rect x="{x}" y="68" width="12" height="12" rx="2" fill="{c}"/>',label(x+19,79,n,14,weight=600)])
        for i,cat in enumerate(categories):
            y=103+i*(29+28*len(series));out.append(label(22,y,cat,14,weight=700))
            for j,(_,vals,c) in enumerate(series):
                v=vals[i];yy=y+9+j*28;w=max(0,570*v/mx);out.extend([f'<rect x="22" y="{yy}" width="570" height="17" rx="4" fill="#e5ebf1"/>',f'<rect x="22" y="{yy}" width="{w:.2f}" height="17" rx="4" fill="{c}"/>',label(658,yy+14,f'{v:.2f}',14,anchor='end',weight=700)])
        return frame(title,subtitle,h,''.join(out),'; '.join(f'{cat}: '+', '.join(f'{n} {vals[i]:.2f}' for n,vals,c in series) for i,cat in enumerate(categories)))
    if a:
        A,B=t[a],t[b]; names=[A['name'],B['name']]
        if kind=='form':
            h=350;out=[]; lo=0;hi=math.ceil(max(A['history']+B['history'])/50)*50; xx=lambda i:45+i*(605/13);yy=lambda v:270-v/hi*178
            for v in range(0,hi+1,100):
                y=yy(v);out.extend([f'<line x1="45" y1="{y}" x2="650" y2="{y}" stroke="#dbe3ed"/>',label(39,y+4,v,11,anchor='end')])
            for j,X in enumerate([A,B]):
                c=palette[j];out.extend([f'<circle cx="{24+j*325}" cy="72" r="5" fill="{c}"/>',label(36+j*325,77,X['name'],14,weight=700),f'<polyline points="'+ ' '.join(f'{xx(i)},{yy(v):.1f}' for i,v in enumerate(X['history']))+f'" stroke="{c}" stroke-width="3" fill="none" stroke-linejoin="round"/>'])
                for i,v in enumerate(X['history']):out.append(f'<circle cx="{xx(i)}" cy="{yy(v):.1f}" r="3.5" fill="{c}"><title>Week {i+1}: {v:.2f}</title></circle>')
            for i in range(14):out.append(label(xx(i),289,i+1,12,anchor='middle'))
            out.append(label(347,312,'NFL week',13,anchor='middle'))
            return frame('The season in 14 games','Weekly fantasy points • completed weeks only',h,''.join(out),'; '.join(X['name']+': '+', '.join(str(v) for v in X['history']) for X in [A,B]))
        if kind=='slots':
            cats=list(A['slot_totals']); return grouped('The positional battle','Week 14 actual points by starting roster slot',cats,[(X['short'],[X['slot_totals'][c] for c in cats],palette[i]) for i,X in enumerate([A,B])])
        if kind=='efficiency':return grouped('Actual vs. available ceiling','Calculated optimal lineup is a hindsight benchmark',['Actual score','Optimal score','Unrealized points'],[(X['name'],[X['score'],X['optimal'],X['optimal']-X['score']],palette[i]) for i,X in enumerate([A,B])])
        if kind=='players':return bars('Six standout starters','Week 14 individual fantasy points',[(p['name']+' · '+X['short'],p['points'],palette[i]) for i,X in enumerate([A,B]) for p in X['top_players']])
        if kind=='recent':return grouped('Current form and season baseline','Historical averages • not projections',['Season average','Last three games','Week 14'],[(X['name'],[X['season_avg'],X['recent_avg'],X['score']],palette[i]) for i,X in enumerate([A,B])])
        if kind=='windows':return grouped('When the points could arrive','Week 14 points grouped by Week 14 NFL kickoff window',[v['label'] for v in A['windows']],[(X['name'],[v['points'] for v in X['windows']],palette[i]) for i,X in enumerate([A,B])])
        if kind=='bye':return bars('Production to replace','Week 14 starters on NFL byes • not projected lost points',[(X['name']+f' ({len(X["bye_players"])} starters)',X['bye_points'],palette[i]) for i,X in enumerate([A,B])])
        if kind=='distribution':
            # Simple frequency histogram with four fixed score bands.
            cats=['Below 200','200–239.99','240–269.99','270+']; bounds=[(0,200),(200,240),(240,270),(270,float('inf'))]
            return grouped('How often do they hit their ceiling?','Number of games in each scoring band • weeks 1–14',cats,[(X['name'],[sum(l<=v<u for v in X['history']) for l,u in bounds],palette[i]) for i,X in enumerate([A,B])])
    if kind=='league-units':
        order=sorted(t.values(),key=lambda X:-X['score']);return grouped('Offense and defense across the league','Actual Week 14 starting points',[X['name'] for X in order],[('Offense',[X['offense'] for X in order],palette[0]),('IDP defense',[X['defense'] for X in order],palette[2])])
    if kind=='league-luck':
        order=sorted(t.values(),key=lambda X:-X['wins']);return grouped('Actual wins vs. all-play expected wins','Through Week 14 • expected wins are schedule-neutral',[X['name'] for X in order],[('Actual wins',[X['wins'] for X in order],palette[0]),('Expected wins',[X['expected_wins'] for X in order],palette[3])])
    if kind=='league-efficiency':return bars('How much of the ceiling was realized?','Week 14 lineup efficiency • percent',[(X['name'],X['efficiency'],palette[2] if X['efficiency']>=85 else palette[0]) for X in sorted(t.values(),key=lambda X:-X['efficiency'])],100)
    if kind=='league-form':
        order=sorted(t.values(),key=lambda X:-X['season_avg']);return grouped('Full season vs. recent form','Average points • last three completed games',[X['name'] for X in order],[('Season average',[X['season_avg'] for X in order],palette[0]),('Last three',[X['recent_avg'] for X in order],palette[1])])
    if kind=='league-bubble':return bars('The points-for tiebreaker','Official snapshot • three teams, two playoff places',[(t[k]['name']+' · '+t[k]['record'],t[k]['pf'],palette[i]) for i,k in enumerate(['hou-you-like-that','lalalala','utah-yetis'])])
    if kind=='league-byes':return bars('The bye-week exposure ranking','Week 14 points from starters whose NFL teams are on bye',[(X['name']+f' ({len(X["bye_players"])} starters)',X['bye_points'],palette[1] if X['bye_points']>=50 else palette[0]) for X in sorted(t.values(),key=lambda X:-X['bye_points'])])
    if kind=='units' and a:
        return grouped('Offense vs. IDP defense','Week 14 points from the ten starters on each side',['Offense','Defense'],[(X['name'],[X['offense'],X['defense']],palette[i]) for i,X in enumerate([A,B])])
    if kind=='league-scoring':
        return bars('Week 14 scoring leaders','Final fantasy points • all ten franchises',[(X['name'],X['score'],palette[0]) for X in sorted(t.values(),key=lambda X:-X['score'])])
    if kind in ('top-offense','top-defense'):
        field='offense' if kind=='top-offense' else 'defense'
        return bars('Top three '+('offenses' if field=='offense' else 'IDP defenses'),'Week 14 starter points',[(X['name'],X[field],palette[0] if field=='offense' else palette[2]) for X in sorted(t.values(),key=lambda X:-X[field])[:3]])
    if kind=='playoff-field':
        order=['new-york-noodles','njz-bunniez','good-things-we-okc','lalalala','seattle-supersonics','hou-you-like-that']
        return bars('The six playoff seeds','Regular-season points per game • seed order',[(f'{i+1}. '+t[k]['name']+' ('+t[k]['record']+')',t[k]['season_avg'],palette[2] if i<2 else palette[0]) for i,k in enumerate(order)])
    if kind=='league-maxpf':
        return bars('Max PF: the season’s available scoring','Official regular-season snapshot • all ten franchises',[(X['name'],X['max_pf'],palette[0]) for X in sorted(t.values(),key=lambda X:-X['max_pf'])])
    raise ValueError('Unknown playoff graphic '+key)



SEMI = json.loads((ROOT/'data/week15_recap_week16_semifinals.json').read_text(encoding='utf-8'))

def semi_graphic(key):
    """Self-contained responsive SVG: no external stylesheet or chart library."""
    import math
    t=SEMI['teams']; parts=key.split(':'); kind=parts[0]; a,b=(parts[1:] if len(parts)==3 else (None,None))
    palette=['#245a91','#b64b65','#27826d','#bb8033']; esc=lambda x:html.escape(str(x),quote=True)
    def frame(title,subtitle,h,body,desc):
        return (f'<figure style="margin:24px 0;padding:0;max-width:100%;"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 {h}" role="img" aria-label="{esc(title)}" style="display:block;width:100%;height:auto;background:#f8fafc;border:1px solid #dce4ee;border-radius:12px;font-family:Arial,sans-serif;overflow:hidden;"><title>{esc(title)}</title><desc>{esc(desc)}</desc><rect width="680" height="{h}" fill="#f8fafc" rx="12"/><text x="22" y="30" fill="#172942" font-size="20" font-weight="700">{esc(title)}</text><text x="22" y="52" fill="#53647a" font-size="13">{esc(subtitle)}</text>{body}<text x="22" y="{h-12}" fill="#65748a" font-size="11" letter-spacing="1">HUSCFFL  /  2026 SEASON  /  WEEK 15</text></svg></figure>')
    def label(x,y,s,sz=13,fill='#24364d',anchor='start',weight=400):
        return f'<text x="{x}" y="{y}" font-size="{sz}" fill="{fill}" text-anchor="{anchor}" font-weight="{weight}">{esc(s)}</text>'
    def bars(title,subtitle,rows,limit=None):
        # Rows: label, value, color. Leave enough room for names, even on narrow layouts.
        mx=limit or max(1,max(v for _,v,_ in rows))*1.08; h=90+len(rows)*47; out=[]
        for i,(n,v,c) in enumerate(rows):
            y=75+i*47; width=max(0,636*v/mx)
            out += [label(22,y,n,15,weight=600),label(658,y,f'{v:.2f}',15,anchor='end',weight=700),f'<rect x="22" y="{y+8}" width="636" height="11" rx="5" fill="#e5ebf1"/>',f'<rect x="22" y="{y+8}" width="{min(636,width):.2f}" height="11" rx="5" fill="{c}"/>']
        return frame(title,subtitle,h,''.join(out),'; '.join(f'{n}: {v:.2f}' for n,v,_ in rows))
    def grouped(title,subtitle,categories,series):
        # Rows grouped by category; bars share a zero baseline.
        mx=max(1,max(v for _,vals,_ in series for v in vals))*1.08; h=111+len(categories)*(29+28*len(series));out=[]
        for j,(n,_,c) in enumerate(series):
            x=22+j*325;out.extend([f'<rect x="{x}" y="68" width="12" height="12" rx="2" fill="{c}"/>',label(x+19,79,n,14,weight=600)])
        for i,cat in enumerate(categories):
            y=103+i*(29+28*len(series));out.append(label(22,y,cat,14,weight=700))
            for j,(_,vals,c) in enumerate(series):
                v=vals[i];yy=y+9+j*28;w=max(0,570*v/mx);out.extend([f'<rect x="22" y="{yy}" width="570" height="17" rx="4" fill="#e5ebf1"/>',f'<rect x="22" y="{yy}" width="{w:.2f}" height="17" rx="4" fill="{c}"/>',label(658,yy+14,f'{v:.2f}',14,anchor='end',weight=700)])
        return frame(title,subtitle,h,''.join(out),'; '.join(f'{cat}: '+', '.join(f'{n} {vals[i]:.2f}' for n,vals,c in series) for i,cat in enumerate(categories)))
    if a:
        A,B=t[a],t[b]; names=[A['name'],B['name']]
        if kind=='form':
            h=350;out=[]; lo=0;hi=math.ceil(max(A['history']+B['history'])/50)*50; xx=lambda i:45+i*(605/14);yy=lambda v:270-v/hi*178
            for v in range(0,hi+1,100):
                y=yy(v);out.extend([f'<line x1="45" y1="{y}" x2="650" y2="{y}" stroke="#dbe3ed"/>',label(39,y+4,v,11,anchor='end')])
            for j,X in enumerate([A,B]):
                c=palette[j];out.extend([f'<circle cx="{24+j*325}" cy="72" r="5" fill="{c}"/>',label(36+j*325,77,X['name'],14,weight=700),f'<polyline points="'+ ' '.join(f'{xx(i)},{yy(v):.1f}' for i,v in enumerate(X['history']))+f'" stroke="{c}" stroke-width="3" fill="none" stroke-linejoin="round"/>'])
                for i,v in enumerate(X['history']):out.append(f'<circle cx="{xx(i)}" cy="{yy(v):.1f}" r="3.5" fill="{c}"><title>Week {i+1}: {v:.2f}</title></circle>')
            for i in range(15):out.append(label(xx(i),289,i+1,12,anchor='middle'))
            out.append(label(347,312,'NFL week',13,anchor='middle'))
            return frame('The season in 15 weeks','Weekly fantasy points • no marker for a bye',h,''.join(out),'; '.join(X['name']+': '+', '.join(str(v) for v in X['history']) for X in [A,B]))
        if kind=='slots':
            cats=list(A['slot_totals']); return grouped('The positional battle','Week 15 actual points by starting roster slot',cats,[(X['short'],[X['slot_totals'][c] for c in cats],palette[i]) for i,X in enumerate([A,B])])
        if kind=='efficiency':return grouped('Actual vs. available ceiling','Calculated optimal lineup is a hindsight benchmark',['Actual score','Optimal score','Unrealized points'],[(X['name'],[X['score'],X['optimal'],X['optimal']-X['score']],palette[i]) for i,X in enumerate([A,B])])
        if kind=='players':return bars('Six standout starters','Week 15 individual fantasy points',[(p['name']+' · '+X['short'],p['points'],palette[i]) for i,X in enumerate([A,B]) for p in X['top_players']])
        if kind=='recent':return grouped('Current form and season baseline',f'Most recent game: {A["short"]} W{A["last_week"]}, {B["short"]} W{B["last_week"]}',['Regular-season average','Last three played games','Most recent game'],[(X['name'],[X['regular_avg'],X['recent_avg'],X['score']],palette[i]) for i,X in enumerate([A,B])])
        if kind=='windows':return grouped('When the points could arrive','Week 15 points grouped by Week 15 NFL kickoff window',[v['label'] for v in A['windows']],[(X['name'],[v['points'] for v in X['windows']],palette[i]) for i,X in enumerate([A,B])])
        if kind=='bye':return bars('Production to replace','Week 15 starters on NFL byes • not projected lost points',[(X['name']+f' ({len(X["bye_players"])} starters)',X['bye_points'],palette[i]) for i,X in enumerate([A,B])])
        if kind=='distribution':
            # Simple frequency histogram with four fixed score bands.
            cats=['Below 200','200–239.99','240–269.99','270+']; bounds=[(0,200),(200,240),(240,270),(270,float('inf'))]
            return grouped('How often do they hit their ceiling?','Number of games in each scoring band • completed matchups through Week 15',cats,[(X['name'],[sum(l<=v<u for v in X['history']) for l,u in bounds],palette[i]) for i,X in enumerate([A,B])])
    if kind=='league-units':
        order=sorted((X for X in t.values() if X['last_week']==15),key=lambda X:-X['score']);return grouped('Offense and defense across the league','Latest played game starter points',[X['name'] for X in order],[('Offense',[X['offense'] for X in order],palette[0]),('IDP defense',[X['defense'] for X in order],palette[2])])
    if kind=='league-luck':
        order=sorted(t.values(),key=lambda X:-X['wins']);return grouped('Actual wins vs. all-play expected wins','Through Week 15 • expected wins are schedule-neutral',[X['name'] for X in order],[('Actual wins',[X['wins'] for X in order],palette[0]),('Expected wins',[X['expected_wins'] for X in order],palette[3])])
    if kind=='league-efficiency':return bars('How much of the ceiling was realized?','Week 15 lineup efficiency • percent',[(X['name'],X['efficiency'],palette[2] if X['efficiency']>=85 else palette[0]) for X in sorted(t.values(),key=lambda X:-X['efficiency'])],100)
    if kind=='league-form':
        order=sorted(t.values(),key=lambda X:-X['season_avg']);return grouped('Full season vs. recent form','Average points • last three completed games',[X['name'] for X in order],[('Season average',[X['season_avg'] for X in order],palette[0]),('Last three',[X['recent_avg'] for X in order],palette[1])])
    if kind=='league-bubble':return bars('The points-for tiebreaker','Official snapshot • three teams, two playoff places',[(t[k]['name']+' · '+t[k]['record'],t[k]['pf'],palette[i]) for i,k in enumerate(['hou-you-like-that','lalalala','utah-yetis'])])
    if kind=='league-byes':return bars('The bye-week exposure ranking','Week 15 points from starters whose NFL teams are on bye',[(X['name']+f' ({len(X["bye_players"])} starters)',X['bye_points'],palette[1] if X['bye_points']>=50 else palette[0]) for X in sorted(t.values(),key=lambda X:-X['bye_points'])])
    if kind=='units' and a:
        return grouped('Offense vs. IDP defense',f'{A["short"]} W{A["last_week"]} and {B["short"]} W{B["last_week"]} starter points',['Offense','Defense'],[(X['name'],[X['offense'],X['defense']],palette[i]) for i,X in enumerate([A,B])])
    if kind=='holiday' and a:
        cats=['Christmas Eve','Christmas Day','Saturday','Sunday','Monday']
        return grouped('The holiday scoring watch','Last played lineup points, grouped by upcoming NFL game day',cats,[(X['short'],[X['days'].get(c,0) for c in cats],palette[i]) for i,X in enumerate([A,B])])
    if kind=='semifinal-field':
        order=['new-york-noodles','seattle-supersonics','njz-bunniez','hou-you-like-that']
        return grouped('The final four','Regular-season average and last three completed games',[t[k]['name'] for k in order],[('Regular season',[t[k]['regular_avg'] for k in order],palette[0]),('Last three',[t[k]['recent_avg'] for k in order],palette[1])])
    if kind=='league-scoring':
        return bars('Week 15 scoring leaders','Eight teams played • bye teams excluded',[(X['name'],X['score'],palette[0]) for X in sorted((X for X in t.values() if X['last_week']==15),key=lambda X:-X['score'])])
    if kind in ('top-offense','top-defense'):
        field='offense' if kind=='top-offense' else 'defense'
        return bars('Top three '+('offenses' if field=='offense' else 'IDP defenses'),'Week 15 starter points',[(X['name'],X[field],palette[0] if field=='offense' else palette[2]) for X in sorted((X for X in t.values() if X['last_week']==15),key=lambda X:-X[field])[:3]])
    if kind=='playoff-field':
        order=['new-york-noodles','njz-bunniez','good-things-we-okc','lalalala','seattle-supersonics','hou-you-like-that']
        return bars('The six playoff seeds','Regular-season points per game • seed order',[(f'{i+1}. '+t[k]['name']+' ('+t[k]['record']+')',t[k]['season_avg'],palette[2] if i<2 else palette[0]) for i,k in enumerate(order)])
    if kind=='league-maxpf':
        return bars('Max PF: the season’s available scoring','Official regular-season snapshot • all ten franchises',[(X['name'],X['max_pf'],palette[0]) for X in sorted(t.values(),key=lambda X:-X['max_pf'])])
    raise ValueError('Unknown semifinal graphic '+key)





W16W17 = json.loads((ROOT/'data/week16_recap_week17_finals.json').read_text(encoding='utf-8'))

def week17_graphic(key):
    """Self-contained responsive SVG: no external stylesheet or chart library."""
    import math
    t=W16W17['teams']; parts=key.split(':'); kind=parts[0]; a,b=(parts[1:] if len(parts)==3 else (None,None))
    palette=['#245a91','#b64b65','#27826d','#bb8033']; esc=lambda x:html.escape(str(x),quote=True)
    def frame(title,subtitle,h,body,desc):
        return (f'<figure style="margin:24px 0;padding:0;max-width:100%;"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 {h}" role="img" aria-label="{esc(title)}" style="display:block;width:100%;height:auto;background:#f8fafc;border:1px solid #dce4ee;border-radius:12px;font-family:Arial,sans-serif;overflow:hidden;"><title>{esc(title)}</title><desc>{esc(desc)}</desc><rect width="680" height="{h}" fill="#f8fafc" rx="12"/><text x="22" y="30" fill="#172942" font-size="20" font-weight="700">{esc(title)}</text><text x="22" y="52" fill="#53647a" font-size="13">{esc(subtitle)}</text>{body}<text x="22" y="{h-12}" fill="#65748a" font-size="11" letter-spacing="1">HUSCFFL  /  2026 SEASON  /  WEEK 16</text></svg></figure>')
    def label(x,y,s,sz=13,fill='#24364d',anchor='start',weight=400):
        return f'<text x="{x}" y="{y}" font-size="{sz}" fill="{fill}" text-anchor="{anchor}" font-weight="{weight}">{esc(s)}</text>'
    def bars(title,subtitle,rows,limit=None):
        # Rows: label, value, color. Leave enough room for names, even on narrow layouts.
        mx=limit or max(1,max(v for _,v,_ in rows))*1.08; h=90+len(rows)*47; out=[]
        for i,(n,v,c) in enumerate(rows):
            y=75+i*47; width=max(0,636*v/mx)
            out += [label(22,y,n,15,weight=600),label(658,y,f'{v:.2f}',15,anchor='end',weight=700),f'<rect x="22" y="{y+8}" width="636" height="11" rx="5" fill="#e5ebf1"/>',f'<rect x="22" y="{y+8}" width="{min(636,width):.2f}" height="11" rx="5" fill="{c}"/>']
        return frame(title,subtitle,h,''.join(out),'; '.join(f'{n}: {v:.2f}' for n,v,_ in rows))
    def grouped(title,subtitle,categories,series):
        # Rows grouped by category; bars share a zero baseline.
        mx=max(1,max(v for _,vals,_ in series for v in vals))*1.08; h=111+len(categories)*(29+28*len(series));out=[]
        for j,(n,_,c) in enumerate(series):
            x=22+j*325;out.extend([f'<rect x="{x}" y="68" width="12" height="12" rx="2" fill="{c}"/>',label(x+19,79,n,14,weight=600)])
        for i,cat in enumerate(categories):
            y=103+i*(29+28*len(series));out.append(label(22,y,cat,14,weight=700))
            for j,(_,vals,c) in enumerate(series):
                v=vals[i];yy=y+9+j*28;w=max(0,570*v/mx);out.extend([f'<rect x="22" y="{yy}" width="570" height="17" rx="4" fill="#e5ebf1"/>',f'<rect x="22" y="{yy}" width="{w:.2f}" height="17" rx="4" fill="{c}"/>',label(658,yy+14,f'{v:.2f}',14,anchor='end',weight=700)])
        return frame(title,subtitle,h,''.join(out),'; '.join(f'{cat}: '+', '.join(f'{n} {vals[i]:.2f}' for n,vals,c in series) for i,cat in enumerate(categories)))
    if kind=='scorecards':
        # Keep the card layout independent of site CSS, which may differ across releases.
        out=['<section class="recap-scorecards" aria-label="Week 16 final scores" style="display:grid;gap:10px;margin:24px 0;max-width:100%">']
        for a,b in W16W17['matchups']:
            def side(k):
                x=t[k]
                return (
                    '<div class="recap-scoreteam" style="display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:5px;min-width:0">'
                    f'<img loading="lazy" src="assets/team-logos/{k}.png" alt="{esc(x["name"])} logo" width="48" height="48" style="display:block;width:48px;height:48px;max-width:100%;object-fit:contain;flex:none;border-radius:14px;background:#fff;border:1px solid #e1e6ef;box-shadow:0 3px 8px #00000012;box-sizing:border-box">'
                    f'<span style="font-size:13px;line-height:1.25;font-weight:600;overflow-wrap:anywhere;max-width:100%">{esc(x["name"])}</span>'
                    f'<strong style="font-size:19px;line-height:1.15;font-variant-numeric:tabular-nums">{x["score"]:.2f}</strong></div>'
                )
            out.append('<div class="recap-scorecard" style="display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;column-gap:10px;padding:14px 10px;border:1px solid #e1e6ef;border-radius:12px;background:#f8fafc;color:#151c30;max-width:100%;box-sizing:border-box">'+side(a)+'<span class="recap-score-vs" style="font-size:10px;line-height:1;font-weight:700;letter-spacing:.08em;color:#657087;white-space:nowrap">FINAL</span>'+side(b)+'</div>')
        return ''.join(out)+'</section>'
    if kind in ('league-scoring','top-offense','top-defense'):
        field={'league-scoring':'score','top-offense':'offense','top-defense':'defense'}[kind]
        title={'score':'Week 16 scoring leaders','offense':'Top three offenses','defense':'Top three IDP defenses'}[field]
        order=sorted(t.values(),key=lambda x:-x[field])[:(10 if field=='score' else 3)]
        return bars(title,'Final Week 16 starter points',[(x['name'],x[field],palette[0] if field!='defense' else palette[2]) for x in order])
    A,B=t[a],t[b]
    if kind=='units':
        return grouped('Offense vs. IDP defense','Week 16 actual starting points',['Offense','Defense'],[(x['short'],[x['offense'],x['defense']],palette[i]) for i,x in enumerate([A,B])])
    if kind=='players':
        return bars('Six standout starters','Week 16 individual fantasy points',[(p['name']+' · '+x['short'],p['points'],palette[i]) for i,x in enumerate([A,B]) for p in x['top_players']])
    if kind=='recent':
        return grouped('Recent form and regular-season baseline','Historical averages and scores • not projections',['Regular-season PPG','Last three played games','Week 16 final'],[(x['short'],[x['regular_avg'],x['recent_avg'],x['score']],palette[i]) for i,x in enumerate([A,B])])
    if kind=='form':
        h=350; out=[]; hi=math.ceil(max(p['points'] for x in [A,B] for p in x['history'])/50)*50
        xx=lambda w:45+(w-1)*605/15; yy=lambda v:270-v/hi*178
        for v in range(0,hi+1,100):
            y=yy(v);out.extend([f'<line x1="45" y1="{y}" x2="650" y2="{y}" stroke="#dbe3ed"/>',label(39,y+4,v,11,anchor='end')])
        for i,x in enumerate([A,B]):
            c=palette[i];out.extend([f'<circle cx="{24+i*325}" cy="72" r="5" fill="{c}"/>',label(36+i*325,77,x['name'],14,weight=700)])
            # No fabricated marker or line across a playoff bye.
            weeks={p['week']:p['points'] for p in x['history']}
            for w,v in sorted(weeks.items()):
                if w-1 in weeks:out.append(f'<line x1="{xx(w-1)}" y1="{yy(weeks[w-1]):.1f}" x2="{xx(w)}" y2="{yy(v):.1f}" stroke="{c}" stroke-width="3"/>')
                out.append(f'<circle cx="{xx(w)}" cy="{yy(v):.1f}" r="3.5" fill="{c}"><title>Week {w}: {v:.2f}</title></circle>')
        for w in range(1,17):out.append(label(xx(w),289,w,12,anchor='middle'))
        out.append(label(347,312,'NFL week',13,anchor='middle'))
        return frame('Scoring through Week 16','Completed games only • playoff bye shown as a gap',h,''.join(out),'; '.join(x['name']+': '+', '.join(f"W{p['week']}: {p['points']:.2f}" for p in x['history']) for x in [A,B]))
    raise ValueError('Unknown Week 16/17 graphic '+key)


def markdown_to_html(text):
    out, paragraph, list_items = [], [], []
    def flush():
        if paragraph:
            out.append('<p>'+inline(' '.join(paragraph))+'</p>'); paragraph.clear()
        if list_items:
            out.append('<ul>'+''.join('<li>'+inline(x)+'</li>' for x in list_items)+'</ul>'); list_items.clear()
    for raw in text.splitlines():
        line = raw.strip()
        if not line:
            flush(); continue
        header = re.match(r'^(#{1,4})\s+(.+)$', line)
        if header:
            flush(); out.append(f'<h{len(header.group(1))+1}>{inline(header.group(2))}</h{len(header.group(1))+1}>')
        elif line.startswith('- ') or line.startswith('* '):
            if paragraph: flush()
            list_items.append(line[2:])
        elif line in ('{{week9_matchup_scorecards}}', '{{week10_matchup_scorecards}}'):
            flush(); out.append(recap_scorecards(9 if 'week9' in line else 10))
        elif line == '{{week9_scoring_chart}}':
            flush()
            bars = [('New York Noodles',302.25),('NJz Bunniez',281.69),('LALALALA',280.81),('Seattle Supersonics',274.74),('Tampa Bay Tyranny',263.10),('Utah Yetis',248.34),('District of Daebak',223.85),('Dalla Dalla Dallas',202.64),('Good Things We OKC!',199.80),('HOU You Like That',198.74)]
            graph = ['<div class="wk9-chart" role="img" aria-label="Week 9 fantasy points scored by each franchise, sorted descending"><div class="wk9-chart-title">WEEK 9 · SCORING RANKINGS</div>']
            for name, value in bars:
                width = 100*value/310
                graph.append(f'<div class="wk9-chart-row"><span class="wk9-chart-name">{html.escape(name)}</span><span class="wk9-chart-track"><span class="wk9-chart-fill" style="width:{width:.2f}%"></span></span><strong class="wk9-chart-value">{value:.2f}</strong></div>')
            graph.append('</div>')
            out.append(''.join(graph))
        elif line == '{{week9_top3_offenses_chart}}':
            flush()
            bars = [('NJz Bunniez',143.04),('Utah Yetis',139.64),('Seattle Supersonics',131.14)]
            graph = ['<div class="wk9-chart" role="img" aria-label="Week 9 top three offensive starter totals"><div class="wk9-chart-title">WEEK 9 · TOP 3 OFFENSES</div>']
            for name, value in bars:
                width = 100*value/150
                graph.append(f'<div class="wk9-chart-row"><span class="wk9-chart-name">{html.escape(name)}</span><span class="wk9-chart-track"><span class="wk9-chart-fill" style="width:{width:.2f}%"></span></span><strong class="wk9-chart-value">{value:.2f}</strong></div>')
            graph.append('</div>')
            out.append(''.join(graph))
        elif line == '{{week9_top3_defenses_chart}}':
            flush()
            bars = [('New York Noodles',181.15),('LALALALA',169.35),('Tampa Bay Tyranny',147.70)]
            graph = ['<div class="wk9-chart" role="img" aria-label="Week 9 top three defensive starter totals"><div class="wk9-chart-title">WEEK 9 · TOP 3 DEFENSES</div>']
            for name, value in bars:
                width = 100*value/190
                graph.append(f'<div class="wk9-chart-row"><span class="wk9-chart-name">{html.escape(name)}</span><span class="wk9-chart-track"><span class="wk9-chart-fill" style="width:{width:.2f}%"></span></span><strong class="wk9-chart-value">{value:.2f}</strong></div>')
            graph.append('</div>')
            out.append(''.join(graph))
        elif line.startswith('{{week17-graphic:') and line.endswith('}}'):
            flush();out.append(week17_graphic(line[len('{{week17-graphic:'):-2]))
        elif line.startswith('{{semi-graphic:') and line.endswith('}}'):
            flush();out.append(semi_graphic(line[len('{{semi-graphic:'):-2]))
        elif line.startswith('{{playoff-graphic:') and line.endswith('}}'):
            flush();out.append(playoff_graphic(line[len('{{playoff-graphic:'):-2]))
        elif line.startswith('{{finale-graphic:') and line.endswith('}}'):
            flush();out.append(finale_graphic(line[len('{{finale-graphic:'):-2]))
        elif line.startswith('{{edition-graphic:') and line.endswith('}}'):
            flush();out.append(edition_graphic(line[len('{{edition-graphic:'):-2]))
        elif line.startswith('{{w12w13:') and line.endswith('}}'):
            flush();out.append(w12_visual(line[len('{{w12w13:'):-2]))
        elif line == '{{week12_holiday_games}}':
            flush();out.append(holiday_games_html())
        elif line == '{{week12_matchup_cards}}':
            flush();out.append(w11_cards(W11W12['upcoming'],12))
        elif line == '{{week11_recap_scorecards}}':
            flush();out.append(w11_cards(W11W12['matchups'],11))
        elif line.startswith('{{week11_recap_chart:') and line.endswith('}}'):
            flush();out.append(w11_charts(line[len('{{week11_recap_chart:'):-2]))
        elif line.startswith('{{week11_recap_matchup:') and line.endswith('}}'):
            flush();a,b=line[len('{{week11_recap_matchup:'):-2].split(':');out.append(w11_charts('recap',a,b))
        elif line.startswith('{{week12_preview_matchup:') and line.endswith('}}'):
            flush();a,b=line[len('{{week12_preview_matchup:'):-2].split(':');out.append(w11_charts('preview',a,b))
        elif line.startswith('{{week10_recap_chart:') and line.endswith('}}'):
            flush()
            out.append(week10_recap_chart(line[len('{{week10_recap_chart:'):-2]))
        elif line.startswith('{{week10_matchup_visual:') and line.endswith('}}'):
            flush()
            team_a, team_b = line[len('{{week10_matchup_visual:'):-2].split(':')
            if team_a not in WEEK10_STATS or team_b not in WEEK10_STATS:
                raise ValueError("Unknown team in Week 10 visual")
            out.append(week10_chart_html(team_a, team_b))
        elif re.fullmatch(r'\{\{week11_compare:([a-z0-9-]+)\}\}',line):
            flush()
            match=re.fullmatch(r'\{\{week11_compare:([a-z0-9-]+)\}\}',line)
            out.append(week11_compare(match.group(1)))
        elif line == '{{week11_bye_exposure}}':
            flush();out.append(week11_bye_exposure())
        elif line.startswith('> '):
            flush(); out.append('<blockquote>'+inline(line[2:])+'</blockquote>')
        elif line in {'---','***'}:
            flush(); out.append('<hr>')
        else:
            if list_items: flush()
            paragraph.append(line)
    flush()
    rendered = '\n'.join(out)
    # Fail closed: an unknown graphic directive must never become visible text
    # in the published catalog (e.g. after adding a new weekly edition).
    unresolved = re.search(r'\{\{[^{}\n]+\}\}', rendered)
    if unresolved:
        raise ValueError(f'Unexpanded editorial directive: {unresolved.group(0)}')
    return rendered

def parse_article(file):
    source = file.read_text(encoding='utf-8')
    if not source.startswith('---\n'):
        raise ValueError('Missing opening --- metadata delimiter')
    parts = source.split('\n---\n', 1)
    if len(parts) != 2:
        raise ValueError('Missing closing --- metadata delimiter')
    metadata, body = parts
    data = {}
    for line in metadata.splitlines()[1:]:
        if not line.strip() or line.lstrip().startswith('#'): continue
        if ':' not in line: raise ValueError(f'Invalid metadata: {line}')
        key, value = line.split(':', 1)
        data[key.strip()] = value.strip().strip('"').strip("'")
    required = ('id','season','week','type','title','summary','date','teams')
    for key in required:
        if not data.get(key): raise ValueError(f'Missing required field: {key}')
    if not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*', data['id']): raise ValueError('id must be lowercase kebab-case')
    if data['type'] not in ALLOWED_TYPES: raise ValueError('type must be recap, preview, or feature')
    teams = [x.strip() for x in data['teams'].strip('[]').split(',') if x.strip()]
    if not teams or any(t not in TEAMS|{'all'} for t in teams): raise ValueError(f'Invalid teams: {teams}')
    date = datetime.date.fromisoformat(data['date'])
    week = int(data['week']); season = int(data['season'])
    if not (1 <= week <= 18): raise ValueError('week must be 1–18')
    if not body.strip(): raise ValueError('Article body is empty')
    return dict(id=data['id'],season=season,week=week,type=data['type'],title=data['title'],summary=data['summary'],date=date.isoformat(),teams=teams,bodyHtml=markdown_to_html(body.strip()))

def main():
    result = []
    ids = set()
    for file in sorted((ROOT/'articles').glob('*.md')):
        try: article = parse_article(file)
        except Exception as e: raise SystemExit(f'{file.name}: {e}') from e
        if article['id'] in ids: raise SystemExit(f'Duplicate id: {article["id"]}')
        ids.add(article['id']); result.append(article)
    result.sort(key=lambda a:(a['season'],a['week'],a['date'],a['id']), reverse=True)
    target = ROOT/'data/stories.json'
    target.write_text(json.dumps(result,indent=2,ensure_ascii=False)+'\n',encoding='utf-8')
    print(f'Published {len(result)} article(s) -> data/stories.json')

if __name__ == '__main__': main()

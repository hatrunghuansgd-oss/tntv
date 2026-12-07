#!/usr/bin/env python3
"""Rebuild D1 seed from locally sourced 1,259 questions. No public copy of answers."""
import json, hashlib, collections, pathlib, re, sqlite3
ROOT=pathlib.Path(__file__).resolve().parents[1]
SOURCE=ROOT/'data'/'questions_frozen_1259.json'
OUT=ROOT/'seed';OUT.mkdir(exist_ok=True)
Q=json.loads(SOURCE.read_text(encoding='utf-8'))['questions']
W=json.loads((ROOT/'data'/'writing_30.json').read_text(encoding='utf-8'))
assert len(Q)==1259,(len(Q),'Expected 1259 questions')
assert len(W)==30,(len(W),'Expected 30 writing prompts')
TYPES=('mcq','fill','match','order','classify','choose')
issues=[];seen_ids=set();normalized_prompts=collections.defaultdict(list)
def norm(s):return re.sub(r'\s+',' ',str(s).lower().strip())
def quoted(s):return "'"+str(s).replace("'","''").replace('\x00','')+"'"
stat=collections.Counter();origin=collections.Counter()
rows=[]
for i,q in enumerate(Q):
    key=q.get('id'); t=q.get('type'); p=q.get('prompt'); a=q.get('answer');
    if not key or key in seen_ids:issues.append({'id':key,'issue':'duplicate or empty id'});continue
    seen_ids.add(key);stat[t]+=1;origin[q.get('origin','')]+=1
    normalized_prompts[norm(p)].append(key)
    if t not in TYPES:issues.append({'id':key,'issue':'unsupported type'})
    if not p:issues.append({'id':key,'issue':'empty prompt'})
    if t in ('mcq','choose') and (not isinstance(a,int) or not isinstance(q.get('options'),list) or not 0<=a<len(q.get('options',[]))):issues.append({'id':key,'issue':'invalid option answer'})
    if t in ('match','classify') and (not isinstance(a,list) or not all(isinstance(x,list) and len(x)==2 for x in a)):issues.append({'id':key,'issue':'invalid pair list'})
    if t=='order' and not isinstance(a,list):issues.append({'id':key,'issue':'invalid order'})
    if t=='fill' and not isinstance(a,str):issues.append({'id':key,'issue':'invalid fill'})
    payload=json.dumps(q,ensure_ascii=False,separators=(',',':'))
    row=[key,t,q.get('topic','mo-rong'),int(q.get('level',1)),payload,q.get('origin',''),q.get('source',''),q.get('rights_status','review_required'),q.get('quality_note','')]
    rows.append('INSERT OR IGNORE INTO question_bank(id,qtype,topic,level,payload,origin,source,rights_status,review_note,active) VALUES('+','.join(map(quoted,row))+',1);')
for p,ids in normalized_prompts.items():
    if len(ids)>1 and p:issues.append({'ids':ids,'issue':'potential duplicate prompt'})
if len(rows)!=1259:raise RuntimeError('Not all questions were retained')
(OUT/'01_questions_frozen.sql').write_text('-- Frozen owner-selected bank of 1,259 questions.\n'+'\n'.join(rows)+'\nUPDATE bank_meta SET version=4,updated_at=CURRENT_TIMESTAMP WHERE id=1;\n',encoding='utf-8')
writing=[]
for x in W:
    vals=[x['id'],x['topic'],x['prompt'],json.dumps(x['rubric'],ensure_ascii=False),int(x.get('total_points',60)),x.get('origin',''),x.get('notes','')]
    writing.append('INSERT OR IGNORE INTO writing_prompts(id,topic,prompt,rubric,total_points,origin,note,active) VALUES('+','.join(map(quoted,vals))+',1);')
(OUT/'02_writing_frozen.sql').write_text('-- Writing prompts authored for practice; not an official rubric.\n'+'\n'.join(writing)+'\n',encoding='utf-8')
# Validate the final SQL against SQLite without changing any original data.
db=sqlite3.connect(':memory:')
for f in sorted((ROOT/'migrations').glob('*.sql')):db.executescript(f.read_text(encoding='utf-8'))
for f in sorted(OUT.glob('*.sql')):db.executescript(f.read_text(encoding='utf-8'))
qcount=db.execute('SELECT COUNT(*) FROM question_bank').fetchone()[0];wcount=db.execute('SELECT COUNT(*) FROM writing_prompts').fetchone()[0]
assert qcount==1259 and wcount==30,(qcount,wcount)
check=db.execute('PRAGMA integrity_check').fetchone()[0];assert check=='ok',check
report={'frozen_release':'4.0','questions':qcount,'writing':wcount,'by_type':dict(stat),'by_origin':dict(origin),'question_ids_unique':len(seen_ids)==1259,'integrity_check':check,'structural_issues':issues[:300], 'structural_issue_count':len(issues),'rights_unknown_or_review':sum(x.get('rights_status') in ('unknown','review_required') for x in Q),'status_note':'Owner has selected the bank for inclusion; independent professional review/rights clearance have not been completed.'}
report['sha256_questions']=hashlib.sha256(SOURCE.read_bytes()).hexdigest()
(ROOT/'data'/'RELEASE_AUDIT.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps({'questions':qcount,'writing':wcount,'by_type':stat,'structural_issues':len(issues),'rights_unknown':report['rights_unknown_or_review']},ensure_ascii=False))

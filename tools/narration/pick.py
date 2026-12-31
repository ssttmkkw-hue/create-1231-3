"""从检查报告里给每一句选一条录音：先看听写有没有错，再看音质评分，过快的扣分。用法：pick.py <report.json> <picks.json> [手工指定 句号=种子 …]"""
import sys,json,collections
R=json.load(open(sys.argv[1])); C=collections.defaultdict(list); OK=[['舌','折'],['颤','掺'],['的','地'],['地','的'],['浩','好']]
for k,v in R.items():
    i,s=k.rsplit('-',1); bad=sum(max(len(a),len(b)) for a,b in v['bad'] if [a,b] not in OK); C[i].append((bad*1.2+max(0,v['rate']-5.4)*.6-(v['mos'] or 3.5),int(s)))
P={i:min(x)[1] for i,x in C.items()}
for a in sys.argv[3:]: i,s=a.split('='); P[i]=int(s)
json.dump(P,open(sys.argv[2],'w'),indent=0); print({i:s for i,s in P.items() if s!=1})
print('仍有疑问：',[(k,v['bad']) for k,v in R.items() if P[k.rsplit('-',1)[0]]==int(k.rsplit('-',1)[1]) and [b for b in v['bad'] if b not in OK]])

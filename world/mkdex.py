# world/dex.json 만들기: 어드벤처(../poke)의 rzdex.json + rz/<키>/<키>.pmd.json 에서 오픈월드가 쓰는 것만 뽑아요
# 형식: 키 → [번호, 이름, 타입, 능력치6, [], 진화[[다음키, 레벨]], 동작{walk/idle/attack: [파일, 가로, 세로, 장수, 시간]}, 확장자, 종류(0 포켓몬 · 1 폼(메가 등) · 2 디지몬)]
import json, os
P = '../poke/'
d = json.load(open(P + 'rzdex.json'))
out = {}
for k, v in d.items():
    if k.startswith('NC_') and not k.startswith('NC_nd_'):
        continue  # 디지몬(NC_nd_)만 · 그 밖의 새 캐릭터는 아직 안 넣어요
    f = P + 'rz/' + k + '/' + k + '.pmd.json'
    if not os.path.exists(f):
        continue
    m = json.load(open(f))
    an = {}
    for st in ('walk', 'idle', 'attack'):
        a = m['anims'].get(st)
        if a:
            an[st] = [a['f'], a['w'], a['h'], a['n'], a['d']]
    if 'idle' not in an and 'walk' not in an:
        continue
    ext = 'png'
    for e in ('png', 'webp'):
        if os.path.exists(P + 'rz/' + k + '/' + (an.get('idle') or an['walk'])[0] + '-Anim.' + e):
            ext = e
    evo, seen = [], set()
    for e in v[6]:
        to = e[0]
        if to in seen or to not in d:
            continue
        seen.add(to)
        evo.append([to, e[2] if e[1] == 'Level' and isinstance(e[2], int) else 36])
    kind = 2 if v[0] >= 20000 else (1 if '_' in k else 0)
    out[k] = [v[0], v[1], v[2], v[3], [], evo[:1], an, ext, kind]
json.dump(out, open('dex.json', 'w'), ensure_ascii=False, separators=(',', ':'))
import collections
print(len(out), collections.Counter(x[8] for x in out.values()), os.path.getsize('dex.json') // 1024, 'KB')

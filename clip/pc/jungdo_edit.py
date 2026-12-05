#!/usr/bin/env python3
"""정도 영상 편집 프로그램 (계획서로 만드는 편집기)

  python jungdo_edit.py look  <영상폴더>         영상마다 장면 사진표(1초마다) + 움직임 점수를 만들어요 (클로드가 보고 장면을 골라요)
  python jungdo_edit.py render <계획서.json>     계획서대로 mp4를 만들어요

계획서(plan.json) 예시:
{
  "output": "out/shorts_20261205.mp4",
  "aspect": "9:16",                 // 9:16 세로 · 16:9 가로 · 1:1
  "title": "12월 승급심사",           // 첫 장면에 크게 (빈칸이면 안 넣음)
  "logo": true,                     // 오른쪽 위 정도 마크 + 끝 화면
  "music": "beat",                  // beat · calm · none · 음악 파일 경로
  "music_volume": 0.6,
  "orig_volume": 0.3,               // 원래 소리(기합 · 말소리) 크기
  "end_card": "용인대 정도 태권도 2관",
  "scenes": [
    {"src": "a.mp4", "in": 3.2, "out": 5.4, "caption": "격파 성공!", "focus_x": 0.55, "speed": 1.0},
    {"src": "b.mp4", "in": 10, "out": 12, "slow": true}
  ]
}
필요한 것: ffmpeg · ffprobe (PATH에 있어야 해요) · python 패키지 pillow · numpy
"""
import json, os, sys, subprocess, shutil, tempfile, math, wave, glob

HERE = os.path.dirname(os.path.abspath(__file__))
FPS = 30
BPM = 120

def run(cmd):
    r = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, encoding='utf-8', errors='replace')
    if r.returncode != 0:
        raise RuntimeError('ffmpeg 실패:\n' + ' '.join(cmd) + '\n' + r.stderr[-1500:])
    return r.stdout

def probe(path):
    o = json.loads(run(['ffprobe', '-v', 'error', '-print_format', 'json', '-show_streams', '-show_format', path]))
    v = next((s for s in o['streams'] if s['codec_type'] == 'video'), None)
    a = any(s['codec_type'] == 'audio' for s in o['streams'])
    w, h = int(v['width']), int(v['height'])
    rot = 0
    for sd in v.get('side_data_list', []) or []:
        if 'rotation' in sd: rot = int(float(sd['rotation']))
    if 'tags' in v and 'rotate' in v['tags']: rot = int(v['tags']['rotate'])
    if abs(rot) % 180 == 90: w, h = h, w          # ffmpeg가 저절로 돌려서 읽으니까 보이는 크기로
    dur = float(o['format'].get('duration') or v.get('duration') or 0)
    return {'w': w, 'h': h, 'dur': dur, 'audio': a}

def font(size, bold=True):
    from PIL import ImageFont
    cands = [os.path.join(HERE, 'fonts', 'BlackHanSans-Regular.ttf'),
             r'C:\Windows\Fonts\malgunbd.ttf', r'C:\Windows\Fonts\malgun.ttf',
             '/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc', '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc']
    for c in cands:
        if os.path.exists(c):
            try: return ImageFont.truetype(c, size, index=0) if c.endswith('.ttc') else ImageFont.truetype(c, size)
            except Exception: pass
    return ImageFont.load_default()

def text_png(path, W, H, text, y_frac, size, color=(255, 255, 255), band=True):
    from PIL import Image, ImageDraw
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im); f = font(size)
    lines = wrap(d, text, f, W * 0.88)
    lh = int(size * 1.2); tot = lh * len(lines); y0 = int(H * y_frac - tot / 2)
    if band: d.rectangle([0, y0 - size * 0.35, W, y0 + tot + size * 0.25], fill=(0, 0, 0, 110))
    for i, ln in enumerate(lines):
        tw = d.textlength(ln, font=f); x = (W - tw) / 2; y = y0 + i * lh
        d.text((x, y), ln, font=f, fill=color + (255,), stroke_width=max(2, size // 12), stroke_fill=(0, 0, 0, 255))
    im.save(path)

def wrap(d, text, f, maxw):
    out = []
    for para in str(text).split('\n'):
        cur = ''
        for ch in para:
            if d.textlength(cur + ch, font=f) > maxw and cur:
                k = cur.rfind(' ')
                if k > 0: out.append(cur[:k]); cur = cur[k + 1:] + ch
                else: out.append(cur); cur = ch
            else: cur += ch
        out.append(cur)
    return out

def logo_png(path, size):
    from PIL import Image, ImageDraw
    src = os.path.join(HERE, 'logo.png')
    lg = Image.open(src).convert('RGBA'); lg.thumbnail((size, size))
    pad = size // 10
    bg = Image.new('RGBA', (lg.width + pad * 2, lg.height + pad * 2), (0, 0, 0, 0))
    ImageDraw.Draw(bg).rounded_rectangle([0, 0, bg.width - 1, bg.height - 1], radius=pad * 2, fill=(255, 255, 255, 225))
    bg.alpha_composite(lg, (pad, pad)); bg.save(path)

def end_png(path, W, H, title, sub):
    from PIL import Image, ImageDraw
    im = Image.new('RGB', (W, H), (246, 246, 244)); d = ImageDraw.Draw(im)
    lg = Image.open(os.path.join(HERE, 'logo.png')).convert('RGBA'); s = int(min(W, H) * 0.5); lg.thumbnail((s, s))
    im.paste(lg, ((W - lg.width) // 2, int(H * 0.5 - lg.height * 0.8)), lg)
    if title:
        f = font(int(min(W, H) * 0.08)); tw = d.textlength(title, font=f); d.text(((W - tw) / 2, H * 0.5 + lg.height * 0.3), title, font=f, fill=(27, 42, 90))
    if sub:
        f2 = font(int(min(W, H) * 0.042)); tw = d.textlength(sub, font=f2); d.text(((W - tw) / 2, H * 0.5 + lg.height * 0.3 + min(W, H) * 0.11), sub, font=f2, fill=(74, 84, 112))
    im.save(path)

def music(path, kind, dur):
    import numpy as np
    sr = 44100; n = int((dur + 1) * sr); L = np.zeros(n); beat = 60 / BPM
    t_all = np.arange(n) / sr
    def env(length, decay): t = np.arange(length) / sr; return np.exp(-t / decay)
    def add(at, sig):
        i = int(at * sr)
        if i >= n: return
        e = min(n, i + len(sig)); L[i:e] += sig[:e - i]
    rng = np.random.default_rng(1)
    def kick(at):
        ln = int(.3 * sr); t = np.arange(ln) / sr; f = 45 + 105 * np.exp(-t / .03)
        add(at, .9 * np.sin(2 * np.pi * np.cumsum(f) / sr) * env(ln, .09))
    def hat(at, v): ln = int(.05 * sr); x = rng.standard_normal(ln); x = np.diff(np.concatenate([[0], x])); add(at, v * x * env(ln, .012))
    def clap(at): ln = int(.18 * sr); x = rng.standard_normal(ln); add(at, .35 * x * env(ln, .05))
    def tone(at, d, f, v, shape='saw'):
        ln = int(d * sr); t = np.arange(ln) / sr
        w = (2 * ((t * f) % 1) - 1) if shape == 'saw' else np.sin(2 * np.pi * f * t) if shape == 'sin' else np.sign(np.sin(2 * np.pi * f * t))
        a = np.minimum(1, t / .01) * np.exp(-t / (d * .5)); add(at, v * w * a)
    R = [110, 87.31, 130.81, 98]; CH = [[220, 261.6, 329.6], [174.6, 220, 261.6], [130.8, 164.8, 196], [196, 246.9, 293.7]]
    b = 0
    while b * beat < dur + .5:
        t = b * beat; bar = (b // 4) % 4; ib = b % 4
        if kind == 'calm':
            if ib == 0:
                for f in CH[bar]: tone(t, beat * 4, f, .05, 'sin')
                tone(t, beat * 4, R[bar], .2, 'sin')
            tone(t + beat / 2, beat * .9, CH[bar][(b * 2) % 3] * 2, .04, 'sin')
        else:
            kick(t); hat(t, .12); hat(t + beat / 2, .09)
            if ib in (1, 3): clap(t)
            tone(t, beat * .45, R[bar], .12); tone(t + beat / 2, beat * .45, R[bar] * (1.5 if ib == 3 else 1), .1)
            if ib in (1, 3):
                for f in CH[bar]: tone(t + beat / 2, beat * .3, f * 2, .02, 'sq')
        b += 1
    # 낮은 소리만 남기는 간단한 필터(톱니파가 너무 쨍하지 않게)
    k = 6; L = np.convolve(L, np.ones(k) / k, mode='same')
    L = L / (np.abs(L).max() + 1e-9) * .8
    fo = int(1.5 * sr); L[-fo:] *= np.linspace(1, 0, fo)
    pcm = (L * 32767).astype('<i2'); st = np.stack([pcm, pcm], 1).tobytes()
    with wave.open(path, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes(st)

def dims(aspect):
    return {'9:16': (1080, 1920), '16:9': (1920, 1080), '1:1': (1080, 1080)}.get(aspect, (1080, 1920))

def scene_clip(i, sc, P, W, H, tmp, base):
    src = sc['src'] if os.path.isabs(sc['src']) else os.path.join(base, sc['src'])
    info = probe(src); a, b = float(sc.get('in', 0)), float(sc.get('out', info['dur']))
    speed = .5 if sc.get('slow') else float(sc.get('speed', 1))
    sa, oa = info['w'] / info['h'], W / H; fx = float(sc.get('focus_x', .5))
    if sa < oa * .8:   # 세로 영상을 가로 화면에: 흐린 배경 + 가운데
        vf = (f"split[bg][fg];[bg]scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},boxblur=30:3,eq=brightness=-0.12[bb];"
              f"[fg]scale=-2:{H}[ff];[bb][ff]overlay=(W-w)/2:0")
    else:
        if sa > oa: ch = info['h']; cw = ch * oa
        else: cw = info['w']; ch = cw / oa
        x = max(0, min(info['w'] - cw, fx * info['w'] - cw / 2)); y = (info['h'] - ch) / 2
        vf = f"crop={int(cw)//2*2}:{int(ch)//2*2}:{int(x)}:{int(y)},scale={W}:{H}"
    vf += f",setsar=1,fps={FPS},setpts=(PTS-STARTPTS)/{speed}"
    seg = (b - a) / speed
    vf += f",fade=t=in:st=0:d=0.12"
    inputs = ['-ss', f'{a:.3f}', '-t', f'{b - a:.3f}', '-i', src]
    ov = []
    cap = sc.get('caption')
    if i == 0 and P.get('title'):
        tp = os.path.join(tmp, f't{i}.png'); text_png(tp, W, H, P['title'], .66, int(min(W, H) * .11)); ov.append((tp, 0, min(seg, 3)))
    if cap:
        cp = os.path.join(tmp, f'c{i}.png'); text_png(cp, W, H, cap, .8, int(min(W, H) * .075)); ov.append((cp, 0.1, seg))
    fc = f"[0:v]{vf}[v0]"; last = 'v0'
    for k, (png, s0, s1) in enumerate(ov):
        inputs += ['-loop', '1', '-t', f'{seg:.3f}', '-i', png]
        fc += f";[{k + 1}:v]format=rgba[o{k}];[{last}][o{k}]overlay=0:0:enable='between(t,{s0},{s1})'[v{k + 1}]"; last = f'v{k + 1}'
    vol = float(P.get('orig_volume', .3)) if P.get('music', 'beat') != 'none' else 1.0
    if info['audio']:
        at = f"atempo={speed}" if speed >= .5 else "atempo=0.5"
        fc += f";[0:a]{at},volume={vol},aresample=48000,aformat=channel_layouts=stereo,afade=t=in:d=0.08[a]"; amap = '[a]'
    else:
        inputs += ['-f', 'lavfi', '-t', f'{seg:.3f}', '-i', 'anullsrc=r=48000:cl=stereo']; amap = f'{len(ov) + 1}:a'
    out = os.path.join(tmp, f's{i:03d}.mp4')
    run(['ffmpeg', '-y', '-loglevel', 'error'] + inputs + ['-filter_complex', fc, '-map', f'[{last}]', '-map', amap, '-t', f'{seg:.3f}',
         '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2', out])
    return out, seg

def render(plan_path):
    P = json.load(open(plan_path, encoding='utf-8')); base = os.path.dirname(os.path.abspath(plan_path))
    W, H = dims(P.get('aspect', '9:16')); tmp = tempfile.mkdtemp(prefix='jungdo_')
    try:
        parts, total = [], 0.0
        N = len(P['scenes'])
        for i, sc in enumerate(P['scenes']):
            o, d = scene_clip(i, sc, P, W, H, tmp, base); parts.append(o); total += d
            print(f'[{int((i + 1) / (N + 2) * 100)}%] 장면 {i + 1}/{N} 완료', flush=True)
        if P.get('logo', True) or P.get('end_card'):
            ep = os.path.join(tmp, 'end.png'); end_png(ep, W, H, P.get('title', ''), P.get('end_card', '용인대 정도 태권도 2관'))
            eo = os.path.join(tmp, 'end.mp4')
            run(['ffmpeg', '-y', '-loglevel', 'error', '-loop', '1', '-t', '2.5', '-i', ep, '-f', 'lavfi', '-t', '2.5', '-i', 'anullsrc=r=48000:cl=stereo',
                 '-vf', f'scale={W}:{H},fps={FPS},format=yuv420p,fade=t=in:d=0.4', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-c:a', 'aac', '-ar', '48000', '-ac', '2', '-shortest', eo])
            parts.append(eo); total += 2.5
        lst = os.path.join(tmp, 'list.txt')
        with open(lst, 'w', encoding='utf-8') as f:
            for p in parts: f.write("file '" + p.replace('\\', '/') + "'\n")
        joined = os.path.join(tmp, 'joined.mp4')
        run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', joined])
        print(f'[{int((N + 1) / (N + 2) * 100)}%] 음악 · 마크 넣는 중', flush=True)
        out = P.get('output') or 'out.mp4'
        out = out if os.path.isabs(out) else os.path.join(base, out); os.makedirs(os.path.dirname(out) or '.', exist_ok=True)
        inputs = ['-i', joined]; fc = '[0:v]copy[v]'; vlast = 'v'
        if P.get('logo', True):
            lp = os.path.join(tmp, 'logo.png'); logo_png(lp, int(min(W, H) * .16)); inputs += ['-i', lp]
            fc = f"[0:v][1:v]overlay=W-w-{int(W * .03)}:{int(H * .02)}:enable='lt(t,{total - 2.5:.2f})'[v]"
        mk = P.get('music', 'beat'); am = '[0:a]'
        if mk and mk != 'none':
            if mk in ('beat', 'calm'):
                mp = os.path.join(tmp, 'music.wav'); music(mp, mk, total)
            else:
                mp = mk if os.path.isabs(mk) else os.path.join(base, mk)
            k = len([x for x in inputs if x == '-i'])
            inputs += ['-stream_loop', '-1', '-i', mp]
            mv = float(P.get('music_volume', .6))
            fc += f";[{k}:a]atrim=0:{total:.2f},volume={mv},afade=t=out:st={max(0, total - 2):.2f}:d=2[m];[0:a][m]amix=inputs=2:duration=first:normalize=0[a]"; am = '[a]'
        run(['ffmpeg', '-y', '-loglevel', 'error'] + inputs + ['-filter_complex', fc, '-map', f'[{vlast}]', '-map', am,
             '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', out])
        print(f'[100%] 완성: {out} ({total:.1f}초)', flush=True)
        return out
    finally:
        shutil.rmtree(tmp, ignore_errors=True)

def look(folder):
    """영상마다 1초 간격 장면 사진표 + 움직임 점수(json)"""
    from PIL import Image, ImageDraw
    import numpy as np
    vids = sorted([p for p in glob.glob(os.path.join(folder, '*')) if p.lower().endswith(('.mp4', '.mov', '.m4v', '.webm', '.avi', '.mkv'))])
    od = os.path.join(folder, '_look'); os.makedirs(od, exist_ok=True); report = []
    for vi, v in enumerate(vids):
        info = probe(v); step = 1 if info['dur'] <= 120 else 2
        raw = run_bytes(['ffmpeg', '-loglevel', 'error', '-i', v, '-vf', f'fps=4,scale=64:36', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'])
        fr = np.frombuffer(raw, np.uint8).reshape(-1, 36, 64).astype(np.int16)
        mo = np.abs(np.diff(fr, axis=0)).mean(axis=(1, 2)) if len(fr) > 1 else np.zeros(1)
        per = [round(float(mo[i * 4:(i + 1) * 4].mean()), 2) if i * 4 < len(mo) else 0 for i in range(int(info['dur']) + 1)]
        tw = 240; th = int(tw * info['h'] / info['w']); tw, th = (tw, th) if th <= 240 else (int(240 * info['w'] / info['h']), 240)
        raw2 = run_bytes(['ffmpeg', '-loglevel', 'error', '-i', v, '-vf', f'fps=1/{step},scale={tw}:{th}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'])
        fs = np.frombuffer(raw2, np.uint8).reshape(-1, th, tw, 3)
        cols = 8; rows = math.ceil(len(fs) / cols); sheet = Image.new('RGB', (cols * tw, rows * (th + 18)), (20, 20, 24)); d = ImageDraw.Draw(sheet)
        for k, f in enumerate(fs):
            x, y = (k % cols) * tw, (k // cols) * (th + 18); sheet.paste(Image.fromarray(f), (x, y + 18))
            t = k * step; m = per[min(t, len(per) - 1)]; d.text((x + 4, y + 2), f'{t // 60}:{t % 60:02d}  move {m}', fill=(255, 220, 80) if m > 8 else (200, 200, 200))
        sp = os.path.join(od, f'{vi + 1:02d}_{os.path.splitext(os.path.basename(v))[0]}.jpg'); sheet.save(sp, quality=82)
        report.append({'src': os.path.basename(v), 'dur': round(info['dur'], 2), 'w': info['w'], 'h': info['h'], 'audio': info['audio'], 'sheet': sp, 'move_per_sec': per})
        print(f'[{int((vi + 1) / len(vids) * 100)}%] {os.path.basename(v)} ({info["dur"]:.0f}초)', flush=True)
    json.dump(report, open(os.path.join(od, 'look.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('사진표 폴더:', od)

def run_bytes(cmd):
    r = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    if r.returncode != 0: raise RuntimeError(r.stderr.decode('utf-8', 'replace')[-800:])
    return r.stdout

if __name__ == '__main__':
    if len(sys.argv) < 3: print(__doc__); sys.exit(1)
    if not shutil.which('ffmpeg'): print('ffmpeg가 없어요. 설치하세요: winget install Gyan.FFmpeg'); sys.exit(1)
    {'look': look, 'render': render}[sys.argv[1]](sys.argv[2])

"""Regenerate Turkish audio from original lesson text. Python 3.12, espeakng-loader 0.2.4 and lameenc 1.9.0."""
from pathlib import Path
import ctypes as c
import espeakng_loader as es
import json, hashlib, lameenc
lib=es.load_library()
rate=lib.espeak_Initialize(2,0,es.get_data_path().encode(),0x8000)
assert rate==22050,rate
assert lib.espeak_SetVoiceByName(b'tr')==0
lib.espeak_SetParameter(1,145,0)
samples=[]
@c.CFUNCTYPE(c.c_int,c.c_void_p,c.c_int,c.c_void_p)
def receive(ptr,n,events):
    if ptr and n:samples.append(c.string_at(ptr,2*n))
    return 0
lib.espeak_SetSynthCallback(receive)
def render(text):
    samples.clear()
    raw=text.encode()
    assert lib.espeak_Synth(raw,c.c_size_t(len(raw)+1),0,1,0,1,None,None)==0
    pcm=b"".join(samples)
    assert len(pcm)>10000 and any(pcm)
    mp3=lameenc.Encoder()
    mp3.set_in_sample_rate(rate)
    mp3.set_channels(1)
    mp3.set_bit_rate(64)
    mp3.set_quality(2)
    return bytes(mp3.encode(pcm)+mp3.flush())

starter="""Burada var mı bilmiyorum. Benim için kontrol eder misiniz?
Şarj aleti var mı?
Hangi modeli arıyorsunuz?
Şu modeli arıyorum.
Modelini bilmiyorum. Fotoğrafını gösterebilir miyim?
Şu an elimizde yok.
Başka şubenizde var mı?
Ne zaman gelir?
Teşekkür ederim, iyi günler.
Kulaklık var mı?
Pil var mı?
evdeyim
okuldayım
parktayım
işteyim
Ben de evdeyim.
Evde misin?
Neredesin?""".splitlines()
import re
for file in ('scenes.ts','AfterHours.tsx'):
    source=Path(file).read_text('utf8').split('= [')[-1].split('];')[0]
    starter.extend(t for t in re.findall(r'^    "(.+)",$',source,re.M) if t.endswith(('.','?','!')) and not t.startswith(('Find ','Reach ','Order ','Clarify ','Explain ','Confirm ')))
out=Path('audio-source')
out.mkdir(exist_ok=True)
def build(text):
    audio=render(text)
    key=hashlib.sha256(audio).hexdigest()
    (out/(key+'.mp3')).write_bytes(audio)
    return key
result={t:build(t) for t in sorted(set(starter))}
course={}
for u in json.loads(Path("catalog.json").read_text("utf8")):
    pack=json.loads(Path("public"+u['url']).read_text("utf8"))
    for t in [l['tr'] for l in pack['lessons']]+[pack['dialogue'][0]]:
        course[t]=build(t)
Path('voices.json').write_text(json.dumps(dict(starter=result,course=course),ensure_ascii=False,indent=2)+'\n','utf8')
print(len(result),len(course))



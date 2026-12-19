"""Generate missing Turkish audio from original lesson text. Python 3.12, espeakng-loader 0.2.4 and lameenc 1.9.0."""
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

out=Path('audio-source')
out.mkdir(exist_ok=True)
def build(text):
    audio=render(text)
    key=hashlib.sha256(audio).hexdigest()
    (out/(key+'.mp3')).write_bytes(audio)
    return key
# Preserve every published digest. Render only missing targets.
manifest=json.loads(Path("voices.json").read_text("utf8"))
result,course=manifest["starter"],manifest["course"]
for group in Path("content/extension.txt").read_text("utf8").strip().split("# ")[1:]:
    header,*rows=group.strip().splitlines()
    for t in [header.split("|")[5]]+[line.split("|")[0].replace(" / "," ") for line in rows]:
        if t not in course: course[t]=build(t)
Path('voices.json').write_text(json.dumps(dict(starter=result,course=course),ensure_ascii=False,indent=2)+'\n','utf8')
print(len(result),len(course))



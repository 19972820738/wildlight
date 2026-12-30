"""Replay this project's recorded unified diffs locally. Python 3.9+. Writes nothing."""
import csv
from hashlib import sha256
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent / 'Wildlight'
LOG = ROOT / 'trace/events.jsonl'
HUNK = re.compile(r'^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@')

def check(ok, msg):
    if not ok:
        raise ValueError(msg)

def digest(b):
    return sha256(b).hexdigest()

def read(name):
    p = (ROOT / name).resolve()
    check(ROOT.resolve() in p.parents, 'Unexpected path')
    return p.read_bytes()

def lf(raw):
    return raw.decode('utf-8').replace('\r\n','\n')

def restore(text, change):
    # difflib used universal newlines. Accept a layout only if both byte length
    # and the recorded digest agree. Some files use CRLF only on the last line.
    raw = text.encode('utf-8')
    final = read(change['file'])
    layouts = [raw, raw.replace(b'\n', b'\r\n')]
    if raw.endswith(b'\n'):
        layouts.append(raw[:-1] + b'\r\n')
    # The first UI script was saved in two blocks. Each block can end in CRLF.
    if change['size']==len(raw)+2 and raw.endswith(b'\n'):
        parts=raw.splitlines(True)
        for cut,line in enumerate(parts[1:],1):
            if line.startswith((b' function ',b' const ',b' window.',b' box.',b' $(')):
                layouts.append(b''.join(parts[:cut])[:-1]+b'\r\n'+b''.join(parts[cut:])[:-1]+b'\r\n')
    if lf(final) == text:
        layouts.append(final)
    for data in layouts:
        if len(data)==change['size'] and digest(data)==change['sha256']:
            return data
    raise ValueError('Could not reproduce bytes of ' + change['file'])

def apply(block, before, change):
    """Validate preimage context, removed lines and both line counts per hunk."""
    src, out, cursor, added, removed = lf(before).splitlines(True), [], 0, 0, 0
    lines=block.splitlines(True)
    name=change['file']
    check(lines[:2]==['--- a/'+name+'\n','+++ b/'+name+'\n'], name+' header')
    i=2
    while i<len(lines):
        m=HUNK.match(lines[i])
        check(m, name+' bad hunk')
        start,old,place,new=[int(v or 1) for v in m.groups()]
        offset=start-1 if old else start
        check(cursor<=offset<=len(src), name+' line offset')
        out.extend(src[cursor:offset])
        cursor=offset
        n=len(out)
        check(n==(place-1 if new else place), name+' output offset')
        i+=1
        while i<len(lines) and not lines[i].startswith('@@ '):
            prefix,value=lines[i][0],lines[i][1:]
            check(prefix in ' +-', name+' bad line')
            if prefix!='+':
                check(cursor<len(src) and src[cursor]==value, name+' preimage')
                cursor+=1
            if prefix!='-':
                out.append(value)
            added+=prefix=='+'
            removed+=prefix=='-'
            i+=1
        check((cursor-offset,len(out)-n)==(old,new), name+' hunk sizes')
    check((added,removed)==(change['added'],change['removed']), name+' totals')
    return restore(''.join(out+src[cursor:]),change)

def replay():
    entries=[json.loads(line) for line in LOG.read_text('utf-8').splitlines()]
    check(len(entries)==11, 'Unexpected stage count')
    files,history,ledger={},[],[]
    for i,event in enumerate(entries,1):
        check(event['step']==i and event['patch']==f'trace/diffs/{i:02}.patch','Step index')
        patch=read(event['patch'])
        check(digest(patch)==event['sha256'], 'Patch digest '+str(i))
        blocks=[b for b in re.split(r'(?m)(?=^--- a/)',lf(patch)) if b]
        diffs={}
        for change in event['changes']:
            name=change['file']
            if 'added' in change:
                block=blocks.pop(0)
                files[name]=apply(block,files.get(name,b''),change)
                diffs[name]=block
            else:
                check(name.startswith(('preview/','vendor/')), 'Unexpected asset')
                content=read(name)
                check(len(content)==change['size'] and digest(content)==change['sha256'],name+' asset')
                files[name]=content
            ledger.append([str(i),event['at'],event['title'],name,str(change['size']),
                           str(change.get('added','')),str(change.get('removed','')),change['sha256']])
        check(not blocks, 'Untracked patch')
        history.append((event,diffs,files.copy()))
    check(all(read(name)==data for name,data in files.items()),'Final source mismatch')
    with (ROOT/'trace/changes.csv').open(encoding='utf-8-sig',newline='') as f:
        check(list(csv.reader(f))[1:]==ledger, 'CSV mismatch')
    return history

if __name__=='__main__':
    history=replay()
    for event,diffs,files in history:
        print(f"OK {event['step']:02}  {len(diffs)} text, {len(event['changes'])-len(diffs)} assets")
    print('PASS:',len(history),'stages,',sum(len(e['changes']) for e,_,_ in history),
          'file events,',len(history[-1][2]),'final files. Local file history only.')

"""Record observable changes, not chat transcripts. Run with Python 3.9+."""
from pathlib import Path
from datetime import datetime
import difflib
import hashlib
import json
import sys

ROOT = Path(__file__).resolve().parents[1]
TRACE = ROOT / 'trace'
STATE = ROOT.parent / 'build' / 'wildlight-history'
LOG = TRACE / 'events.jsonl'

def sources():
    return sorted(p for folder in ('src', 'tools', 'tests', 'vendor', 'preview', 'assets')
                  for p in (ROOT / folder).rglob('*')
                  if p.is_file() and '__pycache__' not in p.parts) + [
                      p for p in (ROOT/'index.html', ROOT/'README.md') if p.exists()]

def digest(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()

def events():
    return [json.loads(line) for line in LOG.read_text('utf-8').splitlines()] if LOG.exists() else []

def browser_data(rows):
    patches = [(ROOT/row['patch']).read_bytes().decode('utf-8') for row in rows]
    return ('window.TRACE='+json.dumps(rows,ensure_ascii=False)+';\n'
            +'window.PATCHES='+json.dumps(patches,ensure_ascii=False)+';\n'
            +'window.RAW_LOG='+json.dumps(LOG.read_bytes().decode('utf-8'),ensure_ascii=False)+';\n')

def record(title, note):
    rows = events()
    changes, patch = [], []
    for path in sources():
        name = path.relative_to(ROOT).as_posix()
        old = STATE / name
        if old.exists() and digest(old) == digest(path):
            continue
        entry = dict(file=name, sha256=digest(path), size=path.stat().st_size)
        if not name.startswith(('vendor/', 'preview/', 'assets/')):
            before = old.read_text('utf-8').splitlines(True) if old.exists() else []
            after = path.read_text('utf-8').splitlines(True)
            lines = list(difflib.unified_diff(before,after,'a/'+name,'b/'+name))
            entry.update(added=sum(l.startswith('+') for l in lines[2:]),
                         removed=sum(l.startswith('-') for l in lines[2:]))
            patch.extend(lines)
        old.parent.mkdir(exist_ok=True, parents=True)
        old.write_bytes(path.read_bytes())
        changes.append(entry)
    assert changes, "No new changes"
    step = len(rows)+1
    diff = TRACE / 'diffs' / f'{step:02}.patch'
    diff.parent.mkdir(exist_ok=True, parents=True)
    diff.write_bytes(''.join(patch).encode())
    event = dict(step=step, at=datetime.now().astimezone().isoformat(timespec='seconds'),
                 title=title, note=note, changes=changes, patch=diff.relative_to(ROOT).as_posix(),
                 sha256=digest(diff))
    with LOG.open('a',encoding='utf-8') as stream:
        stream.write(json.dumps(event,ensure_ascii=False)+'\n')
    rows.append(event)
    (TRACE/'data.js').write_text(browser_data(rows),'utf-8')
    print('Recorded',step,len(changes),'files')

def verify():
    rows = events()
    if not rows or (TRACE/'data.js').read_text('utf-8') != browser_data(rows):
        raise ValueError('Trace viewer data mismatch')
    known = {}
    for i,row in enumerate(rows,1):
        if i != row['step'] or digest(ROOT/row['patch']) != row['sha256']:
            raise ValueError(f'Step or patch mismatch at {i}')
        known.update({v['file']:v['sha256'] for v in row['changes']})
    actual = {p.relative_to(ROOT).as_posix():digest(p) for p in sources()}
    if known != actual:
        changed = [p for p in known.keys() | actual.keys() if known.get(p) != actual.get(p)]
        raise ValueError(f'Source mismatch: {sorted(changed)}')
    print('Verified',len(rows),'steps and',len(known),'files')

def export_csv():
    import csv
    verify()
    path = TRACE / 'changes.csv'
    with path.open('w', encoding='utf-8-sig', newline='') as out:
        writer = csv.writer(out)
        writer.writerow(['阶段','时间','标题','相对路径','字节','新增行','删除行','SHA-256'])
        for row in events():
            for item in row['changes']:
                writer.writerow([row['step'],row['at'],row['title'],item['file'],item['size'],
                                 item.get('added',''),item.get('removed',''),item['sha256']])
    print('Exported',path.name)

if __name__ == '__main__':
    if sys.argv[1:] == ['--verify']:
        verify()
    elif sys.argv[1:] == ['--csv']:
        export_csv()
    elif len(sys.argv) == 3:
        record(*sys.argv[1:])
    else:
        sys.exit('record.py --verify | --csv | TITLE NOTE')

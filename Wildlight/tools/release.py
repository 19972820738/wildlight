"""Prepare a portable release from verified inputs. Exclude local development files."""
from subprocess import run
from zipfile import ZIP_DEFLATED, ZipFile
import sys
from record import ROOT, TRACE, events, sources, verify

def release():
    verify()
    run([sys.executable, '-B', str(ROOT/'tools/record.py'), '--csv'], check=True)
    run([sys.executable, '-B', str(ROOT/'tools/pack.py')], check=True)
    files = sources() + [ROOT/'Play.html', TRACE/'changes.csv', TRACE/'events.jsonl', TRACE/'data.js']
    files.extend(ROOT/row['patch'] for row in events())
    target = ROOT.parent/'星炬之野-面试作品.zip'
    pending = target.with_suffix('.zip.part')
    items = {p.relative_to(ROOT.parent).as_posix(): p for p in files}
    with ZipFile(pending, 'w', ZIP_DEFLATED, compresslevel=9) as archive:
        for key, path in sorted(items.items()):
            archive.write(path, key)
    with ZipFile(pending) as archive:
        if archive.testzip() or set(archive.namelist()) != set(items):
            raise ValueError('Corrupt or incomplete archive')
        for key, path in items.items():
            if archive.read(key) != path.read_bytes():
                raise ValueError(key)
    pending.replace(target)
    print(f'Saved {target.name} ({len(items)} files, {target.stat().st_size} bytes)')

if __name__ == '__main__':
    release()

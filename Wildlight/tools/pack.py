"""Build an independent offline HTML from this release. No CDN, bundler, or server."""
from pathlib import Path
import re
from record import verify, ROOT
verify()
html=(ROOT/'index.html').read_text('utf-8')
def inline(m):
    content=(ROOT/m[1]).read_text('utf-8')
    return '<script>'+re.sub('</script',r'<\\/script',content,flags=re.I)+'</script>'
html=re.sub(r'<script src="([^"]+)"></script>',inline,html)
html=html.replace('<link rel="stylesheet" href="src/ui.css">','<style>'+(ROOT/'src/ui.css').read_text('utf-8')+'</style>',1)
html=html.replace('</head>','<!--\n'+(ROOT/'vendor/THREE-LICENSE.txt').read_text('utf-8')+'\n-->\n</head>',1)
path=ROOT/'Play.html'
path.write_bytes(html.encode())
print(path.name,path.stat().st_size)

#!/usr/bin/env python3
"""Layout KA v2026: injeta o topo e o rodapé únicos (_components/ka-topo.html e ka-rodape.html)
nas páginas que usam o layout novo, entre os marcadores <!-- KA:TOPO --> ... <!-- /KA:TOPO -->
e <!-- KA:RODAPE --> ... <!-- /KA:RODAPE -->. Marca no menu a página atual (aria-current).
Uso: python3 scripts/ka-layout.py   (rodar sempre que mudar o topo ou o rodapé)"""
import pathlib, re
raiz = pathlib.Path(__file__).resolve().parent.parent
topo = (raiz / '_components/ka-topo.html').read_text()
rodape = (raiz / '_components/ka-rodape.html').read_text()
for pag in sorted(raiz.glob('**/index.html')):
    s = pag.read_text()
    if '<!-- KA:TOPO -->' not in s:
        continue
    caminho = '/' + str(pag.parent.relative_to(raiz)).replace('.', '') if pag.parent != raiz else '/'
    caminho = caminho.rstrip('/') or '/'
    t = topo.replace(f'<li><a href="{caminho}">', f'<li><a href="{caminho}" aria-current="page">', 1)
    if caminho == '/home-nova':
        t = t.replace('<li><a href="/">', '<li><a href="/" aria-current="page">', 1)
    s = re.sub(r'<!-- KA:TOPO -->.*?<!-- /KA:TOPO -->', lambda m: '<!-- KA:TOPO -->\n' + t + '<!-- /KA:TOPO -->', s, flags=re.S)
    s = re.sub(r'<!-- KA:RODAPE -->.*?<!-- /KA:RODAPE -->', lambda m: '<!-- KA:RODAPE -->\n' + rodape + '<!-- /KA:RODAPE -->', s, flags=re.S)
    pag.write_text(s)
    print('ok', pag.relative_to(raiz))

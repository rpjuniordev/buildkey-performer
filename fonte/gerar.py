"""Gera o index.html e o README a partir de fonte/. Uso: python3 fonte/gerar.py"""
import base64
import json
from pathlib import Path

# ---- o que muda se o endereço mudar
ENDERECO = "rpjuniordev.github.io/buildkey-performer"      # onde o site abre, sem https
REPO = "github.com/rpjuniordev/buildkey-performer"
VERSAO = "1.0.0"

F = Path(__file__).resolve().parent
FORA = F.parent
APP = "Buildkey Performer"
texto = lambda n: (F / n).read_text("utf-8")
dados = lambda n, t: f"data:{t};base64," + base64.b64encode((F / n).read_bytes()).decode()

apoio = json.loads(texto("apoio.json"))
sons = json.dumps(json.loads(texto("sons.json")), ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
aviso = f"{APP} © 2026 Ronaldo Jr (rpjuniordev). Versão oficial e gratuita só em {REPO}. Se te cobraram por ele, você pagou por algo gratuito."
licenca = (f"Software livre sob a licença GNU GPL v3.0: pode ser usado, estudado e modificado. Quem distribuir o {APP}, mesmo modificado, "
           "tem que manter os créditos e entregar o código-fonte sob a mesma licença.")
# a imagem de compartilhamento só funciona com o endereço completo
cabeca = f'''<link rel="apple-touch-icon" href="apple-touch-icon.png">
<meta property="og:type" content="website"><meta property="og:title" content="{APP}"><meta property="og:description" content="Monte performances para o seu teclado, direto no navegador">
<meta property="og:url" content="https://{ENDERECO}/"><meta property="og:image" content="https://{ENDERECO}/buildkey-performer-compartilhar.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
'''
h = texto("index.html")
for marca, valor in {
    "<!--CABECA-->": cabeca, "<!--ICONE-->": dados("favicon.svg", "image/svg+xml"), "/*CSS*/": (texto("montador.css") + texto("pagina.css")).replace("url(FONTE)", f"url({dados('Poppins-Bold.ttf', 'font/ttf')})"),
    "<!--LOGO-ESCURO-->": dados("logo-escuro.svg", "image/svg+xml"), "<!--LOGO-CLARO-->": dados("logo-claro.svg", "image/svg+xml"),
    "<!--AVISO-->": aviso, "<!--LICENCA-->": licenca, "<!--VERSAO-->": VERSAO, "<!--SITE-->": f'<p><a class="elo" href="https://{REPO}" target="_blank" rel="noopener">{REPO}</a></p>',
    "<!--QR-->": apoio["qr"], "<!--CHAVE-->": apoio["chave"], "<!--CODIGO-->": apoio["codigo"],
    "/*SONS*/": sons, "/*MODX*/": texto("modx.js"), "/*TELA*/": texto("montador.js"), "/*PAGINA*/": texto("pagina.js"),
}.items():
    assert marca in h, marca
    h = h.replace(marca, valor)
(FORA / "index.html").write_text(h, "utf-8")
(FORA / "README.md").write_text(texto("LEIAME-modelo.md").replace("ENDERECO", ENDERECO).replace("REPO", REPO), "utf-8")
print("index.html:", len(h.encode()) // 1024, "KB")

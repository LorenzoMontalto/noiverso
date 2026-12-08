#!/usr/bin/env python3
"""Mette le foto delle carte sul sito, cifrate (dic 2026).

Uso:  python3 controlli/cifra_foto.py <zip o cartella> [chiave.b64]
  - prende ogni immagine (webp, png, jpg) e la porta al formato delle carte: 520×728, ritagliata al centro
    (un po' spostata in alto, dove ci sono i volti), webp qualità 85: come fa il pannello admin;
  - la cifra con AES-GCM (12 byte casuali + dati cifrati) e la scrive in sorgente/foto/<nome>.bin;
  - il nome del file è quello della foto senza estensione (es. "sponalice", "aurormo-v2").
La chiave (32 byte in base64) NON sta nel progetto: di solito in /home/claude/segreti/chiave-foto.b64.
Senza la chiave i file .bin sono solo byte a caso, quindi possono stare su GitHub.
"""
import base64, io, os, sys, zipfile
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from PIL import Image

QUI = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEST = os.path.join(QUI, "sorgente", "foto")
W, H = 520, 728


def formato_carta(dati):
    im = Image.open(io.BytesIO(dati)).convert("RGB")
    if im.size == (W, H):
        out = io.BytesIO(); im.save(out, "WEBP", quality=85); return out.getvalue()
    r = max(W / im.width, H / im.height)
    w, h = round(im.width * r), round(im.height * r)
    im = im.resize((w, h), Image.LANCZOS)
    x = (w - W) // 2
    y = max(0, min(h - H, round(-min(0, (H - h) * .25))))
    out = io.BytesIO(); im.crop((x, y, x + W, y + H)).save(out, "WEBP", quality=85)
    return out.getvalue()


def immagini(sorgente):
    if zipfile.is_zipfile(sorgente):
        with zipfile.ZipFile(sorgente) as z:
            for n in z.namelist():
                if n.lower().endswith((".webp", ".png", ".jpg", ".jpeg")):
                    yield os.path.basename(n), z.read(n)
    else:
        for n in sorted(os.listdir(sorgente)):
            if n.lower().endswith((".webp", ".png", ".jpg", ".jpeg")):
                yield n, open(os.path.join(sorgente, n), "rb").read()


def main():
    sorgente = sys.argv[1]
    chiave = base64.b64decode(open(sys.argv[2] if len(sys.argv) > 2 else "/home/claude/segreti/chiave-foto.b64").read().strip())
    assert len(chiave) == 32
    aes = AESGCM(chiave)
    os.makedirs(DEST, exist_ok=True)
    n = 0
    for nome, dati in immagini(sorgente):
        base = os.path.splitext(nome)[0]
        # le webp esportate dal gioco sono già nel formato giusto: le lascio identiche (niente seconda compressione)
        foto = dati if nome.lower().endswith(".webp") and Image.open(io.BytesIO(dati)).size == (W, H) else formato_carta(dati)
        iv = os.urandom(12)
        open(os.path.join(DEST, base + ".bin"), "wb").write(iv + aes.encrypt(iv, foto, None))
        n += 1
    print(f"{n} foto cifrate in sorgente/foto/")


if __name__ == "__main__":
    main()

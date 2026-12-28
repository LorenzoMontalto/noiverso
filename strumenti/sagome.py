# Sagome dei personaggi: servono a farli uscire dalla cornice nella Battaglia a zone.
#   python3 strumenti/sagome.py <cartella delle foto .webp> <chiave-foto.b64> <isnet-general-use.onnx> [cartella di lavoro]
# Per ogni foto trova il personaggio (modello IS-Net, sul PC: le foto non escono da qui), ne salva solo la trasparenza in
# 300x420 e la cifra come le foto in sorgente/foto/<nome>.s.bin (circa 5 KB). Rifà solo quelle che mancano.
import base64, glob, io, os, sys
import numpy as np, onnxruntime as ort
from PIL import Image
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
FOTO, CHIAVE, MODELLO = sys.argv[1:4]; LAV = sys.argv[4] if len(sys.argv) > 4 else ""
OUT = os.path.join(os.path.dirname(__file__), "..", "sorgente", "foto"); k = AESGCM(base64.b64decode(open(CHIAVE).read().strip())); S = None; n = tot = 0; senza = []
for f in sorted(glob.glob(FOTO + "/*.webp")):
    nome = os.path.basename(f)[:-5]; out = f"{OUT}/{nome}.s.bin"
    if os.path.exists(out): continue
    gia = f"{LAV}/{nome}.png"
    if LAV and os.path.exists(gia): m = Image.open(gia)
    else:
        if S is None: S = ort.InferenceSession(MODELLO, providers=["CPUExecutionProvider"])
        im = Image.open(f).convert("RGB"); a = np.asarray(im.resize((1024, 1024), Image.BILINEAR), np.float32) / 255 - .5
        p = S.run(None, {S.get_inputs()[0].name: a.transpose(2, 0, 1)[None]})[0][0, 0]; m = Image.fromarray(((p - p.min()) / (p.max() - p.min() + 1e-6) * 255).astype(np.uint8)).resize(im.size, Image.LANCZOS)
        if LAV: m.save(gia)
    a = np.clip((np.asarray(m.resize((300, 420), Image.LANCZOS), np.float32) / 255 - .30) / .50, 0, 1)
    if not .06 < a.mean() < .93: senza.append(nome); continue      # sagoma non riuscita: meglio la carta piatta
    x = np.arange(300) / 299; y = np.arange(420) / 419             # sfuma ai lati e in alto, così fuori dalla cornice non si vede il taglio della foto
    a = a * np.clip(np.minimum(x, 1 - x) / .075, 0, 1)[None, :] ** .8 * np.clip(y / .13, 0, 1)[:, None] ** .8
    r = np.zeros((420, 300, 4), np.uint8); r[..., 3] = (a * 255).astype(np.uint8); b = io.BytesIO(); Image.fromarray(r).save(b, "WEBP", quality=40, alpha_quality=55, method=6); d = b.getvalue()
    iv = os.urandom(12); open(out, "wb").write(iv + k.encrypt(iv, d, None)); n += 1; tot += len(d)
    if LAV: os.makedirs(LAV + "/../sag", exist_ok=True); open(f"{LAV}/../sag/{nome}.webp", "wb").write(d)
print(n, "sagome,", tot // 1024, "KB · senza:", len(senza), senza)

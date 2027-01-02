# alone di luce attorno ai bordi accesi, con la trasparenza giusta
import sys, numpy as np, cv2
def alone(f, out, forza=.8, r=.03, lato=None, sat=1.12):
    i = cv2.imread(f, cv2.IMREAD_UNCHANGED).astype(np.float32) / 255
    if i.shape[2] == 3: i = np.dstack([i, np.ones(i.shape[:2], np.float32)])
    c, a = i[..., :3], i[..., 3:]; g = c.mean(2, keepdims=True); c = np.clip(g + (c - g) * sat, 0, 1); p = c * a
    M = p.max(2, keepdims=True); m = p.min(2, keepdims=True); br = p * np.clip((M - .55) / .35, 0, 1) * np.clip((M - m) * 1.8 + .15, 0, 1); w = max(i.shape[:2]); h = np.zeros_like(p)
    for k, q in ((1, .6), (2.6, .5), (6, .35)): h += cv2.GaussianBlur(br, (0, 0), w * r * k / 3) * q
    h = np.clip(h * forza, 0, 1); col = 1 - (1 - p) * (1 - h); al = np.clip(np.maximum(a[..., 0], 1 - (1 - a[..., 0]) * (1 - h.max(2))), 1e-4, 1)
    o = np.dstack([np.clip(col / al[..., None], 0, 1), al])
    if lato: o = cv2.resize(o, lato, interpolation=cv2.INTER_AREA)
    cv2.imwrite(out, (o * 255).round().astype(np.uint8))
if __name__ == '__main__': alone(sys.argv[1], sys.argv[2], float(sys.argv[3]) if len(sys.argv) > 3 else .8)

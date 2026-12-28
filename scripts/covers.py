"""Prepara las portadas de los proyectos (public/covers) a partir de fotos reales
de dominio público: encuadra cada una para que lo importante quede encima de la
tarjeta, la tiñe con el color de su tipo y la guarda en vertical (teléfono) y
apaisada (pantallas anchas).

Las fotos originales no están en el repositorio (pesan mucho). Se bajan a una
carpeta con el nombre que sale en FOTOS. Fuentes y licencias:
  dmaic        Oblea de silicio con sus chips (Six Sigma nació fabricándolos, en Motorola). Dominio público.
               commons.wikimedia.org/wiki/File:Silicon_wafer.jpg
  kaizen       Chispas de lana de acero. CC0.
               commons.wikimedia.org/wiki/File:Iron_wool_(Unsplash).jpg
  a3           Ventilador del túnel de viento de Ames. NASA, dominio público.
               images.nasa.gov/details/ARC-1995-AC95-0203-50
  5s           Terminal de contenedores desde el aire. CC0.
               commons.wikimedia.org/wiki/File:Bukit_Merah,_Singapore_(Unsplash_Q4bmoSPJM18).jpg
  seguimiento  Estelas de estrellas desde la Estación Espacial. NASA, dominio público.
               images.nasa.gov/details/iss073e0427643
  nuevo        Los seis ventiladores del túnel de viento de Ames, 1969. NASA, dominio público.
               images.nasa.gov/details/ARC-1969-AAL-5993

Uso: python scripts/covers.py <carpeta-de-fotos> [carpeta-de-salida] [tipos,separados,por,comas]
"""
import sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image, ImageFilter

# foto; centro de interés (x, y en fracción de la foto); alto del recorte vertical y del apaisado
# (en altos de foto); altura a la que queda el centro en la portada vertical; color (oscuro, medio,
# claro, destello); cuánto se tiñe; exposición.
FOTOS = {
    'dmaic': ('dmaic.jpg', (0.5, 0.5), 1.0, 1.0, 0.27, ('0a0602', '8a4a0a', 'f7b440', 'fff3d2'), 0.72, 1.45),
    'kaizen': ('kaizen.jpg', (0.495, 0.50), 1.22, 1.0, 0.27, ('070201', 'b0300a', 'ff8f45', 'fff0d8'), 0.72, 1.15),
    'a3': ('a3.jpg', (0.435, 0.644), 1.29, 0.98, 0.27, ('02050f', '1a4fc0', '86b6ff', 'f2f8ff'), 0.60, 1.05),
    '5s': ('5s.jpg', (0.62, 0.40), 1.0, 0.86, 0.40, ('020a07', '0d6b4a', '6fe0b2', 'effff8'), 0.74, 0.76),
    'seguimiento': ('seguimiento.jpg', (0.577, 0.30), 1.0, 0.92, 0.30, ('06030f', '4a2bb0', 'b39bff', 'f7f3ff'), 0.88, 1.0),
    'nuevo': ('nuevo.jpg', (0.50, 0.25), 1.0, 0.98, 0.26, ('060607', '55585f', 'c4c7ce', 'ffffff'), 0.9, 0.9),
}
MARCO_A3 = (0, 516, 2048, 2556)  # la foto trae franjas negras arriba y abajo
SIZES = {'-movil': (1080, 2160, 74), '': (1920, 1200, 76)}


def rgb(h):
    return np.array([int(h[i : i + 2], 16) for i in (0, 2, 4)], float) / 255


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def crop(im, cx, cy, h, ratio, ax, ay):
    """Recorta con el centro de interés en (ax, ay); lo que se salga de la foto se funde a negro."""
    W, H = im.size
    hh = h * H
    ww = hh * ratio
    x0, y0 = cx * W - ax * ww, cy * H - ay * hh
    if ww <= W:
        x0 = min(max(x0, 0), W - ww)
    y0 = max(y0, 0)
    box = tuple(round(v) for v in (x0, y0, x0 + ww, y0 + hh))
    return im.crop(box), max(0, (box[3] - H) / hh), max(0, -box[0] / ww)


def wafer(im, w, h, tall):
    """La oblea viene sobre fondo blanco: se recorta en redondo, se gira, se le da la luz que
    barre una oblea de verdad y se pone como un planeta que asoma sobre fondo negro."""
    W, H = im.size
    r0 = min(W, H) * 0.474  # radio de la oblea en la foto; su centro, en (0,494 · 0,497)
    R = w * 0.60 if tall else h * 0.74
    px, py = (w * 0.62, h * 0.305) if tall else (w * 0.70, h * 0.50)
    yy, xx = np.mgrid[0:h, 0:w].astype(float)
    dx, dy = (xx - px) / R, (yy - py) / R
    t = np.deg2rad(-24)
    ux, uy = dx * np.cos(t) - dy * np.sin(t), dx * np.sin(t) + dy * np.cos(t)
    sx, sy = np.clip(W * 0.494 + ux * r0, 0, W - 2), np.clip(H * 0.497 + uy * r0, 0, H - 2)
    a = np.asarray(im, float) / 255
    x0, y0 = sx.astype(int), sy.astype(int)
    fx, fy = (sx - x0)[..., None], (sy - y0)[..., None]
    pic = (a[y0, x0] * (1 - fx) + a[y0, x0 + 1] * fx) * (1 - fy) + (a[y0 + 1, x0] * (1 - fx) + a[y0 + 1, x0 + 1] * fx) * fy
    d = np.hypot(dx, dy)
    ang = np.arctan2(dy, dx)
    sweep = lambda at, width: np.exp(-((np.angle(np.exp(1j * (ang - np.deg2rad(at)))) / np.deg2rad(width)) ** 2)) * smooth(0.02, 0.5, d)
    light = 0.34 + 1.25 * sweep(-128, 17) + 0.6 * sweep(-84, 9) + 1.0 * sweep(52, 20) + 0.45 * sweep(150, 12)
    disc = 1 - smooth(0.985, 0.992, d)
    rim = np.exp(-(((d - 0.985) / 0.006) ** 2)) * (0.35 + light)
    halo = np.exp(-np.clip(d - 0.99, 0, None) * 7) * (d > 0.99) * 0.20 * (0.4 + light)
    return np.clip(pic * (light * disc)[..., None] + (rim + halo)[..., None], 0, 1)


def make(name, src, out):
    f, (cx, cy), hp, hl, ay, pal, tint, exposure = FOTOS[name]
    im = Image.open(f'{src}/{f}').convert('RGB')
    if name == 'a3':
        im = im.crop(MARCO_A3)
    stops = [rgb(c) for c in pal]
    for suffix, (w, h, q) in SIZES.items():
        tall = suffix == '-movil'
        left = missing = 0
        if name == 'dmaic':
            a = wafer(im, w, h, tall)
        else:
            c, missing, left = crop(im, cx, cy, hp if tall else hl, w / h, 0.5 if tall else 0.64, ay if tall else 0.46)
            a = np.asarray(c.resize((w, h), Image.LANCZOS), float) / 255
        yy, xx = np.mgrid[0:h, 0:w].astype(float)
        yy /= h
        xx /= w
        lum = a @ np.array([0.30, 0.59, 0.11])
        lo, hi = np.percentile(lum, 2), np.percentile(lum, 99.6)
        k = np.clip((lum - lo) / max(hi - lo, 1e-3), 0, 1)
        k = k * k * (3 - 2 * k) * 0.55 + k * 0.45  # contraste
        k = np.clip(k * exposure, 0, 1)
        duo = np.stack([np.interp(k, [0, 0.38, 0.76, 1], [s[i] for s in stops]) for i in range(3)], -1)
        col = a * (k / np.maximum(lum, 0.02))[..., None]
        img = col * (1 - tint) + duo * tint
        # Resplandor suave de lo más claro.
        glow = Image.fromarray((np.clip(img * smooth(0.6, 1, k)[..., None], 0, 1) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(w / 38))
        img = 1 - (1 - np.clip(img, 0, 1)) * (1 - 0.55 * np.asarray(glow, float) / 255)
        # Viñeta y fundido al pie, donde va la tarjeta.
        fx, fy = (0.5, ay) if tall else (0.64, 0.46)
        d = np.hypot((xx - fx) * (1 if tall else 1.25), (yy - fy) * (1.5 if tall else 1.1))
        img *= (1 - 0.62 * smooth(0.28, 0.95, d))[..., None]
        if missing:
            img *= (1 - smooth(1 - missing - 0.2, 1 - missing - 0.01, yy))[..., None]
        if left:
            img *= smooth(left + 0.005, left + 0.24, xx)[..., None]
        base = rgb('070709')
        img = np.maximum(img, base * 0.9)
        img += np.random.default_rng(7).normal(0, 0.008, (h, w, 1))
        Image.fromarray((np.clip(img, 0, 1) * 255).astype('uint8')).save(f'{out}/{name}{suffix}.webp', quality=q, method=6)


if __name__ == '__main__':
    src = sys.argv[1]
    out = sys.argv[2] if len(sys.argv) > 2 else 'public/covers'
    names = sys.argv[3].split(',') if len(sys.argv) > 3 else list(FOTOS)
    with ThreadPoolExecutor(3) as ex:
        for n, r in zip(names, ex.map(lambda n: make(n, src, out), names)):
            print(n, 'lista')

# Prueba de ritmo

Comprueba, para cada palo a su velocidad mínima y máxima y cambiando de marcaje cada 4 compases, que:

- cada golpe cae exactamente en su sitio de la rejilla (sin deriva con el tiempo) y en el patrón del marcaje,
- ningún golpe se programa tarde,
- el número iluminado, la casilla de la rejilla y la fuerza de la luz corresponden a lo que suena,
- y mide el retraso de la luz respecto a lo que sale por los altavoces.

Uso (con Chrome instalado y la web servida en http://localhost:8765/):

```
npm i puppeteer-core
python3 -m http.server 8765 &
node pruebas/prueba-ritmo.js 60 8     # 60 s por sesión, 8 navegadores a la vez
```

El resultado queda en `pruebas/resultado-ritmo.json`.

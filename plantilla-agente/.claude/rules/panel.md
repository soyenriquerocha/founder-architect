---
paths:
  - "trabajo/*-panel*/**"
---

# Reglas para el panel de compradores

Se cargan cuando tocas una carpeta `trabajo/<AAAA-MM-DD>-panel/` (o `-panel-2/`, la segunda del mismo día).

- `respuestas/*.json` las escribe cada `comprador-simulado`, uno por ficha. Quien orquesta no las escribe, no las
  corrige ni las borra.
- Las frases del panel se citan con su código (`C017`) y la palabra «simulado». Nunca van en textos para clientes,
  anuncios ni testimonios.
- `resumen.json` lo escribe `panel.mjs`; nunca se edita a mano.
- Antes de abrir subagentes se avisa el tamaño del panel y su costo estimado en tokens, y se espera el «sí».
- Un resultado del panel es un techo, no un pronóstico de ventas. Si hay calibración en `memoria/aprendizajes.md`,
  se aplica y se dice.

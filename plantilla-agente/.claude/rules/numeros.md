---
paths:
  - "trabajo/**/numeros*.json"
  - "trabajo/**/resultado*.json"
  - "trabajo/**/*.csv"
---

# Reglas para los números

Se cargan cuando tocas los JSON de números, sus resultados o un CSV dentro de `trabajo/`.

- Cada costo lleva `fuente` (`cotizacion`, `precio_publico`, `recibo` o `estimado`) y `fecha`. Un `estimado` se dice
  en la entrega como estimado.
- `resultado.json` lo escribe el script de la skill cfo; nunca se edita a mano. Si cambias `numeros.json`, vuelves a
  correr el script.
- Di siempre si un precio incluye IVA. Los montos van en la moneda de `memoria/negocio.md`.
- Si falta un dato obligatorio, queda `[FALTA: …]` y el veredicto es «Faltan datos». No lo rellenes con una cifra
  «razonable».
- Un CSV pegado o exportado por «NOMBRE» se guarda tal cual, con la fecha y de dónde salió en el recibo.

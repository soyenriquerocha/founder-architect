<!-- Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com -->
# El método, paso a paso

`sensibilidad.mjs` implementa el método Van Westendorp desde su definición pública. Esto explica qué hace.

## Entrada
Por persona, cuatro precios en la misma moneda:

| Columna | Pregunta |
|---|---|
| `regalado` | ¿A qué precio sería tan barato que dudarías de la calidad? |
| `ganga` | ¿A qué precio sería una buena compra, barato? |
| `caro` | ¿A qué precio empezaría a parecerte caro, pero lo pensarías? |
| `prohibitivo` | ¿A qué precio sería tan caro que ni lo considerarías? |

Se descartan filas incompletas, con algún valor ≤ 0 o fuera de orden (`regalado ≤ ganga ≤ caro ≤ prohibitivo`).

## Las cuatro curvas
Para cada precio `p` que aparece en los datos (las curvas son escalonadas: no hace falta una rejilla):

| Curva | Qué parte de las personas | Dirección |
|---|---|---|
| `R(p)` | dijo `regalado ≥ p` | baja |
| `G(p)` | dijo `ganga ≥ p` | baja |
| `C(p)` | dijo `caro ≤ p` | sube |
| `P(p)` | dijo `prohibitivo ≤ p` | sube |

## Los cuatro cruces

| Punto | Cruce | Cómo se lee |
|---|---|---|
| `limite_bajo` | `R` contra `1 − G` | Por debajo, más gente lo ve sospechosamente barato que barato |
| `limite_alto` | `1 − C` contra `P` | Por encima, más gente lo ve imposible que caro-pero-posible |
| `precio_optimo` | `R` contra `P` | Igual de pocos lo ven regalado que imposible |
| `precio_indiferencia` | `G` contra `C` | Igual de gente lo ve ganga que caro: el precio «normal» para ellos |

**Cómo se busca un cruce:** se recorren los precios en orden; en el primero donde la curva que sube alcanza a la que
baja, si valen lo mismo ese es el cruce; si no, se interpola en línea recta con el precio anterior. Si nunca se
cruzan, el punto queda en `null` con un aviso.

**Tramo plano (no hay cruce único):** si las dos curvas valen lo mismo en varios precios seguidos, cualquier precio
del tramo es «el cruce». Pasa mucho con el óptimo cuando nadie dice «regalado» ni «prohibitivo» en la zona media (las
dos curvas quedan en 0). Tomar el primer precio del tramo sesgaría el resultado hacia abajo, así que se devuelve el
**punto medio** del tramo, se guarda el tramo en `tramos_planos` y sale el aviso «no hay cruce único». Ese punto se
lee como zona, no como precio exacto. Con la encuesta de ejemplo, `R` y `P` valen 0 de 310 a 640: el óptimo sale en
475 con ese aviso.

## Tamaño de la muestra
- Menos de 12 válidas: no se calcula (cada persona mueve las curvas más de 8 puntos).
- Menos de 30: se calcula y se marca «muestra chica».
- Más de 30 % descartadas: aviso de que la pregunta probablemente no se entendió.

## Cómo usarlo bien
- El rango es lo que la gente **dice**, no lo que paga. Úsalo para elegir qué precios probar, no como verdad.
- Con datos del panel, todo es «simulado»: sirve para ver la forma, no para fijar el número.
- El precio para probar casi siempre cae entre el óptimo y la indiferencia; luego se ajusta con lo que deja cada
  venta (`numeros.mjs --si precio=<X>`) y con la competencia.
- `posicion_precio_actual` dice si tu precio de hoy queda `debajo`, `dentro` o `encima` del rango.

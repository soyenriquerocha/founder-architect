<!-- Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com -->
# Cómo leer `resultado.json`

Cada número de `nota-cfo.md` sale de aquí. Con el ejemplo del taller de bicis (`assets/numeros.ejemplo.json`).

## Los cinco bloques de la nota

**1. Qué deja cada venta.** `por_producto[].precio_neto` (sin IVA), `costo_variable` (insumos + comisión de cobro),
`contribucion` y `contribucion_pct`. Con varios productos, `contribucion_ponderada` según la mezcla.
> Cada afinación de 580 deja 380 después de IVA, refacciones, traslado y comisión (76 % del precio sin IVA).

**2. Cuántas necesitas.** `fijos_mes_total` (con tu sueldo) y `equilibrio_unidades_dia` (con
`equilibrio_pct_capacidad`).
> Para no perder necesitas 2.08 servicios al día: el 41.7 % de lo que puedes atender.

En modelo `suscripcion` el cliente paga cada mes, así que el equilibrio va en suscriptores activos:
`equilibrio_suscriptores` = fijos del mes / lo que deja cada suscriptor al mes, y se compara con
`suscripcion.activos_al_final`. Ahí `equilibrio_unidades_dia` queda en `null` y no se compara con `capacidad_dia`.

**3. Cuánto dinero aguantar y hasta cuándo.** `caja_necesaria` (el punto más bajo de la caja, contando la inversión)
contra `caja_disponible`, y `mes_recuperacion` (primer mes con caja acumulada en positivo, o `null`).
> Necesitas aguantar 51 960; tienes 60 000. Recuperas lo invertido en el mes 9.

**4. Qué te puede tumbar.** `colchones`: cuánto puede empeorar cada variable sola antes de que la caja al final del
horizonte quede en 0. `null` quiere decir «más de 500 %». `colchon_mas_corto` nombra la variable con el colchón más chico. Si la caja
final ya es 0 o menos, los cuatro colchones valen 0: `colchon_mas_corto` queda en `null` y `nota_colchones` dice «ya no
cierra: no hay colchón que medir». Ahí no digas «cuida el precio»: di que no cierra y qué lo tumba (puntos 1 a 3).
> Si el precio baja 24.6 %, o las ventas 30.9 %, ya no recuperas en 18 meses. Vigila el precio.

**5. Tres movimientos.** Los resultados de `--si`: qué pasa con el equilibrio, la caja necesaria y el mes de
recuperación si subes precio, bajas costos o vendes menos.

## Otros campos

| Campo | Para qué |
|---|---|
| `meses[]` | La tabla mes a mes (también en `meses.csv`) |
| `utilidad_horizonte` | Caja acumulada al final del horizonte |
| `margen_en_plan` | Utilidad del último mes entre su ingreso neto |
| `parte_estimada` | Qué parte del costo del último mes viene de renglones `estimado` |
| `tope_adquisicion` | Lo máximo que conviene gastar para conseguir un cliente. En `unidad`, la mitad de lo que deja en sus compras de 3 meses. En `suscripcion`, su valor de vida ÷ 3, sin pasar de 12 meses de contribución (las dos reglas de pulgar de `references/suscripcion.md`). Lo usa `marketing` |
| `ventas_mes_en_plan` | Ventas nuevas del último mes: unidades en modelo `unidad`; altas (clientes nuevos) en `suscripcion` |
| `ventas_dia_max_en_plan` y `dias_operacion_mes` | Las ventas al día más altas que pide tu plan (solo en `unidad`) y los días que trabajas: con ellas el veredicto revisa que el plan quepa en `capacidad_dia` |
| `equilibrio_suscriptores` | (suscripción) Suscriptores activos que necesitas para no perder |

## Alertas, en palabras simples

| id | Qué decir |
|---|---|
| `contribucion_negativa` | Cada venta deja 0 o menos: vender más agranda la pérdida. Primero precio o costos |
| `equilibrio_sobre_capacidad` | (unidad) Para no perder necesitas más ventas al día de las que puedes atender |
| `suscriptores_bajo_equilibrio` | (suscripción) Al final del plan tienes menos suscriptores activos de los que necesitas para no perder |
| `plan_sobre_capacidad` | Tu plan de ventas pide más de lo que puedes atender en algún mes (con la estacionalidad aplicada). La caja y la recuperación quedan calculadas con ventas imposibles y el veredicto no aprueba hasta que lo arregles |
| `caja_insuficiente` | El dinero que tienes no alcanza para aguantar hasta que se pague solo |
| `no_recupera` | En el horizonte no recuperas lo invertido |
| `sin_sueldo_dueno` | Cierra porque no te pagas (va en la primera línea) |
| `muchos_estimados` | Más del 40 % de los costos son estimados: es un borrador, consigue cotizaciones |
| `colchon_delgado` | Un 15 % de mala suerte en una sola variable te deja sin recuperar |
| `costo_viejo` | Hay costos con fecha de hace más de 180 días: vuelve a cotizarlos, en medio año los precios se mueven |
| `valor_de_vida_bajo` | (suscripción) Un cliente deja menos de 3 veces lo que cuesta conseguirlo |
| `cliente_lento` | (suscripción) Recuperar lo que cuesta un cliente toma más de 12 meses |

Las alertas no cambian la salida del script (0 = calculó). Las revisiones de dinero que «pasan» o «no pasan» se
dicen con estas alertas; el veredicto final lo da `plan-de-negocio`.

Esto no es asesoría financiera ni fiscal; que lo revise tu contador.

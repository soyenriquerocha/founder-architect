<!-- Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com -->
# Modo suscripción

Para negocios que cobran cada mes (un plan, una membresía, una caja mensual). En `numeros.json`:

```json
"modelo": "suscripcion",
"productos": [ { "nombre": "Plan mensual", "precio": 116, "mezcla": 1, "costos_variables": [] } ],
"suscripcion": { "altas_por_mes": [20, 20, 25, 25, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
                 "cancelacion_mensual": 0.05, "costo_adquisicion": 500 }
```

- `productos[].precio`: lo que cobras cada mes; `costos_variables`: lo que te cuesta atender a un suscriptor al mes.
- `altas_por_mes`: suscriptores nuevos cada mes (al menos tantos meses como el horizonte). `ventas_dia_por_mes` se
  ignora.
- `cancelacion_mensual`: qué parte de los activos se va cada mes (0.05 = 5 %).
- `costo_adquisicion`: lo que cuesta conseguir un suscriptor. Solo se usa para las dos razones de abajo; lo que
  gastas en publicidad va en `costos_fijos_mes` para no contarlo dos veces.

## Cómo calcula
- Activos del mes = activos del mes anterior × (1 − cancelación) + altas del mes.
- Ingreso neto del mes = activos × precio neto; costo variable = activos × costo por suscriptor.
- **Valor de vida** = contribución mensual ÷ cancelación (lo que deja un suscriptor en promedio mientras se queda).
- **Meses para recuperar un cliente** = costo de adquisición ÷ contribución mensual.

Ejemplo: contribución mensual 100, cancelación 0.05 y adquisición 500 → valor de vida 2 000 y 5 meses para recuperar.

**Tope de adquisición** (`tope_adquisicion`, lo usa `marketing`) = el menor entre valor de vida ÷ 3 y 12 meses de
contribución. En el ejemplo: mín(2 000 ÷ 3, 100 × 12) ≈ 666.67. Un costo por cliente bajo ese tope no prende
`valor_de_vida_bajo` ni `cliente_lento`. (En modelo `unidad` el tope es la mitad de lo que deja un cliente en 3 meses;
en suscripción eso sería un solo mes y marcaría «caro» a casi cualquier canal.)

## Equilibrio y ventas del plan en suscripción
- **Equilibrio** = fijos del mes (con tu sueldo) ÷ contribución mensual, en **suscriptores activos**
  (`equilibrio_suscriptores`). Se compara con `suscripcion.activos_al_final`; si no alcanza, sale la alerta
  `suscriptores_bajo_equilibrio`. No se compara con `capacidad_dia` (eso mide servicios al día, y aquí el cliente
  paga cada mes): `equilibrio_unidades_dia` queda en `null` y no sale `equilibrio_sobre_capacidad`.
- `ventas_mes_en_plan` son las **altas** del último mes (clientes nuevos que hay que conseguir), no los activos. Es la
  cifra que usan `marketing` y el veredicto para la tasa necesaria.

Ejemplo: fijos 16 000 y contribución 80 → equilibrio en 200 suscriptores. Con 60 altas al mes y 5 % de cancelación,
al mes 18 tienes 60 × (1 − 0.95¹⁸) ÷ 0.05 ≈ 723 activos.

## Reglas de pulgar (no son ley, y así se dice)
- Lo que deja un cliente en su vida debería ser **al menos 3 veces** lo que costó conseguirlo (`valor_de_vida_bajo`).
- Lo que costó conseguirlo debería recuperarse en **12 meses o menos** (`cliente_lento`).

Son referencias muy usadas en suscripciones, no un umbral de tu industria. Si no se cumplen, la nota lo dice y propone
qué mover: cancelación (retener), precio, o costo de conseguir clientes.

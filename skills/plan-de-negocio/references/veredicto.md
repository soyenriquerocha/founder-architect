<!-- Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com -->
# Cómo decide `veredicto.mjs`

## Contenido
- [Las tres frases](#las-tres-frases)
- [Datos obligatorios](#datos-obligatorios)
- [Las siete revisiones](#las-siete-revisiones)
- [La revisión de demanda](#la-revisión-de-demanda)
- [Alertas](#alertas)
- [Cómo se cuenta](#cómo-se-cuenta)

## Las tres frases
| `veredicto` | Frase literal | Cuándo |
|---|---|---|
| `faltan_datos` | «Faltan datos» | Falta cualquier dato obligatorio |
| `asi_no_cierran` | «Así no cierran» | Están los datos y alguna revisión no pasa |
| `cierran` | «Los números cierran» | Están los datos y las siete revisiones pasan |

«Los números cierran» quiere decir que, con los datos de hoy, las cuentas aguantan. No dice que vayas a ganar.

## Datos obligatorios
| Dato | De dónde sale | Skill que lo consigue |
|---|---|---|
| `resultado.json` válido | carpeta de cfo | `cfo` |
| `capacidad_dia` (solo en modelo «unidad») | `resultado.json` | `operaciones` (o `cfo`) |
| `caja_disponible` | `resultado.json` | `cfo` |
| `sueldo_dueno_mes` explícito (0 se acepta, con alerta) | `resultado.json` | `cfo` |
| `colchones` y `parte_estimada` (sin ellos no hay revisiones `colchon` ni `estimados`) | `resultado.json` | `cfo` |
| Evidencia de demanda: panel completo o prueba con dinero real que vieron al menos 30 personas | `resumen.json` o `prueba.json` | `panel-compradores` o `lanzamiento` |
| `alcance_mes` | `presupuesto.json` | `marketing` |

## Las siete revisiones
| `id` | Pasa si | Límite | Skill que lo arregla |
|---|---|---|---|
| `contribucion` | cada producto deja algo después de sus costos por venta | > 0 | `precios`, `oferta` |
| `equilibrio` | unidad: las ventas diarias para no perder caben con aire **y** el plan de ventas cabe en lo que atiendes · suscripción: los activos al final del plan alcanzan los suscriptores de equilibrio | unidad: equilibrio ≤ 85 % de la capacidad diaria y ventas al día del plan (`ventas_dia_max_en_plan`) ≤ `capacidad_dia`; si `resultado.json` trae la alerta `plan_sobre_capacidad`, no pasa · suscripción: activos al final ≥ `equilibrio_suscriptores` | `operaciones`, `precios` |
| `recupera` | recuperas la inversión dentro del horizonte | hay mes de recuperación | `cfo` |
| `caja` | el dinero disponible cubre la caja necesaria con aire | ≥ 1.10 × caja necesaria | `cfo`, `lanzamiento` |
| `colchon` | la variable más frágil aguanta un golpe | colchón más chico ≥ 15 % | `precios`, `cfo` |
| `estimados` | los costos no son puro estimado | parte estimada ≤ 40 % | `operaciones` |
| `demanda` | la evidencia no contradice el plan | ver abajo | `panel-compradores`, `oferta`, `lanzamiento` |

Por qué el plan tiene que caber en la capacidad: si `ventas_dia_por_mes` pide 9 ventas al día y solo atiendes 5,
`numeros.mjs` calcula la caja, la recuperación y los colchones con ventas que no vas a poder cumplir. Esas revisiones
saldrían en «Pasa» con números imposibles; por eso `equilibrio` no pasa y el veredicto queda en «Así no cierran» hasta
que bajes el plan a tu capacidad (o la subas) y vuelvas a correr `numeros.mjs`.

## La revisión de demanda
Primero la **tasa necesaria**: qué parte de la gente que ve la oferta tiene que comprar para llegar a tus ventas del
plan. `tasa_necesaria = ventas_mes_en_plan / (alcance_mes × max(1, compras_por_cliente_3_meses / 3))`. En
suscripción `ventas_mes_en_plan` son las altas del último mes (clientes nuevos, no los activos) y la recompra no se
aplica: `tasa_necesaria = altas / alcance_mes`.

`prueba.json` tiene que traer números posibles: `vieron` entero mayor que 0 y `compraron` entero entre 0 y `vieron`.
Si no, el veredicto es «Faltan datos» y dice qué corregir (un error de dedo nunca cuenta como evidencia a favor).

- **Prueba chica** (la vieron menos de 30 personas): no cuenta como evidencia. El veredicto usa el panel, si lo hay,
  y avisa con la alerta `prueba_chica`; sin panel → «Faltan datos».
- **Con prueba real** (`prueba.json` con resultado, 30 personas o más): la tasa observada es `compraron / vieron`.
  Con 0 compras → no pasa. Si la tasa observada queda por debajo de la tasa necesaria → no pasa. Si queda por debajo
  de la `linea_de_exito` que se escribió antes (también como tasa) → no pasa: la prueba no cumplió lo pactado. Si
  alcanza las dos → pasa, evidencia `real`; y si el extremo bajo del intervalo de Wilson al 95 % queda por debajo de
  la tasa necesaria, con la alerta `demanda_no_concluyente`. Sin `linea_de_exito` válida, alerta
  `sin_linea_de_exito`.
- **Solo con panel** (simulado): con 0 compras → no pasa. Si no, se toma la tasa del panel (`compran / n_validos`,
  que ya es un techo: los compradores simulados tienden a decir que sí), multiplicada por el factor de calibración si
  hay (de `resumen.json` o la mediana de las líneas «calibración» de `memoria/aprendizajes.md`). No se usa el extremo
  alto del intervalo: sería un techo encima de otro. Si ni ese techo llega a la tasa necesaria → no pasa. Si llega → pasa con la alerta `solo_simulado`. **El panel solo puede
  vetar, nunca aprobar por sí solo.**
- **Panel complaciente o a medias** (menos de 20 respuestas válidas, o menos del 80 % de las pedidas): no cuenta como
  evidencia → «Faltan datos».

## Alertas
No cambian el veredicto; se dicen en el resumen.
`sin_sueldo_dueno` · `solo_simulado` · `demanda_no_concluyente` · `pieza_vieja` · `pieza_borrador` · `muestra_chica` ·
`prueba_chica` · `sin_linea_de_exito`. `expediente.mjs compilar` las escribe en `plan.md` debajo de la frase.

## Cómo se cuenta
Salida del script: 0 = «Los números cierran» · 1 = «Así no cierran» o «Faltan datos» · 2 = error de uso. En
`veredicto.json`: `veredicto`, `frase`, `revisiones[]` (`id`, `estado`, `valor`, `limite`, `texto`, `skill`),
`faltan[]`, `evidencia_demanda`, `tasa_necesaria`, `alertas[]` y `fuentes{}`.

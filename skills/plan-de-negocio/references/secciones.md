<!-- Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com -->
# Las 13 secciones del plan

`expediente.mjs compilar` arma `plan.md` en este orden. De cada pieza toma la versión que manda (la aprobada más
reciente o, si no hay, el borrador más reciente), quita su título principal, baja un nivel los demás títulos y marca
«(borrador)» o «(quedó vieja)» junto al título de la sección.

| # | Sección | Sale de |
|---|---|---|
| 1 | Veredicto | `veredicto.json` junto a `plan.md` |
| 2 | El negocio en una página | `memoria/negocio.md` |
| 3 | Lo que dijo la junta | `trabajo/*-junta/acta.md` |
| 4 | Competencia | `trabajo/*-competencia/competencia.md` |
| 5 | Compradores (simulado) | `trabajo/*-panel*/resumen.md` |
| 6 | Precio | `trabajo/*-precios/precios.md` |
| 7 | Oferta | `trabajo/*-oferta/paquete.md` |
| 8 | Números | `trabajo/*-cfo/nota-cfo.md` |
| 9 | Marca | `trabajo/*-marca/marca.md` |
| 10 | Marketing | `trabajo/*-marketing/marketing.md` |
| 11 | Operaciones | `trabajo/*-operaciones/operaciones.md` |
| 12 | Lanzamiento | `trabajo/*-lanzamiento/lanzamiento.md` |
| 13 | Lo que falta | piezas que faltan o quedaron viejas, con la skill que las hace |

## Después de compilar
- Lee el plan de corrido: si dos secciones se contradicen (un precio distinto en oferta y en números), dilo arriba.
- Corre `promesas.mjs` sobre `plan.md`.
- El título sale de `--titulo` o de la primera línea de `memoria/negocio.md`.

## `una-pagina.md`
Seis bloques, nada más: qué es · para quién · el precio · el veredicto literal · tres números (de `veredicto.json` o
`resultado.json`) · lo que sigue.

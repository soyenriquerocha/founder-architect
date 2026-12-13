---
paths:
  - "trabajo/**"
---

# Reglas para `trabajo/`

Se cargan cuando tocas algo dentro de `trabajo/`.

## Cada pieza en su carpeta
- Una carpeta por entrega: `trabajo/<AAAA-MM-DD>-<pieza>/` (fecha de hoy y un nombre corto en minúsculas con guiones,
  por ejemplo `trabajo/«FECHA»-primera-pieza/`).
- Adentro: el entregable y un `recibo.md`. Si hay versiones, `v1`, `v2`… en el nombre del archivo; no se pisa la
  anterior.
- Una pieza aprobada no se edita: si cambia, se hace una nueva versión y se dice por qué.

## El recibo (`recibo.md`)
```markdown
# Recibo · <pieza>
Fecha: <AAAA-MM-DD> · Estado: borrador | aprobado (<AAAA-MM-DD>) | descartado
Qué es: <una línea>
Para qué: <la meta de memoria/metas.md que empuja>
Datos que usé: <de dónde salió cada número, con fecha: «lo pegó «NOMBRE»», «export del <fecha>», «conector X»>
Supuestos: <lo que supuse y por qué>
Falta: <cada [FALTA: …] que quedó, o «nada»>
Siguiente paso: <qué hace «NOMBRE» con esto>
```

## Lo de tu negocio
- Nombre de carpeta por pieza: `trabajo/<AAAA-MM-DD>-<pieza>/`, con `<pieza>` una de: `junta`, `competencia`,
  `panel`, `precios`, `oferta`, `cfo`, `marca`, `marketing`, `operaciones`, `lanzamiento`, `plan`, `evolucion`,
  `demo`. La segunda del mismo día lleva el sufijo `-2`.
- El recibo agrega dos renglones al final:
  `Tipo de evidencia: real | simulada | mixta | ninguna` y `Depende de: <carpetas de trabajo/ que usó>`.
- Una pieza aprobada no se edita; si cambia un dato de fondo (precio, costos, cliente), se hace otra y la anterior
  queda como historia.
- Antes de entregar un texto para clientes (oferta, anuncios, lema, plan), pásalo por `promesas.mjs` de la skill
  oferta y arregla lo que marque.
- Nada que diga que el negocio «va a funcionar» o cuánto «vas a ganar». El veredicto usa solo sus tres frases.

## Nunca
- Publicar, mandar o gastar desde aquí sin el «sí» del mismo turno.
- Guardar llaves, contraseñas ni datos personales de terceros que no hagan falta.

<!-- Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com -->
# Formato del memo, la réplica y el acta

`acta.mjs` lee el **último** bloque ` ```json ` de cada archivo. El texto de arriba es para la persona; el bloque es
para el script.

## Memo: `lente-<oferta|ventaja|experiencia>.md`

```markdown
## Lectura en tres líneas
(qué ve este lente, sin adjetivos)

## Criterios
| Criterio | Puntos | Dato o supuesto | Por qué |
|---|---|---|---|
| dolor | 2 | supuesto | … |

## Lo que tendría que ser verdad
1. …
2. …
3. …

## La prueba más barata
1. (para la verdad 1: qué se hace, cuánto cuesta, qué cuenta como «sí»)
2. …
3. …

## Postura
Lo probaría si cambia esto.

## Condiciones
- …

## Preguntas para ti
- …
```

Bloque final:

```json
{ "lente": "oferta",
  "criterios": [
    { "id": "dolor", "puntos": 2, "evidencia": "supuesto" },
    { "id": "cambio", "puntos": 1, "evidencia": "supuesto" },
    { "id": "credibilidad", "puntos": 1, "evidencia": "supuesto" },
    { "id": "friccion", "puntos": 3, "evidencia": "dato" },
    { "id": "comparacion", "puntos": 2, "evidencia": "supuesto" },
    { "id": "urgencia", "puntos": 1, "evidencia": "supuesto" } ],
  "postura": "adelante_si",
  "condiciones": ["Que 3 de 30 personas aparten con anticipo en dos semanas"],
  "tendria_que_ser_verdad": ["…", "…", "…"],
  "preguntas": ["¿Cuántos clientes atiendes hoy por semana?"] }
```

Reglas que revisa el script: los tres lentes presentes; los seis `id` exactos de cada lente; `puntos` entero de 0 a
3; `evidencia` es `dato` o `supuesto`; con `supuesto` no pasa de 2; `postura` es una de las tres; exactamente tres
`tendria_que_ser_verdad`.

## Réplica: `lente-<x>-replica.md`

120 palabras o menos: dónde no estás de acuerdo con los otros dos y por qué, y si cambias de postura. Bloque final:

```json
{ "lente": "oferta", "postura_final": "adelante_si", "cambia": false,
  "desacuerdos": ["ventaja: el canal que propone no tiene acceso real todavía"] }
```

## Lo que escribe `acta.mjs acta` (`acta.json`)

- `por_lente[]`: `lente`, `puntos` (de 18), `respaldo` (criterios con dato), `en_rojo` (criterios con 0 o 1),
  `postura_inicial`, `postura_final` (la de la réplica si existe), `postura_texto`, `condiciones`,
  `tendria_que_ser_verdad`, `preguntas`, `desacuerdos`.
- `total` (de 54), `respaldo_total` (de 18), `con_replica`, `resultado`, `resultado_texto`, `avisos`.

**Regla de resultado** (fija): `asi_no` si dos o más lentes terminan en `asi_no`; `adelante` si ninguno termina en
`asi_no` y al menos dos terminan en `adelante`; en cualquier otro caso `adelante_si`.

## `acta.md` (lo escribe la skill con `acta.json`)

Resultado literal · tabla por lente · acuerdos · desacuerdos tal cual · supuestos críticos (primero los compartidos)
· condiciones como casillas con su skill · la prueba más barata de esta semana con su línea de éxito.

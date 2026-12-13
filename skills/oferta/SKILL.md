---
name: oferta
description: >-
  ES: Arregla una oferta que no convence: lista los frenos del comprador en sus palabras, arma el paquete (lo central,
  hasta tres extras que quitan un freno cada uno, una garantía costeada y un límite solo si es real) y comprueba con
  los números que no te cueste la ganancia; si quieres, la vuelve a probar con el mismo panel para ver si mejoró.
  Úsala cuando digan «preguntan y nadie compra», «¿qué le falta a mi oferta?», «¿qué garantía puedo dar?», «arma mi
  paquete», «¿qué regalo sin perder dinero?», aunque no digan «oferta». No es para fijar el precio (skill precios) ni
  para escribir anuncios (skill marketing). EN: Rebuilds an offer around buyer objections with costed extras and
  guarantee, then re-tests it. Use when «people ask but nobody buys», «fix my offer».
license: MIT
metadata:
  version: "1.0.0"
  autor: "Enrique Rocha · tododeia"
  repo: "soyenriquerocha/founder-architect"
allowed-tools: Read Write Edit Glob Grep Bash(node "${CLAUDE_SKILL_DIR}/scripts/paquete.mjs" *) Bash(node "${CLAUDE_SKILL_DIR}/scripts/promesas.mjs" *) Bash(node "${CLAUDE_SKILL_DIR}/../cfo/scripts/numeros.mjs" *)
---
<!-- Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com · id er-b1287347 -->
<!-- Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com -->

# Oferta que se entiende y se cree

Cuando preguntan y nadie compra, casi nunca es solo el precio: hay frenos (dudas, miedo, flojera, «ahora no»). Esta
skill los pone en palabras del comprador, arma un paquete donde cada pieza quita un freno con nombre, y comprueba con
los números que el paquete no se coma lo que deja cada venta.

## Reglas

1. **Cada extra quita un freno con nombre.** Máximo 3 extras.
2. **La garantía se costea antes de ofrecerla**: cuántos la reclaman × cuánto cuesta cada reclamo.
3. **Urgencia o cupo solo si son verdad** y tienen motivo o fecha. Si no, no van.
4. **Nada de «antes costaba»** si nunca se cobró ese precio.
5. **No se compite bajando el precio como primera salida**: primero se quita el freno.
6. **Todo texto para clientes pasa por `promesas.mjs`.** Nada de ingresos garantizados, «sin riesgo» ni frases del
   panel usadas como testimonio.
7. **Números por script.** Toda cifra calculada sale de `paquete.mjs` o `numeros.mjs`. Si no corre, lo dices y das
   el comando.
8. **Simulado no es real.** Lo que venga del panel se etiqueta «simulado».
9. **No es asesoría legal.** Si la garantía o el límite tocan obligaciones con el consumidor, se dice una vez:
   «Revisa las reglas de protección al consumidor de tu país antes de publicarla».
10. **Memoria.** Si existen, lee `memoria/negocio.md`, `memoria/voz.md` y `memoria/aprendizajes.md`. Si no hay
    `memoria/negocio.md`, hasta 3 preguntas en un mensaje (qué vendes y a quién; precio y moneda; en qué punto
    está), las guardas en `trabajo/<AAAA-MM-DD>-oferta/negocio.md` y ofreces `empezar` en una línea.

## Pasos

### 1. Leer de dónde salen los frenos
Busca el panel más reciente (`trabajo/*-panel*/resumen.json`: `motivos_no` y `cambiaria_si`), la junta
(`trabajo/*-junta/acta.json`) y la competencia (`trabajo/*-competencia/competencia.md`). Toma lo aprobado más
reciente; si solo hay borrador, lo dices. Sin panel, los frenos salen de la persona y se marcan «supuesto».

*Listo cuando* sabes de dónde sale cada freno.

### 2. Escribir `frenos.md`
En `trabajo/<AAAA-MM-DD>-oferta/frenos.md`: de 12 a 20 frenos en voz del comprador («¿y si me la dejan peor?»),
repartidos en cinco momentos (enterarse · creer · decidir · recibir · usar), cada uno con su `motivo` del panel y
cuántos compradores lo dijeron (o «supuesto»). Guía en [references/frenos.md](references/frenos.md).

*Listo cuando* los tres motivos más repetidos del panel tienen al menos un freno.

### 3. Respuestas
Para cada freno importante, una respuesta: cambiar algo del producto o del proceso, una prueba, una aclaración en el
texto, un extra o la garantía. Cada una con `alivio` (0 a 3: cuánto quita el freno) y lo que cuesta por venta.

*Listo cuando* hay una respuesta para cada freno con 3 o más menciones.

### 4. Armar y comprobar el paquete
Escribe `paquete.json` (formato en [references/garantias.md](references/garantias.md)) y córrelo contra el último
`resultado.json` de `cfo`:

```bash
node "${CLAUDE_SKILL_DIR}/scripts/paquete.mjs" --paquete "<carpeta>/paquete.json" --resultado "<cfo>/resultado.json" --salida "<carpeta>/paquete-resultado.json"
node "${CLAUDE_SKILL_DIR}/../cfo/scripts/numeros.mjs" --entrada "<cfo>/numeros.json" --si costos=+<monto> --json
```
El `<monto>` es el `si_para_numeros` que imprime `paquete.mjs` (extras + garantía por venta). Si no hay
`resultado.json`, dilo y ofrece `cfo`; sin él no se sabe si el paquete cuesta la ganancia.

*Listo cuando* `paquete.mjs` sale con 0, o dijiste qué impide que pase.

### 5. Escribir el paquete y la oferta nueva
- `paquete.md` (la entrega): lo central dicho por su resultado, los extras (cada uno con el freno que quita), la
  garantía con su condición, el límite si aplica, el nombre.
- `oferta.md`: la versión nueva para el panel, con el formato de la skill `panel-compradores` (encabezado `Precio:`,
  `Moneda:`, `Incluye IVA:` y `[PRECIO]` una vez).

```bash
node "${CLAUDE_SKILL_DIR}/scripts/promesas.mjs" "<carpeta>/paquete.md" "<carpeta>/oferta.md"
```

*Listo cuando* no hay ningún `prohibido` (lo de «revisar» se lo enseñas a la persona).

### 6. Reprueba (opcional, cuesta tokens)
Ofrece correr `panel-compradores` con `--mismo-panel <panel anterior> --rapido` y luego `panel.mjs comparar`. Antes,
el aviso de costo de esa skill y su «sí».

*Listo cuando* la persona dijo sí o no, y si fue sí, `comparacion.json` existe en esta carpeta.

### 7. Entregar
Cierra con un bloque listo para copiar (el paquete en 6 líneas o menos), el `recibo.md` (`Estado: borrador`, qué
salió de datos y qué de supuestos) y «¿lo apruebas?». Con «sí»: `Estado: aprobado (<fecha>)`, una línea en
`memoria/bitacora.md`, una en «Lo que ya se decidió» de `memoria/negocio.md`, y `ESTADO.md`. Sugiere `cfo` o `precios`.

*Listo cuando* la persona aprobó o pidió cambios, y quedó anotado.

## Cuándo leer más

- [references/frenos.md](references/frenos.md): los cinco momentos, cómo escribir un freno y qué respuesta le toca.
- [references/garantias.md](references/garantias.md): `paquete.json`, cómo costear una garantía y cuándo un límite es real.
- [references/lexico-promesas.json](references/lexico-promesas.json): lo que `promesas.mjs` marca.
- `scripts/paquete.mjs --help` y `scripts/promesas.mjs --help`.

## Qué NO hace

- No fija el precio (eso es `precios`) ni escribe anuncios (eso es `marketing`).
- No inventa escasez, descuentos de un precio que nunca existió ni garantías sin costear.
- No usa frases del panel como testimonios.
- No publica la oferta ni cambia nada en tu tienda: solo escribe archivos en `trabajo/`.

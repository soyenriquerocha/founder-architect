---
name: exportar
description: >-
  ES: Copia las skills de negocio del plugin a la carpeta .claude/skills/ del proyecto, para que el agente las tenga
  aunque el plugin no esté instalado (otra compu, un socio, un repo compartido). Muestra el plan primero y copia con
  «sí». Úsala cuando digan «exporta las skills», «quiero usarlo sin el plugin», «pásame las skills a mi proyecto»,
  «que mi socia lo tenga sin instalar nada», aunque no digan «exportar». No es para armar el agente (skill empezar).
  EN: Copies the plugin's business skills into the project's .claude/skills/. Use when «use it without the plugin».
license: MIT
metadata:
  version: "1.0.0"
  autor: "Enrique Rocha · tododeia"
  repo: "soyenriquerocha/founder-architect"
allowed-tools: Read Glob Bash(node "${CLAUDE_SKILL_DIR}/scripts/exportar.mjs" *)
---
<!-- Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com · id er-b1287347 -->
<!-- Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com -->

# exportar

Copias las skills de negocio del plugin (junta, competencia, panel, oferta, precios, cfo, marca, marketing,
operaciones, lanzamiento, plan) a `.claude/skills/` del proyecto. Así viajan con la carpeta: quien la abra en
Claude Code las tiene, con o sin el plugin.

## Reglas

1. **Plan primero, copia con «sí».** Sin `--si` el script solo dice qué haría. El «sí» es explícito y en el mismo
   turno del plan.
2. **Nunca borra nada.** Lo que ya existe y es distinto se pisa, pero antes queda copia en `.respaldo/<fecha-hora>/`.
3. **Solo al proyecto.** El script se niega si el destino es el plugin, la carpeta personal o `~/.claude`.
4. **Avisa lo que no viaja.** `empezar` (necesita la plantilla del plugin) y `exportar` no se copian. Las skills que
   usan archivos del plugin (`${CLAUDE_PLUGIN_ROOT}`) se copian, pero esa parte no funciona sin el plugin: dilo.
5. **La guardia del plugin no viaja; la del agente sí.** Si el agente se armó con `empezar`, su guardia vive en
   `.claude/hooks/guardia.mjs` del proyecto y sigue frenando por código. Si no hay agente, dilo en el plan: las reglas
   de `CLAUDE.md` siguen pidiendo «sí», pero ya no hay un portero por código.
6. **Las skills dependen entre sí.** `precios`, `oferta`, `marketing` y `operaciones` recalculan con los scripts de
   `cfo`; `marketing`, `marca` y `plan-de-negocio` revisan promesas con el de `oferta`; `lanzamiento` y `evolucionar`
   calibran con el de `panel-compradores`. Si con `--skills` se queda fuera una de esas, el script lo avisa:
   recomienda sumarla.

## Pasos

### 1. Plan
Desde la carpeta del proyecto, corre (ejecútalo, no lo leas):
`node "${CLAUDE_SKILL_DIR}/scripts/exportar.mjs" --destino .`
Si pidió solo algunas: agrega `--skills nombre1,nombre2`. Muestra el plan: qué skills, cuántos archivos nuevos, cuáles
pisaría (con copia) y los avisos. Cierra con «¿Las copio?».
**Listo cuando** la persona vio el plan y dijo «sí» o «no».

### 2. Copiar
Con el «sí», el mismo comando con `--si`. Anota en `ESTADO.md` (Decisiones) qué se exportó y la versión del plugin.
**Listo cuando** el script dice «Listo» y sale con 0.

### 3. Entregar
Di en 4 líneas: dónde quedaron; que los subagentes (los tres lentes y el comprador) ya viven en `.claude/agents/` de
tu proyecto y la guardia en `.claude/hooks/`, así que viajan con la carpeta; que para actualizarlas tras una versión
nueva del plugin se repite esta skill; y cualquier aviso del script que siga en pie.

## Cuándo leer más
- Si no sabes qué skills trae el plugin: lista `skills/` del plugin con Glob (menos `empezar` y `exportar`).
- Opciones del script (`--skills`, `--json`): `node "${CLAUDE_SKILL_DIR}/scripts/exportar.mjs" --help`.

## Qué NO hace
- No borra skills ni archivos del proyecto.
- No copia la guardia, los hooks ni la plantilla.
- No escribe en `~/.claude` ni en el plugin.

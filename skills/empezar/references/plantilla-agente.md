<!-- Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com -->
# Lo que se escribe en el proyecto

## Contenido
- [El árbol](#el-árbol)
- [Cada archivo](#cada-archivo)
- [Respuestas](#respuestas)
- [Qué hace el instalador con lo que ya existe](#qué-hace-el-instalador-con-lo-que-ya-existe)
- [Errores que tumban el agente](#errores-que-tumban-el-agente)

## El árbol
La plantilla está en `plantilla-agente/` del plugin. El instalador la copia al proyecto y rellena los campos
`«CAMPO»` con `.arquitecto/respuestas.json`.
```
CLAUDE.md                          quién es, qué hace, reglas, @memoria/…, qué skills usar y cuándo (< 200 líneas)
.claude/agents/lente-oferta.md     los tres lentes de la junta: memory: project, solo leer y escribir su memo,
.claude/agents/lente-ventaja.md    model: sonnet, effort: high
.claude/agents/lente-experiencia.md
.claude/agents/comprador-simulado.md   un comprador del panel: sin memoria, solo Read y Write, model: haiku
.claude/rules/trabajo.md           reglas que se cargan solo al tocar trabajo/** (paths:)
.claude/rules/numeros.md           reglas para los JSON y CSV de números (fuente y fecha de cada costo)
.claude/rules/panel.md             reglas para las carpetas del panel (lo simulado no se vuelve testimonio)
.claude/settings.json              valores sanos, la guardia registrada y un solo permiso estrecho para el panel
.claude/hooks/guardia.mjs          copia de la guardia del plugin, con sus reglas (guardia-reglas.json)
.mcp.json                          solo si eligió conectores; llaves como ${VAR}; type explícito
memoria/negocio.md voz.md marca.md metas.md bitacora.md aprendizajes.md reglas.md
trabajo/                           cada entrega en trabajo/<AAAA-MM-DD>-<pieza>/ con su recibo.md
ESTADO.md                          Estado · Qué se hizo · Qué sigue · Decisiones
env.example                        vacío y comentado: de dónde sale cada llave
.gitignore                         .env fuera de git
```

## Cada archivo
- **`CLAUDE.md`**: lo lee Claude cada vez que se abre la carpeta. Importa con `@memoria/negocio.md`,
  `@memoria/voz.md`, `@memoria/marca.md`, `@memoria/metas.md`, `@memoria/aprendizajes.md` y `@memoria/reglas.md` (un
  `@ruta` mete ese archivo entero en el contexto). `memoria/reglas.md` guarda las reglas que `evolucionar` va sumando:
  vive en `memoria/` para que poner el agente al día (que rehace `CLAUDE.md` y `.claude/rules/`) no las borre. La bitácora **no** se importa: crece cada semana y llenaría el contexto; se lee
  cuando hace falta.
- **`.claude/agents/lente-*.md`**: los tres lentes de la junta (oferta, ventaja y experiencia). Cada uno con
  `memory: project` (recuerda entre sesiones, dentro de este proyecto, qué condiciones puso), solo `Read, Grep, Glob,
  Write` y `model`/`effort` escritos, para que no dependa del valor por defecto. Sus seis criterios y la escala van
  escritos en su propio cuerpo.
- **`.claude/agents/comprador-simulado.md`**: un comprador del panel. **Sin** memoria a propósito (cada comprador
  llega sin saber qué dijeron los otros), solo `Read, Write`, `model: haiku`, `maxTurns: 6`.
- **`.claude/rules/trabajo.md`**: con `paths: ["trabajo/**"]` en el encabezado, Claude solo lo carga cuando toca un
  archivo de `trabajo/`. Ahí vive el formato del recibo. `numeros.md` y `panel.md` hacen lo mismo para los archivos
  de números y las carpetas del panel.
- **`.claude/settings.json`**: registra la guardia del proyecto (`.claude/hooks/guardia.mjs`, un programa que revisa
  cada acción antes de que pase) y pone valores sanos: modo normal, el modo «saltarse permisos» apagado, `.env` negado
  y permiso explícito para `git push` y `curl`. Trae **un solo** `allow`, estrecho:
  `Edit(./trabajo/*-panel*/respuestas/**)`, para que cada comprador simulado escriba su respuesta sin pedirte permiso
  uno por uno. Nunca `allow` amplios (`Bash(*)`, `Write(*)`) ni `bypassPermissions`.
- **`.mcp.json`**: solo si eligió conectores. Ver [conectores.md](conectores.md).
- **`memoria/`**: la memoria del agente. `negocio` (los datos duros: etapa, tipo, país, moneda, precio, dinero,
  horas, IVA de referencia y lo que ya se decidió), `voz` (cómo suena), `marca` (qué es el negocio), `metas` (qué
  empuja y cómo se mide), `bitacora` (qué se hizo y cómo le fue), `aprendizajes` (lo que ya sabemos, con evidencia,
  más la calibración del panel, su costo medido y los supuestos que la realidad corrigió).
- **`trabajo/`**: las entregas. Empieza vacío (`.gitkeep` es un archivo vacío para que git guarde la carpeta).
- **`ESTADO.md`**: dónde va el proyecto. El instalador le agrega una línea cada vez que corre.
- **`env.example`**: la lista de llaves sin valores. La persona copia el archivo como `.env` y llena las suyas.

## Respuestas
`.arquitecto/respuestas.json` es un objeto JSON. Cada clave en MAYÚSCULAS rellena su `«CAMPO»`. Texto, número o
sí/no se pegan tal cual; una lista se escribe como renglones «- …». `FECHA` la pone el instalador (hoy). La clave
`mcpServers` (en minúsculas) es opcional y escribe `.mcp.json`.

```json
{
  "NOMBRE": "Ana",
  "NEGOCIO": "Rueda Lista",
  "NOMBRE_AGENTE": "la junta de Ana",
  "IDIOMA": "español",
  "TRATO": "tú",
  "OBJETIVO": "Poner a prueba cada decisión de Rueda Lista antes de gastar: si la idea aguanta, si la comprarían, a qué precio y si los números cierran.",
  "PUBLICO": "Oficinistas de Guadalajara que van en bici al trabajo y no tienen tiempo de ir al taller.",
  "OFERTA": "Afinación de bicicleta a domicilio, en la oficina o en casa.",
  "ETAPA": "idea",
  "TIPO_NEGOCIO": "servicio",
  "PAIS": "MX",
  "MONEDA": "MXN",
  "CAPITAL_DISPONIBLE": "60 000 MXN (lo dijo Ana)",
  "HORAS_SEMANA": "30",
  "PRECIO_TENTATIVO": "580 MXN con IVA (lo dijo Ana)",
  "OFICINA_MARCAS": "IMPI (supuesto por país)",
  "IVA_REFERENCIA": "[FALTA: confirma tu IVA con tu contador]",
  "MARCA_FRASE": "El taller de bicis que llega a tu oficina.",
  "DIFERENCIA": "Va a donde está la bici; el cliente no pierde la tarde (supuesto).",
  "MARCA_NO": "No es una tienda de bicicletas ni vende refacciones sueltas (supuesto).",
  "VOZ_TONO": "Directa, de barrio, sin tecnicismos.",
  "VOZ_SI": ["«te la dejo lista»", "precios cerrados, sin sorpresas"],
  "VOZ_NO": ["«premium»", "promesas de tiempo que no dependen de mí"],
  "VOZ_EJEMPLOS": ["[FALTA: 2 o 3 mensajes de Ana a sus clientes]"],
  "REGLAS": ["Ninguna decisión de dinero sin pasar antes por los números del CFO."],
  "NO_HACER": ["Prometer ingresos o resultados garantizados.", "Presentar resultados simulados como si fueran clientes reales."],
  "METAS": ["Llegar a 20 servicios pagados por semana."],
  "METRICA_PRINCIPAL": "personas que pagaron o dejaron anticipo esta semana",
  "FRECUENCIA": "cada lunes",
  "FUENTE_METRICAS": "lo pega Ana de su libreta de pedidos",
  "PUNTO_DE_PARTIDA": "0 ventas: todavía no se ofrece (lo dijo Ana)",
  "CONECTORES": "Ninguno por ahora. Los datos entran porque Ana los pega o exporta.",
  "PRIMERA_PIEZA": "pasar tu idea por la junta"
}
```
Los campos del negocio (`ETAPA`, `TIPO_NEGOCIO`, `PAIS`, `MONEDA`, `CAPITAL_DISPONIBLE`, `HORAS_SEMANA`,
`PRECIO_TENTATIVO`, `OFICINA_MARCAS`, `IVA_REFERENCIA`) llenan `memoria/negocio.md`. Dinero, horas y precio llevan
quién lo dijo, o quedan `[FALTA: …]`: nunca se rellenan con una cifra «razonable».

Si en el plan sale como faltante un campo que no está en la tabla de
[entrevista.md](entrevista.md#de-respuesta-a-campo), la plantilla del plugin quedó a medias: no lo inventes, avísalo
como error del plugin.

## Qué hace el instalador con lo que ya existe
| Caso | Qué hace |
|---|---|
| El archivo no existe | Lo crea |
| Existe y es igual | Nada |
| Existe en `memoria/` o `trabajo/` | **Nada, nunca.** Es de la persona |
| `.gitignore` o `env.example` en la raíz | Agrega solo los renglones que faltan |
| `ESTADO.md` | Lo crea, o le agrega una línea en «Qué se hizo» |
| `.mcp.json` existente | Junta los servidores; los del mismo nombre se reemplazan (con copia) |
| Cualquier otro distinto | Lo pisa, con copia antes en `.respaldo/<fecha-hora>/` |

Se niega si el destino es el plugin, `~`, `~/.claude`, la raíz del disco, hay enlaces simbólicos en el camino, las
respuestas traen algo que parece una llave, o (con `--si`) falta un campo.

## Errores que tumban el agente
Lo mismo que revisa el `revisor`:
1. `CLAUDE.md` de 200 líneas o más, o con un `«CAMPO»` sin rellenar.
2. Un `@memoria/…` que apunta a un archivo que no existe.
3. `settings.json` con `bypassPermissions`, `allow` amplios o sin negar `.env`.
4. `.mcp.json` con una llave escrita en vez de `${VAR}`, o un servidor sin `type`.
5. Falta alguno de los siete archivos de `memoria/` (con `reglas.md`).
6. Reglas que contradicen la entrevista (por ejemplo, de usted cuando pidió de tú).
7. `comprador-simulado` con `memory:`, o un lente sin `memory: project`.
8. Un `allow` en `settings.json` distinto de `Edit(./trabajo/*-panel*/respuestas/**)`.

<!-- Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com -->
# Conectores y llaves

Un conector (servidor MCP: un programa que le da a Claude herramientas para leer o hacer cosas en otro servicio) es
opcional. El agente funciona sin ninguno: los datos entran porque la persona los pega o exporta.

**Contenido:** [Cómo entran los datos](#cómo-entran-los-datos-en-este-orden-de-preferencia) ·
[Los conectores para tu negocio](#los-conectores-para-tu-negocio) ·
[Cómo se escribe en `respuestas.json`](#cómo-se-escribe-en-respuestasjson) ·
[Cómo llegan las llaves de `.env` al conector](#cómo-llegan-las-llaves-de-env-al-conector) ·
[Lo que dices al ofrecer un conector](#lo-que-dices-al-ofrecer-un-conector) ·
[Si la persona pega una llave en el chat](#si-la-persona-pega-una-llave-en-el-chat)

## Cómo entran los datos (en este orden de preferencia)
1. **Lo pega o exporta la persona** (un CSV, una captura, un texto). Gratis, sin llaves. Recomiéndalo para el primer
   agente.
2. **Un conector que ella conecta** con su cuenta (MCP). Cómodo para leer métricas cada semana.
3. **Una API oficial con su propia llave.** Solo si el conector no existe.

Nunca: scraping (un robot que abre la página y copia datos). Ni de redes, mapas o tiendas ni de ningún otro sitio.

## Los conectores para tu negocio
Todos son opcionales y la recomendación por defecto es **ninguno**: con ventas pegadas o exportadas el agente hace
todo. Los tres son oficiales y, para el agente, de lectura. Fuentes revisadas el 2026-12-12; si pasaron meses, vuelve
a abrir la página oficial antes de recomendarlo.

| Conector | Para qué | ¿Escribe? | Tipo | URL o comando oficial | Variable | De dónde sale |
|---|---|---|---|---|---|---|
| `stripe` | Leer ventas reales, reembolsos y suscripciones para calibrar el panel y alimentar al CFO | Sí puede (cobros, links de pago, reembolsos): **la guardia pide tu «sí»**; mover dinero fuera de tu cuenta se niega siempre | http | `https://mcp.stripe.com` · alta: `claude mcp add --transport http stripe https://mcp.stripe.com/` y luego `/mcp` para iniciar sesión | ninguna con inicio de sesión; o `STRIPE_AGENT_KEY` | `https://docs.stripe.com/mcp` · llave de agente en `https://docs.stripe.com/keys#agent-keys` |
| `google-maps` | Buscar negocios parecidos cerca (skill `competencia`, solo negocios `local`) | No | http | `https://mapstools.googleapis.com/mcp` con la cabecera `X-Goog-Api-Key` | `GOOGLE_MAPS_API_KEY` | `https://developers.google.com/maps/ai/grounding-lite` (hay que activar el servicio y tener facturación en Google Cloud) |
| `analytics` | Leer visitas y conversiones reales de tu sitio | No (solo lectura) | stdio | `pipx run analytics-mcp` | `GOOGLE_APPLICATION_CREDENTIALS`, `GOOGLE_CLOUD_PROJECT` | `https://developers.google.com/analytics/devguides/MCP` (pide Python 3.10 o más nuevo y `pipx`) |

Bloques listos para `respuestas.json` (se copian a `.mcp.json` tal cual):
```json
{
  "mcpServers": {
    "stripe": { "type": "http", "url": "https://mcp.stripe.com" },
    "google-maps": { "type": "http", "url": "https://mapstools.googleapis.com/mcp",
                     "headers": { "X-Goog-Api-Key": "${GOOGLE_MAPS_API_KEY}" } },
    "analytics": { "type": "stdio", "command": "pipx", "args": ["run", "analytics-mcp"],
                   "env": { "GOOGLE_APPLICATION_CREDENTIALS": "${GOOGLE_APPLICATION_CREDENTIALS}",
                            "GOOGLE_CLOUD_PROJECT": "${GOOGLE_CLOUD_PROJECT}" } }
  }
}
```
Stripe con llave en vez de inicio de sesión: agrega `"headers": { "Authorization": "Bearer ${STRIPE_AGENT_KEY}" }`.

### Lo que dices de cada uno
- **Stripe.** Recomienda el inicio de sesión (sin llave). Su servidor deja de aceptar llaves secretas completas el
  11 de enero de 2027: después solo sirven las llaves «de agente» o el inicio de sesión. La sesión caduca a los 14
  días; se vuelve a entrar con `/mcp`. Costo del conector: `s/d`; se consulta en la página de Stripe.
- **Google Maps.** Sus términos piden mostrar la fuente con enlace y **no guardar su contenido**. Por eso
  `competencia` muestra lo de Maps en el chat con su enlace y en `competidores.csv` solo guarda el enlace del lugar y
  lo que la persona confirma o anota. Precio: lo publica Google por solicitudes; di `s/d` y da el enlace.
- **Analytics.** Es para quien ya tiene un sitio con Google Analytics. El archivo de credenciales nunca lo abre Claude:
  en `.env` va la **ruta** al archivo, no su contenido (la guardia frena leer `credentials.json` y
  `service-account*.json`).
- **Mercado Pago.** Su conector oficial sirve para integrar cobros, no para leer tus ventas: no se ofrece aquí. Para
  tus ventas, exporta el reporte (abajo).

### Sin conector (el camino recomendado): cómo exportar
| De dónde | Cómo |
|---|---|
| Stripe | Panel → Pagos → Exportar (CSV) |
| Mercado Pago | Actividad → descargar reporte |
| Shopify o Tiendanube | Pedidos → Exportar |
| Punto de venta | Reporte de ventas en CSV |
| Encuestas (precios, interés) | Google Forms → Respuestas → descargar CSV |
| Tu libreta o tu hoja | Pega los números en el chat con su fecha |

## Cómo se escribe en `respuestas.json`
La clave `mcpServers` va igual que en `.mcp.json`. Reglas que el instalador comprueba por código:
- Cada servidor con `"type"` explícito: `"http"`, `"sse"` o `"stdio"`.
- `http`/`sse` con `"url"` que empieza con `https://`. `stdio` con `"command"`.
- Todo valor en `env` y `headers` lleva `${VARIABLE}`, nunca la llave escrita.
- Si algo en las respuestas parece una llave real, el instalador se niega.

```json
{
  "mcpServers": {
    "ejemplo-http": {
      "type": "http",
      "url": "https://mcp.ejemplo.com/mcp",
      "headers": { "Authorization": "Bearer ${EJEMPLO_API_KEY}" }
    },
    "ejemplo-local": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "paquete-oficial-del-servicio"],
      "env": { "EJEMPLO_TOKEN": "${EJEMPLO_TOKEN}" }
    }
  }
}
```
El instalador agrega a `env.example` cada variable que encuentra (vacía y comentada) y no repite las que la plantilla
ya trae. La persona copia `env.example` como `.env` y pone sus llaves ella misma, fuera del chat.

## Cómo llegan las llaves de `.env` al conector
Claude Code **no lee `.env` por su cuenta**. Los `${VARIABLE}` de `.mcp.json` se llenan con las variables del entorno
del proceso que abre Claude Code. Probado con Claude Code 2.1 y un conector stdio que pide `${PRUEBA_LLAVE}`: con la
llave solo en `.env`, `claude mcp list` avisa «Missing environment variables: PRUEBA_LLAVE»; con la variable cargada en
la terminal antes de abrirlo, el aviso desaparece. El paso exacto, que la persona corre en su terminal, en la carpeta
del agente:

```bash
# macOS o Linux
set -a; source .env; set +a; claude
```
```powershell
# Windows (PowerShell)
Get-Content .env | Where-Object { $_ -match '^\s*([A-Z_][A-Z0-9_]*)=(.*)$' } | ForEach-Object { Set-Item "env:$($Matches[1])" $Matches[2] }; claude
```

- Tú no lo corres: la guardia frena leer `.env` (y está bien). Dale el comando para que lo pegue ella.
- Abrir Claude Code desde el Dock, un menú o un acceso directo no hereda esas variables: los conectores con llave
  fallan aunque `.env` esté bien lleno.
- Para revisar sin ver las llaves: `claude mcp list` en esa misma terminal; si sale «Missing environment variables»,
  la variable no se cargó.

## Lo que dices al ofrecer un conector
- Qué va a poder leer o hacer el agente, en una línea.
- Si puede escribir (publicar, mandar), que eso siempre espera su «sí» y la guardia lo frena si no.
- Cuánto cuesta, solo si lo sabes con fuente y fecha; si no, `s/d` (sin dato) y dónde consultarlo.
- Dónde saca la llave (página oficial) y que la pone en `.env`, nunca en el chat.

## Si la persona pega una llave en el chat
No la repitas. Dile que la cambie en su servicio hoy mismo, que la nueva va solo en `.env`, y sigue sin usarla.

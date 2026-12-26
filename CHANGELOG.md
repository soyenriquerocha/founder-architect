# Cambios

Todo cambio que notes va aquí, en español y en palabras simples. Formato:
[Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/), versiones [semver](https://semver.org/lang/es/).

## [1.0.2] · 2026-12-25

### Arreglado
- La guardia ya no frena una búsqueda en tu código cuando la frase termina en espacio (`grep -rn "def " src/`): la
  confundía con buscar en toda la carpeta. Lo que toca tu archivo de llaves se sigue frenando.

## [1.0.1] · 2026-12-13

### Cambiado
- Portada nueva con el estilo de tododeia: el nombre del producto en grande («Founder Architect»), el color
  de la herramienta, los íconos 3D y el monito de tododeia. Una sola portada sirve para tema claro y oscuro, con versión
  quieta para quien pidió menos movimiento.
- El README ahora explica con imágenes: la conversación de ejemplo, cómo funciona en 5 pasos, la carpeta que te arma,
  las skills en tarjetas y qué hace la guardia. El texto original sigue ahí, plegado debajo de cada imagen.
- `assets/social-preview.png` nuevo, a partir de la portada.

## [1.0.0] · 2026-12-12

### Agregado
- `empezar`: te entrevista (máximo 3 preguntas por mensaje) y arma en tu proyecto tu agente de negocio: `CLAUDE.md`,
  memoria con los datos duros de tu negocio, tu voz, marca y metas, reglas, los cuatro subagentes y permisos sanos. Primero te muestra el plan y
  escribe solo con tu «sí».
- `evolucionar`: revisa tus resultados con números y su fuente, te propone cambios a la memoria del agente y los
  aplica con tu «sí». Incluye una plantilla para programarlo cada semana.
- `exportar`: copia las skills a tu proyecto para usarlas sin el plugin.
- `junta`: tres lentes (oferta, ventaja, experiencia) puntúan tu idea, se replican y sale un acta con condiciones.
- `competencia`: competidores, precios comparables, quejas y el hueco, con lo que tú pegas o exportas; además busca
  nombres en la web y lee la página pública de cada competidor (su lista de precios), de una en una y citando enlace y
  fecha.
- `panel-compradores`: compradores simulados por olas, con grupo de control; avisa el costo antes y tiene `--rapido`.
- `oferta`: frenos, paquete, garantía costeada y revisión de promesas prohibidas.
- `precios`: el rango de precio que tu cliente acepta, con el método público de Van Westendorp.
- `cfo`: lo que deja cada venta, punto de equilibrio, dinero necesario y colchones, calculados por script.
- `marca`: nombres, qué revisar antes de registrarlo, lema, voz y colores con contraste revisado.
- `marketing`: posición, canales, seis semanas de plan, ganchos y tope de presupuesto.
- `operaciones`: capacidad contra horas, proveedores, procedimientos y riesgos.
- `lanzamiento`: prueba barata, cuenta regresiva con ruta crítica y los primeros 30 días.
- `plan-de-negocio`: junta todo en un plan y da un veredicto de tres frases: «Los números cierran», «Así no cierran» o
  «Faltan datos».
- Cuatro subagentes del negocio: `lente-oferta`, `lente-ventaja` y `lente-experiencia` (con memoria del proyecto) y
  `comprador-simulado` (sin memoria, a propósito), más el `revisor` de solo lectura.
- La guardia: pide tu aprobación antes de publicar, mandar o gastar (cobros, links de pago, precios de tu tienda,
  presupuesto de anuncios, dominios, eventos de calendario), niega siempre mover dinero fuera de tu cuenta y el
  scraping de reseñas, y se niega a todo eso si Claude corre sin supervisión. El agente generado lleva su copia.
- Hero animado y estático (oscuro y claro, español e inglés) y social preview.

### Cuidados de esta versión
- Montos con punto de miles: `precios`, `panel-compradores`, `competencia` y `cfo` no leen `45.000` como 45. Con CSV
  separado por «;» se leen bien; con «,», en el encabezado de la oferta, en `competidores.csv`, en `--precio-actual` o
  en `--si`, el script se niega y dice qué corregir. `cfo` muestra el precio que usó con `--si` y avisa cuando un
  costo tiene más de 180 días. `competencia` tampoco acepta una fecha que no existe (`2026-02-30`).
- `plan-de-negocio`: un plan de ventas que pide más de lo que puedes atender al día nunca da «Los números cierran»:
  la revisión `equilibrio` no pasa aunque la caja y la recuperación (calculadas con esas ventas) salgan bien.
- `plan-de-negocio`: la prueba real pasa solo si lo que de verdad pagó la gente alcanza la tasa que pide el plan y
  la línea de éxito que escribiste antes; 0 ventas nunca aprueba la demanda. Una prueba que vieron menos de 30
  personas no cuenta: el veredicto usa el panel y lo avisa. Si falta un dato para alguna de las siete revisiones, dice
  «Faltan datos» en vez de saltarla. `plan.md` lleva debajo de la frase «En papel; falta la prueba con dinero real» y
  las demás alertas. Un `**Estado:** aprobado` en negritas se lee como aprobado. «Quedó vieja» no se queda prendida
  para siempre entre panel y oferta, ni entre cfo y operaciones.
- `marketing` y `plan-de-negocio` calculan la tasa necesaria con la misma fórmula (contando la recompra).
- `panel-compradores`: el costo que avisa antes cuenta los turnos de cada comprador y dice cuándo es un rango sin
  medir; una línea de calibración con punto final se lee bien. `calibrar` se niega con un panel complaciente o con 0
  compras reales, y guarda una ruta corta en vez de la de tu disco. `--rapido` usa 24 compradores (tres grupos de 8).
- `cfo`: en suscripción, el tope por cliente sale del valor de vida; si el plan ya no cierra, no señala un «colchón más
  corto» al azar.
- Los scripts funcionan aunque se llamen a través de un enlace simbólico.
- La guardia también pide «sí» con `stripe post`/`stripe delete`, con herramientas intermediarias (`call_tool`,
  `MULTI_EXECUTE_TOOL`) y con reembolsos, cancelaciones, disputas y la herramienta genérica de Square en Stripe,
  PayPal, Mercado Pago y Square; niega retiros y transferencias en esas pasarelas y en Wise (también el endpoint de
  payouts de PayPal), y niega los actores de scraping que nombran Google Maps, el buscador de Google, Instagram,
  Facebook, TikTok, tiendas de apps y similares aunque no lleven URL. Reconoce las herramientas de anuncios con el
  verbo antes o después (`update_campaign`, `campaign_budget_update`), finalizar o mandar facturas, despliegues
  (Google Cloud, Firebase, Cloudflare, tema de Shopify y conectores con `deploy`) y llamadas a la pasarela con `wget`
  o `httpie`, no solo con `curl`.
- `oferta`: el revisor de promesas atrapa «te garantizamos ingresos», «rentable asegurado», «ingresos pasivos»,
  rentabilidades o utilidades con porcentaje y «vas a facturar el doble», y no confunde un código como «C500» con un
  comprador del panel.
- Las reglas que suma `evolucionar` van a `memoria/reglas.md`, que poner el agente al día nunca pisa.
- `exportar` avisa de enlaces que quedarían rotos; la tabla de países vive en la skill `marca`.

Este repo trae cuatro ayudantes del dominio en vez de tres: los tres lentes de la junta y el comprador simulado.

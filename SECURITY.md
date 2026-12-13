# Seguridad

## Cómo reportar un problema
Si encuentras una falla de seguridad (por ejemplo, una forma de que el agente publique, mande mensajes o gaste sin tu
«sí», o de que lea tu `.env`), **no abras un issue público**. Usa el reporte privado de GitHub:
pestaña **Security → Report a vulnerability** en
[github.com/soyenriquerocha/founder-architect](https://github.com/soyenriquerocha/founder-architect/security/advisories/new).

Incluye qué escribiste, qué pasó y qué esperabas. Nunca mandes llaves reales: si una se filtró, cámbiala primero en su
servicio. Te respondo en cuanto pueda y te aviso cuando salga el arreglo.

## Qué protege la guardia
La guardia (`scripts/guardia.mjs`) es un hook (un programa que corre antes de cada acción de Claude) que viene con el
plugin. Hace esto:

- **Pide aprobación** antes de las acciones con efecto afuera que reconoce (la lista exacta está en las reglas):
  publicar o mandar mensajes; desplegar en Vercel, Railway, Fly, Netlify, Google Cloud, Firebase o Cloudflare, por la
  línea de comandos o por un conector (`deploy`, `redeploy`); subir o publicar el tema de tu tienda Shopify; publicar
  paquetes, releases o imágenes; crear o cambiar cobros, links de pago, precios, suscripciones o reembolsos en Stripe (por el
  conector, la línea de comandos, incluidos `stripe post` y `stripe delete`, o una llamada directa a la pasarela);
  reembolsar, cancelar, capturar o anular cobros, suscripciones, facturas o disputas, y finalizar, mandar o cobrar
  facturas, en PayPal, Mercado Pago, Square y Stripe (también la herramienta genérica `make_api_request` de Square);
  lo que se pide a través de una herramienta intermediaria (como `call_tool` o `MULTI_EXECUTE_TOOL`, que llevan la
  acción en sus argumentos); cambiar productos, precios o existencias en tu
  tienda; crear, activar, duplicar o cambiar campañas, conjuntos de anuncios, anuncios o presupuestos (con el verbo
  antes o después en el nombre de la herramienta: `update_campaign` o `campaign_budget_update`); aplicar cambios a una cuenta de anuncios con `mutate`; editar, borrar, despublicar o reintentar una
  publicación ya programada; guardar cambios en el tema de tu tienda (`theme_commit`); registrar o renovar un dominio;
  crear o cambiar eventos de calendario. Claude Code te muestra la pregunta y tú decides.
- **Niega siempre**: mover dinero fuera de tu cuenta (envíos, transferencias, retiros, pagos masivos) en Stripe,
  PayPal, Mercado Pago, Wise, Square y pasarelas parecidas, también por la línea de comandos (`stripe`, `curl`,
  `wget` o `httpie`, incluido el endpoint de payouts de PayPal), una llamada directa o una herramienta intermediaria; automatizar un navegador sobre
  Instagram, YouTube, LinkedIn o Google Maps y sobre tiendas de apps, marketplaces, redes y sitios de reseñas; correr
  un scraper o un actor (Apify, Firecrawl y similares) cuyos argumentos nombran Google Maps, el buscador de Google,
  Instagram, Facebook, TikTok, LinkedIn, YouTube, tiendas de apps (App Store, Google Play), marketplaces o sitios de
  reseñas, aunque no traigan la URL; leer o imprimir llaves.
- **Se niega** a esas acciones cuando Claude corre sin supervisión: en modo `bypassPermissions` o `dontAsk`, o con
  `claude -p`. Ahí no hay nadie para decir «sí», así que la respuesta es no.
- **Protege tus llaves**: frena lecturas de `.env` y búsquedas amplias que lo incluirían.

Las reglas exactas de este plugin están en `scripts/guardia-reglas.json`.

## Qué no protege
- Lo que apruebas tú: si dices «sí», la acción pasa.
- La guardia reconoce pasarelas, tiendas y scrapers por el nombre de su conector. Un conector de cobros con un nombre
  que no se parezca a ninguno de la lista no lo frena: revisa lo que apruebas.
- La guardia lee el comando, no lo que hace el código por dentro: un script en línea (`python -c`, `node -e`) o un
  programa tuyo que llame a la pasarela o mueva dinero no se ve. Tampoco reconoce despliegues en servicios que no
  están en la lista.
- Las herramientas que gastan créditos de generación (imágenes, video, audio) no piden permiso: revisa tu saldo en
  ese servicio.
- La guardia no ve `WebFetch` ni `WebSearch`: ahí la regla de no bajar reseñas ni fichas vive en la skill
  `competencia`.
- Las skills copiadas con `exportar` no llevan la guardia del plugin. El agente que arma `empezar` sí trae su copia en
  `.claude/hooks/`; sin agente, nada frena por código.
- Es una red contra accidentes, no un permiso para dejar de leer lo que apruebas.
- Tu cuenta, tu computadora o los servicios que conectes: cuida tus llaves y usa permisos mínimos en cada servicio.

## Versiones con soporte
Solo la última versión publicada recibe arreglos de seguridad. Actualiza con
`claude plugin update founder-architect@founder-architect`.

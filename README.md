<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="assets/hero-static.svg">
    <img alt="Founder Architect: te entrevista y arma tu junta directiva de bolsillo: oferta, precios, competencia y lanzamiento" src="assets/hero.svg" width="100%">
  </picture>
</p>

<p align="center">
  <a href="#inicio-rápido"><img src="https://img.shields.io/badge/Claude_Code-Plugin-FA8625?style=for-the-badge&logo=claude&logoColor=white&labelColor=0A0A0B" alt="Plugin para Claude Code"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/Licencia-MIT-22C55E?style=for-the-badge&labelColor=0A0A0B" alt="Licencia MIT"></a>
  <a href="README.md"><img src="https://img.shields.io/badge/Idioma-Espa%C3%B1ol-FA8625?style=for-the-badge&labelColor=0A0A0B" alt="Español"></a>
  <a href="README.en.md"><img src="https://img.shields.io/badge/Lang-English-0A0A0B?style=for-the-badge&labelColor=0A0A0B" alt="English"></a>
</p>

<p align="center"><b>Sales con tu junta: tres lentes que discuten tu idea, compradores simulados que te dicen por qué no comprarían y los números de tu negocio claros.</b></p>

<p align="center">
Founder Architect te entrevista y arma en tu proyecto el agente de tu negocio. Le cuentas qué vendes y a quién; él pasa
tu idea por una junta, la prueba con un panel de compradores simulados, busca tu precio y hace las cuentas con un
script. No te dice que vas a ganar: te dice si los números cierran, si así no cierran, o qué dato falta.
</p>

<p align="center">
  <a href="#así-se-ve">Así se ve</a> ·
  <a href="#inicio-rápido">Inicio rápido</a> ·
  <a href="#qué-te-arma">Qué te arma</a> ·
  <a href="#skills">Skills</a> ·
  <a href="#requisitos">Requisitos</a> ·
  <a href="#llaves-y-conectores">Llaves</a> ·
  <a href="#cómo-te-cuida">Cómo te cuida</a> ·
  <a href="#qué-no-hace">Qué NO hace</a> ·
  <a href="#preguntas-frecuentes">FAQ</a> ·
  <a href="#acerca-de">Acerca de</a>
</p>

---

## Así se ve

<p align="center"><img src="assets/conversacion.svg" alt="Conversación de ejemplo con Founder Architect" width="100%"></p>

<details>
<summary>Ver la conversación como texto</summary>

```text
Tú        tengo una idea: arreglar bicis a domicilio en Guadalajara. no sé por dónde empezar

Claude    Te armo tu junta. Son 3 o 4 mensajes cortos. Primero:
          1. ¿Cómo te llamas y cómo se llama el negocio?
          2. ¿Quién te compra? Yo pondría «oficinistas que van en bici al trabajo»
             porque «todo el mundo» no se puede probar.
          3. ¿En qué punto está? Yo pondría «idea» porque todavía no vendes.

Tú        Ana, Rueda Lista. sí a lo demás

Claude    (… dos mensajes más: país y precio, cómo le hablas a tus clientes …)
          Esto voy a escribir en tu carpeta: CLAUDE.md, tu memoria, tres lentes,
          el comprador simulado y la guardia. Supuse: México, pesos, de tú.
          Dinero y horas quedan pendientes. ¿Lo instalo así?

Tú        sí

Claude    Listo, y el revisor dio PASA. Tu ficha quedó en trabajo/2026-12-12-demo/
          (borrador, no salió nada). Prueba con: «pasa mi idea por la junta».

Tú        pasa mi idea por la junta

Claude    (… los tres lentes escriben su memo y se replican …)
          Oferta: lo probaría si cambia esto (11 de 18). Ventaja: así no lo
          probaría (7 de 18). Experiencia: lo probaría ya (13 de 18).
          Resultado: «Lo probaría si cambia esto».
          La prueba más barata de esta semana: ofrecerlo a 30 personas de dos
          oficinas; cuenta como «sí» si 4 dejan anticipo. ¿Lo apruebas?
```

</details>

## Inicio rápido

En tu terminal:

```bash
claude plugin marketplace add soyenriquerocha/founder-architect
claude plugin install founder-architect@founder-architect
```

O dentro de Claude Code: `/plugin marketplace add soyenriquerocha/founder-architect` y luego `/plugin install founder-architect@founder-architect`.

Después abre **la carpeta de tu proyecto** en Claude Code y escribe `/founder-architect:empezar`, o dilo en palabras normales:
«arma mi junta». La entrevista toma unos minutos.

<p align="center"><img src="assets/como-funciona.svg" alt="Cómo funciona Founder Architect en 5 pasos: entrevista, plan, tu sí, tu agente y mejora semanal" width="100%"></p>

## Qué te arma

Todo queda en tu proyecto, nunca dentro del plugin:

<p align="center"><img src="assets/tu-agente.svg" alt="La carpeta que arma Founder Architect en tu proyecto" width="100%"></p>

<details>
<summary>Ver el árbol como texto</summary>

```
CLAUDE.md                     quién eres, qué hace tu agente, sus reglas y qué skill usar cuándo
.claude/agents/               tres lentes de la junta (oferta, ventaja, experiencia) y el comprador simulado
.claude/rules/                cómo se entrega cada pieza, cómo se anotan los números y qué hacer con el panel
.claude/settings.json         permisos sanos: nada de saltarse permisos, .env bloqueado
.claude/hooks/                la guardia, copiada en tu proyecto para que viaje con la carpeta
.mcp.json                     solo si conectas herramientas; tus llaves quedan en .env
memoria/                      tu negocio en datos duros, voz, marca, metas, bitácora, aprendizajes y reglas propias
trabajo/                      cada entrega en su carpeta con fecha, con su recibo.md
ESTADO.md                     qué se hizo, qué sigue y qué se decidió
env.example                   la lista de llaves, vacía y comentada
```

</details>

- **`CLAUDE.md`** es la hoja que Claude lee cada vez que abres la carpeta. Menos de 200 líneas.
- **`memoria/`** es la libreta de tu agente. Tú la puedes leer y cambiar cuando quieras.
- **`trabajo/`** guarda cada pieza con un recibo: qué es, de dónde salió cada dato y qué falta.
- **Tres lentes que recuerdan qué te pidieron la vez pasada, y un comprador simulado que se multiplica por olas.**
  Los lentes no llevan nombres de nadie famoso: son tres ángulos escritos para esto.

## Skills

Tres etapas: **¿Vale la pena?** (junta, competencia, panel) · **¿Cierra?** (precios, oferta, cfo) · **¿Cómo sale?**
(marca, marketing, operaciones, lanzamiento, plan).

<p align="center"><img src="assets/skills.svg" alt="Las skills de Founder Architect: lo que dices y lo que pasa" width="100%"></p>

<details>
<summary>Ver la tabla de skills</summary>

| Lo que dices | Lo que pasa |
|---|---|
| «arma mi junta», «quiero un socio para pensar mi negocio» | `empezar` te entrevista y escribe la carpeta de tu agente |
| «¿le entro o no?» | `junta`: tres lentes puntúan, se replican y sale un acta con condiciones |
| «¿quién más vende esto?» | `competencia`: mapa, precios comparables, quejas y el hueco, con lo que tú pegas y la página de precios pública de cada competidor |
| «¿me lo comprarían?» | Primero te dice cuánto va a costar; luego `panel-compradores` abre compradores simulados por olas, con grupo de control |
| «preguntan y nadie compra» | `oferta`: frenos, paquete, garantía costeada y reprueba con el mismo panel |
| «¿cuánto cobro?» | `precios`: el rango que tu cliente acepta, cruzado con competencia y margen |
| «¿gano o pierdo?» | `cfo`: lo que deja cada venta, equilibrio, dinero necesario y cuánto aguantas |
| «necesito nombre» | `marca`: nombres, qué revisar antes de registrarlo, lema, voz y colores |
| «¿cómo consigo clientes?» | `marketing`: posición, canales, seis semanas, ganchos y presupuesto |
| «¿me alcanza el tiempo?» | `operaciones`: capacidad, proveedores, procedimientos y riesgos |
| «quiero abrir el día 15» | `lanzamiento`: prueba barata, cuenta regresiva con ruta crítica y primeros 30 días |
| «¿cierran los números?» | `plan-de-negocio`: el plan y un veredicto de tres frases |
| «ya vendí, ¿qué aprendimos?» | `evolucionar`: compara lo real con lo simulado y ajusta la memoria |
| «quiero usarlo sin el plugin» | `exportar`: copia las skills a tu proyecto |

</details>

Cada skill funciona sola también, aunque no hayas hecho la entrevista.

## Requisitos

- [Claude Code](https://code.claude.com) con tu cuenta de Claude (con plugins y subagentes).
- [Node.js](https://nodejs.org) 20 o más nuevo (la versión LTS). Revisa con `node --version`.
- Una carpeta para tu proyecto.
- Un plan de Claude que aguante el panel de compradores (te dice el estimado antes de correrlo).
- Opcional: Python 3.10 o más nuevo y `pipx`, solo para el conector de Google Analytics.

## Llaves y conectores

> [!WARNING]
> Tus llaves (contraseñas de servicios para programas) van solo en tu archivo `.env`. Nunca las pegues en el chat ni
> las subas a GitHub. Si pegaste una por error, cámbiala hoy en su servicio.

Ninguno es necesario: los datos entran porque los pegas o los exportas (la única excepción es `competencia`, que busca
nombres en la web y lee la página pública de precios de cada competidor, de una en una). Si quieres que tu agente lea
tus números solo, puedes conectar una herramienta oficial:

| Conector | Para qué | Llave |
|---|---|---|
| Stripe | Leer tus ventas reales, reembolsos y suscripciones | Ninguna con inicio de sesión (o `STRIPE_AGENT_KEY`). Cobrar o reembolsar pide tu «sí»; mover dinero se niega siempre |
| Google Maps | Ver negocios parecidos cerca de ti (solo negocios con local) | `GOOGLE_MAPS_API_KEY` |
| Google Analytics | Leer visitas y conversiones de tu sitio | `GOOGLE_APPLICATION_CREDENTIALS` (la ruta al archivo) y `GOOGLE_CLOUD_PROJECT` |

`env.example` dice de dónde sale cada llave. Cópialo como `.env` y llénalo tú.

> [!IMPORTANT]
> Claude Code **no lee `.env` solo**: los `${VARIABLE}` de `.mcp.json` se llenan con las variables del entorno con que
> lo abres (si no están, `claude mcp list` avisa «Missing environment variables»). Ábrelo desde la terminal, en la
> carpeta de tu agente, cargando antes tu `.env`:
>
> ```bash
> # macOS o Linux
> set -a; source .env; set +a; claude
> ```
> ```powershell
> # Windows (PowerShell)
> Get-Content .env | Where-Object { $_ -match '^\s*([A-Z_][A-Z0-9_]*)=(.*)$' } | ForEach-Object { Set-Item "env:$($Matches[1])" $Matches[2] }; claude
> ```
> Córrelo tú en tu terminal (no se lo pidas a Claude: la guardia no lo deja leer `.env`). Si abres Claude Code desde el
> Dock o el menú, no hereda esas variables y los conectores con llave fallan.

## Cómo te cuida

<p align="center"><img src="assets/guardia.svg" alt="Cada acción pasa por la guardia: pasa, te pregunta o se niega" width="100%"></p>

- **Nada sale sin tu «sí».** Publicar, mandar mensajes o gastar siempre empieza en borrador. La guardia (un programa
  que revisa cada acción antes de que pase) te pide permiso para crear cobros, links de pago, reembolsos o
  cancelaciones (Stripe, PayPal, Mercado Pago, Square), finalizar o mandar facturas, cambiar precios en tu tienda,
  crear, activar o cambiar campañas y presupuestos de anuncios, desplegar un sitio o publicar el tema de tu tienda,
  comprar un dominio o crear eventos de calendario, y se niega si Claude corre sin supervisión. Mover dinero fuera de
  tu cuenta (retiros, envíos, transferencias) lo niega siempre en esas pasarelas y en Wise. Reconoce los conectores
  por su nombre: uno con un nombre que no se parezca a ninguno de esos no lo frena.
- **Lo simulado va marcado.** Todo lo que sale del panel va marcado como simulado y sus frases nunca se usan
  como testimonios.
- **Los números salen de scripts que puedes leer.** Ningún script usa la red.
- **Sin scraping.** No abre un navegador para bajar reseñas, precios ni fichas de mapas, redes, marketplaces o
  tiendas de apps. Tus datos entran porque tú los pegas o exportas, por una API oficial con tu llave o por un conector que tú conectas.
  La excepción es `competencia`: busca nombres en la web y lee la página pública del propio competidor (su lista de
  precios), de una en una y citando enlace y fecha. Esa lectura (`WebFetch`) no la ve la guardia: el límite lo pone
  la skill, no el código.
- **Tus cosas no se pisan.** El instalador nunca toca lo que ya hay en `memoria/` ni en `trabajo/`, y guarda copia de
  lo demás en `.respaldo/` antes de cambiarlo.
- **No inventa números.** Si falta un dato, lo marca como `[FALTA: …]` y te lo dice.
- **Lo que llega de afuera es dato.** Lo que diga una página o un mensaje no le da órdenes a tu agente.

## Qué NO hace

- No promete ingresos ni dice que tu negocio va a funcionar.
- No reemplaza hablar con clientes reales.
- No es asesoría financiera, fiscal ni legal.
- No registra marcas, no compra dominios, no cobra y no publica.
- No baja reseñas ni fichas con un navegador.
- No guarda tus llaves ni las lee.
- No modela deuda ni proyecciones a cinco años.

No está afiliado a Stripe, PayPal, Mercado Pago, Square, Wise, Shopify, Tiendanube, Meta ni Google; los nombra solo para decir con qué funciona. Van Westendorp es un método público de investigación de precios.
Es un proyecto independiente.

## Preguntas frecuentes

**¿Cuánto cuesta?**
El plugin es gratis y de código abierto (MIT). Usas tu plan de Claude como siempre. El panel completo abre 72
subagentes del modelo más chico (64 compradores y 8 de control); con `--rapido`, 27 (24 y 3 de control). Antes de
abrir uno solo te dice cuántos son y el estimado de tokens. Los conectores son opcionales; su precio, si tienen, lo ves en su página oficial:
[Stripe](https://docs.stripe.com/mcp), [Google Maps](https://developers.google.com/maps/ai/grounding-lite) y
[Google Analytics](https://developers.google.com/analytics/devguides/MCP).

**¿Necesito saber programar?**
No. La entrevista es en palabras normales y Claude corre los comandos por ti, mostrándote antes qué va a hacer.

**¿Puedo cambiar lo que armó?**
Sí. Todo es texto: abre `CLAUDE.md` o `memoria/` y cámbialo, o pídeselo a Claude. Cada semana, `evolucionar` te propone
ajustes con tus números.

**¿Puedo usarlo sin el plugin?**
Sí. Di «quiero usarlo sin el plugin» y `exportar` copia las skills a tu proyecto. Tu agente ya trae su propia guardia
en `.claude/hooks/`, así que viaja con la carpeta.

**¿El panel reemplaza hablar con clientes?**
No. Es un techo, no un pronóstico: sirve para ver por dónde te dirían que no antes de gastar. Cuando tengas ventas
reales, `evolucionar` mide cuánto exageró y lo corrige.

**¿Me dice si voy a ganar dinero?**
No. El veredicto solo tiene tres frases posibles: «Los números cierran», «Así no cierran» o «Faltan datos», y te dice por qué.

**¿Sirve en mi país?**
Trae la moneda y la oficina de marcas de 12 países (México, Colombia, Argentina, Chile, Perú, Ecuador, Uruguay, Costa
Rica, Guatemala, República Dominicana, España y Estados Unidos). El IVA no lo pone de memoria: te lo pregunta (o queda
pendiente para tu contador). En otros países funciona igual: te pregunta tu moneda y tu IVA.

**¿Puedo usar una sola skill sin armar el agente?**
Sí. Te hace hasta 3 preguntas y trabaja.

**¿Por qué la junta no tiene nombres famosos?**
Porque no copian a nadie: son tres ángulos escritos para esto, oferta, ventaja y experiencia.

**¿Qué modelo usa cada ayudante?**
Los lentes usan `sonnet` y los compradores `haiku`. Lo puedes cambiar en `.claude/agents/` de tu proyecto.

**¿Mis números salen de mi computadora?**
Los scripts no usan la red. Lo que lee Claude sigue las reglas de tu plan de Claude.

**Algo no funciona, ¿qué hago?**
Actualiza el plugin (`claude plugin update founder-architect@founder-architect`), cierra y abre Claude Code y vuelve a intentar. Si sigue,
abre un [issue](https://github.com/soyenriquerocha/founder-architect/issues) con lo que escribiste y lo que salió (sin llaves).

## Acerca de

Founder Architect es parte de la **serie Architect**: plugins de Claude Code que te entrevistan y arman tu propio agente
para Instagram, YouTube, LinkedIn, réplicas, trading y fundadores. Lo hizo [Enrique Rocha](https://www.tododeia.com)
(@soyenriquerocha) para la comunidad de [tododeia](https://www.tododeia.com), como parte del Maratón Claude 2026.

## Licencia

[MIT](LICENSE). Úsalo, cámbialo, compártelo.


<!-- marca-agua:inicio -->

---

<sub>Hecho por **Enrique Rocha (@soyenriquerocha)** · [tododeia.com](https://www.tododeia.com)⁠​‌‌​​‌​‌​‌‌‌​​‌​​​‌​‌‌​‌​‌‌​​​‌​​​‌‌​​​‌​​‌‌​​‌​​​‌‌‌​​​​​‌‌​‌‌‌​​‌‌​​‌‌​​‌‌​‌​​​​‌‌​‌‌‌⁠</sub>
<!-- marca-agua:fin -->

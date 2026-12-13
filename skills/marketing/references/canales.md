<!-- Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com -->
# Canales, experimento y tope por cliente

## Elegir dos canales y un experimento
Un canal es por dónde llega el cliente: recomendación, volantes, grupos de vecinos, una red social, alianzas con
otro negocio, anuncios pagados, una feria. Para cada candidato contesta:
1. **¿Ahí está este cliente?** Con evidencia (panel, reseñas, lo que dice la persona) o marcado como supuesto.
2. **¿Cuánto cuesta conseguir un cliente ahí?** Con fuente: una cotización, una tarifa pública con enlace, una
   prueba previa. Si no hay, `s/d` y se mide en la primera semana.
3. **¿Qué número se mira?** Uno solo por canal (personas que preguntan, citas agendadas, ventas).
4. **¿Cuándo se corta?** Una regla escrita antes de empezar: «si en 2 semanas no llegan 5 preguntas, se pausa».

Elige dos y deja uno como **experimento chico** (poco dinero, fecha de fin). Di cuáles descartaste y por qué.

## Lo pagado a terceros
Si le pagas o regalas algo a un creador o a quien te recomiende, se declara como publicidad. Va en el plan.

## El tope por cliente
`tope_adquisicion` viene de `resultado.json` (skill cfo): es lo máximo que te conviene pagar por conseguir un
cliente sin comerte lo que necesitas para los fijos. En venta por unidad es la mitad de lo que deja un cliente en 3
meses; en suscripción sale de su valor de vida (valor de vida ÷ 3, sin pasar de 12 meses de lo que deja), porque el
cliente paga muchos meses. Si un canal cuesta más que el tope, `presupuesto.mjs` avisa `canal_caro`: cada venta de ahí
te resta.

## Avisos de presupuesto.mjs
| Aviso | Qué quiere decir | Qué haces |
|---|---|---|
| `una_sola_canasta` | Un canal se lleva más del 60 % | Mueve parte a otro canal o justifica por qué no |
| `canal_caro` | El cliente cuesta más que tu tope | Bájale, mejora la oferta o córtalo |
| `todo_estimado` | Ningún costo tiene fuente real | Trátalo como hipótesis y mídelo la primera semana |
| `falta_alcance` | No sabes cuánta gente verá la oferta | Estímalo con fuente o déjalo `[FALTA: …]`; sin él no hay veredicto |

## Alcance del mes
`alcance_mes` = personas distintas que verán la oferta en un mes, sumando canales sin contar dos veces a la misma
persona. Con él, `veredicto.mjs` calcula qué parte de esa gente tendría que comprar para llegar a tus ventas del plan.

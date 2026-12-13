<!-- Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com -->
# Encuesta de precio lista para mandar

Cuatro preguntas, en este orden. Antes, una línea que describa el producto tal como lo venderías (qué es, qué incluye,
cómo se entrega), **sin decir tu precio**: si lo dices, todos contestan alrededor de él.

## Texto para el formulario

> Te voy a describir un servicio y te haré cuatro preguntas de precio. No hay respuestas correctas: dinos lo primero
> que pienses. Contesta en pesos (o tu moneda), con IVA incluido.
>
> **El servicio:** <una o dos líneas: qué es, qué incluye y cómo se entrega>
>
> 1. ¿A qué precio te parecería **tan barato que dudarías de la calidad**?
> 2. ¿A qué precio te parecería **barato, una buena compra**?
> 3. ¿A qué precio te parecería **caro, pero todavía lo pensarías**?
> 4. ¿A qué precio te parecería **tan caro que ni lo considerarías**?

## Cómo mandarla
- Usa cualquier formulario que exporte a CSV (Google Forms, Microsoft Forms, Typeform…). Cada pregunta con respuesta
  numérica.
- Mándala a personas que se parecen a tu cliente: clientes actuales, lista de espera, grupos donde ya participas.
  No a familia ni a amigos que quieren quedar bien.
- Conviene juntar **30 respuestas o más**. Con menos de 12 el script no calcula.

## Cómo bajar el CSV
1. Exporta las respuestas a CSV desde el formulario.
2. Cambia el encabezado de las cuatro columnas de precio a: `regalado,ganga,caro,prohibitivo` (las demás columnas
   pueden quedarse; el script solo lee esas cuatro).
3. El separador puede ser coma o punto y coma: Excel con configuración regional de Argentina, Chile, Colombia o
   España guarda con «;» y el script lo detecta solo. Con «;» lee `1.500` como mil quinientos y `12,5` como doce y
   medio. Con «,» un monto como `20.000` o `1,200` es ambiguo y el script se niega a adivinar: te dice la fila y la
   celda para que lo dejes sin separador de miles (`20000`). Tabulador u otro separador no: vuelve a exportar como CSV.
4. Guárdalo en `trabajo/<AAAA-MM-DD>-precios/encuesta.csv`.

Ejemplo del formato: `assets/encuesta.ejemplo.csv` (16 respuestas inventadas, en MXN).

## Lo que no se hace
- No se inventan respuestas para llegar al mínimo.
- No se juntan respuestas reales con las del panel simulado en el mismo archivo.
- No se baja información de redes, tiendas ni sitios de reseñas con un navegador.

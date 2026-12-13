<!-- Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com -->
# `cliente.json`: el perfil de tu cliente

Lo escribes con la persona en el Paso 1. Ejemplo completo: `assets/cliente.ejemplo.json`.

```json
{
  "negocio": "Rueda Lista", "moneda": "MXN", "region": "es-MX",
  "segmentos": [
    { "nombre": "estudiantes", "peso": 0.25, "ingreso": "bajo", "ingreso_mensual": [6000, 12000], "edad": [19, 26], "descripcion": "…" },
    { "nombre": "oficinistas", "peso": 0.50, "ingreso": "medio", "ingreso_mensual": [14000, 30000], "edad": [25, 45], "descripcion": "…" },
    { "nombre": "ciclistas",   "peso": 0.25, "ingreso": "alto",  "ingreso_mensual": [30000, 70000], "edad": [28, 55], "descripcion": "…" } ],
  "alternativas": [ { "nombre": "lo lleva al taller de la colonia", "peso": 0.5 },
                    { "nombre": "lo arregla él mismo", "peso": 0.2 },
                    { "nombre": "no hace nada hasta que truena", "peso": 0.3 } ],
  "intensidad": null, "sensibilidad": null, "canales": null
}
```

| Campo | Regla |
|---|---|
| `segmentos` | De 2 a 5. Pesos que suman 1. `ingreso` es `bajo`, `medio` o `alto`. Rangos `[mínimo, máximo]` |
| `descripcion` | En segunda persona («Trabajas en…»), 1 o 2 frases: es lo primero que lee el comprador. Sin nombres |
| `alternativas` | De 2 a 6, pesos que suman 1, escritas en tercera persona («lo lleva al taller», «no hace nada»): la ficha dice «Lo que hace hoy alguien como tú cuando le pasa esto: …». Una debe ser «no hace nada» o parecido: casi siempre es la competencia más grande |
| `intensidad` | `null` usa la tabla por omisión; o `{ "seguido": .., "a_veces": .., "casi_nunca": .. }` que sume 1 |
| `sensibilidad` | `null` usa la tabla por omisión; o una tabla por nivel de ingreso con `alta`, `media`, `baja` que sumen 1 |

## Tablas por omisión (supuestos nuestros, no datos de mercado)

Sensibilidad al precio según el ingreso del segmento (solo fija la dirección: a menor ingreso, más cuidado):

| Ingreso | alta | media | baja |
|---|---|---|---|
| bajo | 0.60 | 0.30 | 0.10 |
| medio | 0.35 | 0.45 | 0.20 |
| alto | 0.15 | 0.40 | 0.45 |

Qué tan seguido le pasa el problema (frena el «todos lo necesitan»): `seguido` 0.30 · `a_veces` 0.45 · `casi_nunca` 0.25.

Si la persona sabe algo mejor de su cliente (por ejemplo, que a casi todos les pasa seguido), se pisa en
`cliente.json` y se anota la fuente en el recibo.

## Cómo reparte el script

1. Celdas segmento × sensibilidad: peso de la celda = peso del segmento × probabilidad de esa sensibilidad.
2. Cuota exacta por mayor residuo con enteros (sin errores de punto flotante); empates para la celda declarada primero.
3. Intensidad y alternativa: cuota sobre todo el panel, barajadas con la semilla.
4. Edad entera al azar dentro del rango; ingreso al azar dentro del rango, redondeado a dos cifras.
5. Un control cada 8 compradores, a lo más uno por ola, con el precio al triple.

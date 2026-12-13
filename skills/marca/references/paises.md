<!-- Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com -->
# Países: moneda y oficina de marcas

Moneda, formato regional y oficina de marcas por país. **No trae tasas de IVA**: cambian, hay regímenes y productos
con otra tasa, y una tabla sin verificar el mismo día haría más daño que bien. El IVA siempre lo dice la persona (de
una factura o de su contador) o queda `[FALTA: confirma tu IVA con tu contador]`.

La usan `empezar` (para `MONEDA` y `OFICINA_MARCAS`) y `marca` (dónde se registra un nombre).

## Cómo se usa
- Busca la fila por el código de país (`PAIS`).
- `IVA_REFERENCIA` no sale de aquí: si la persona ya te dio su tasa (por ejemplo, la saca de una factura), escríbela
  con «(lo dijo <NOMBRE>)»; si no, queda `[FALTA: confirma tu IVA con tu contador]`. No la rellenes de memoria.
- La dirección del buscador de marcas no viene aquí: búscala con la persona en el sitio oficial de la oficina y anota
  la fecha en que la usaron.
- Si el país no está en la tabla, todo queda `[FALTA: …]`.
- Quien mantenga este archivo: no agregues tasas ni direcciones sin fuente oficial y fecha del mismo día.

## La tabla
| País | Código | Moneda | Formato regional | Oficina de marcas |
|---|---|---|---|---|
| México | MX | MXN | es-MX | IMPI |
| Colombia | CO | COP | es-CO | SIC |
| Argentina | AR | ARS | es-AR | INPI |
| Chile | CL | CLP | es-CL | INAPI |
| Perú | PE | PEN | es-PE | INDECOPI |
| Ecuador | EC | USD | es-EC | SENADI |
| Uruguay | UY | UYU | es-UY | DNPI |
| Costa Rica | CR | CRC | es-CR | Registro Nacional |
| Guatemala | GT | GTQ | es-GT | Registro de la Propiedad Intelectual |
| República Dominicana | DO | DOP | es-DO | ONAPI |
| España | ES | EUR | es-ES | OEPM |
| Estados Unidos (ventas en dólares a hispanohablantes) | US | USD | es-US | USPTO |

## Qué dices al usarla
- «No pongo un IVA de memoria: dime el que ves en tus facturas o el que te diga tu contador (hay regímenes y productos
  con otra tasa).»
- «Para registrar tu marca, la oficina de tu país es <oficina>. Buscar un nombre ahí no reemplaza a un abogado de
  marcas.»
- Nunca digas que un nombre «está libre» por no aparecer en una búsqueda: di «no lo encontré en la búsqueda que
  hiciste tú el <fecha>».

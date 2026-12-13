<!-- Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com -->
# Glosario corto

Para explicar cada término la primera vez que aparece. La idea de fondo: armas un equipo. El agente es tu asistente
principal, la memoria es su libreta, las reglas son el reglamento de la oficina y la guardia es el portero.

| Término | En llano |
|---|---|
| Agente | Claude con instrucciones, memoria y reglas tuyas para un trabajo: tu asistente de negocio |
| Subagente | Un ayudante del agente con una sola tarea; trabaja aparte y le entrega el resultado |
| Skill | Una receta guardada: pasos que Claude sigue cuando pides algo parecido |
| Plugin | El paquete que instalas en Claude Code con las skills, la guardia y la plantilla |
| `CLAUDE.md` | La hoja de instrucciones que Claude lee cada vez que abres la carpeta |
| Memoria (`memoria/`) | La libreta del agente: tu voz, tu marca, tus metas, qué se hizo y qué se aprendió |
| `@memoria/voz.md` | Una línea en `CLAUDE.md` que mete ese archivo entero en lo que Claude lee al empezar |
| Bitácora | El diario: una línea por pieza aprobada y cómo le fue |
| Aprendizaje | Algo que ya sabemos que funciona o no, con números y de dónde salieron |
| Regla con `paths:` | Una regla que solo se carga cuando Claude toca ciertos archivos (por ejemplo, `trabajo/**`) |
| Hook | Un programa que corre solo antes o después de cada acción de Claude |
| Guardia | El hook del plugin que frena lo que tiene efecto afuera (publicar, mandar, gastar) hasta que digas «sí» |
| Permisos | Lo que Claude puede hacer sin preguntarte; aquí casi todo pregunta |
| Saltarse permisos (bypass) | Un modo donde Claude no pregunta nada. Tu agente lo tiene apagado |
| Conector (MCP) | Un enchufe para que Claude lea o use otro servicio con tu cuenta |
| Llave de API | La contraseña de un servicio para programas. Va en `.env`, nunca en el chat |
| `.env` / `env.example` | Tu llavero privado y la lista de etiquetas sin llaves (esa sí se comparte) |
| Borrador | La versión para que revises. Nada sale de tu compu sin tu «sí» |
| Recibo (`recibo.md`) | La nota de cada entrega: qué es, de dónde salió cada dato, qué falta |
| `[FALTA: …]` | Un hueco a propósito: falta un dato que no se inventa |
| Scraping | Un robot que abre páginas y copia datos. Aquí no se usa |
| `ESTADO.md` | Dónde va el proyecto: qué se hizo, qué sigue, qué se decidió |
| Respaldo (`.respaldo/`) | Copia de un archivo antes de cambiarlo, por si quieres volver atrás |
| Salir con 0 | La forma en que un programa dice «todo bien». Otro número es «algo falló» |
| s/d | Sin dato: no se pudo comprobar, y se dice por qué |

## Palabras de tu negocio
| Término | En llano |
|---|---|
| Junta | Tres ayudantes que miran tu decisión desde tres ángulos y te dicen si la probarían |
| Lente | El ángulo desde el que mira cada ayudante de la junta: oferta, ventaja o producto |
| Panel de compradores | Compradores inventados con el perfil de tu cliente; sirve para ver por dónde te dirían que no, no para contar ventas |
| Simulado | Que no pasó de verdad. Un «sí» simulado vale mucho menos que un pago real |
| Contribución | Lo que te deja cada venta después de lo que te cuesta hacerla y cobrarla |
| Punto de equilibrio | Cuántas ventas necesitas para no perder ni ganar |
| Colchón | Cuánto puede empeorar algo (precio, ventas, costos) antes de que dejes de recuperar lo que metiste |
| Factor de calibración | Qué tanto exagera tu panel: ventas reales entre ventas que dijo el panel |

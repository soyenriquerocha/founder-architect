// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
//
// montos.mjs — un solo lector de montos para los scripts que reciben precios escritos por personas (sensibilidad.mjs
// de precios, panel.mjs de panel-compradores y competidores.mjs de competencia). Hay una copia idéntica en cada skill
// para que cada una viaje sola con «exportar»; tests/montos.test.mjs comprueba que las tres copias son iguales byte a
// byte.
//
// El problema que resuelve: en la mitad de los países de habla hispana «45.000» son cuarenta y cinco mil, no 45.
// Leerlo con Number() da un número falso sin ningún aviso. Aquí cada forma se acepta solo donde no es ambigua.
//
// Contextos:
//   "puntoycoma"  campo de un CSV separado con «;» (Excel en es-AR, es-CL, es-CO, es-ES): la coma es decimal y el
//                 punto agrupa miles. «1.500» = 1500 · «1.200,50» = 1200.5 · «12,5» = 12.5
//   "coma"        campo de un CSV separado con «,»: solo dígitos y punto decimal. «20.000» o «1,500» se rechazan
//                 por ambiguos (no se sabe si el punto es decimal o de miles).
//   "estricto"    un número suelto escrito a mano (encabezado de oferta.md): sin separador de miles; hasta dos
//                 decimales con punto o coma. «45.000» o «1.200,50» se rechazan con la forma correcta sugerida.

// Miles con punto y, opcional, decimales con coma: 1.500 · 20.000 · 1.200,50 · 2.500.000
const MILES_PUNTO = /^\d{1,3}(\.\d{3})+(,\d+)?$/;
// Miles con coma y, opcional, decimales con punto (formato de EE. UU. y México): 1,500 · 1,200.50
const MILES_COMA = /^\d{1,3}(,\d{3})+(\.\d+)?$/;
// Hasta dos decimales: con tres dígitos después del separador ya no se distingue de un grupo de miles.
const DECIMAL_CORTO = /^\d+[.,]\d{1,2}$/;
// Símbolo o código de moneda al principio o al final (se quita antes de leer): $ € £ MXN COP ARS CLP …
const MONEDA = /^(?:[A-Za-z]{3}\s*)?[$€£]?\s*|\s*(?:[A-Za-z]{3})?$/g;

/**
 * Lee un monto escrito por una persona.
 * Devuelve { valor, error }: valor es NaN si está vacío o no se pudo leer; error solo cuando el
 *   texto trae un número pero su forma es ambigua o inválida (el que llama decide si eso detiene todo).
 */
export function leerMonto(texto, contexto = "estricto") {
  if (typeof texto === "number") return { valor: texto, error: null };
  if (texto === undefined || texto === null) return { valor: NaN, error: null };
  const crudo = String(texto).trim();
  if (crudo === "") return { valor: NaN, error: null };
  // Espacios dentro del número (incluye el espacio fino que algunos formularios usan para los miles).
  const t = crudo.replace(MONEDA, "").replace(/[\s  ]/g, "");
  if (/^\d+$/.test(t)) return { valor: Number(t), error: null };
  if (contexto === "puntoycoma") {
    if (MILES_PUNTO.test(t)) return { valor: Number(t.replace(/\./g, "").replace(",", ".")), error: null };
    if (/^\d+,\d+$/.test(t)) return { valor: Number(t.replace(",", ".")), error: null };
    if (DECIMAL_CORTO.test(t)) return { valor: Number(t.replace(",", ".")), error: null };
    return { valor: NaN, error: `«${crudo}» no es un monto que pueda leer (en un CSV con «;» uso 1.500 para miles y 12,5 para decimales)` };
  }
  if (contexto === "coma") {
    if (MILES_PUNTO.test(t) || MILES_COMA.test(t))
      return { valor: NaN, error: `«${crudo}» es ambiguo: no sé si el punto o la coma separan miles o decimales. Escríbelo sin separador de miles (por ejemplo ${t.replace(/[.,]/g, "")})` };
    if (/^\d+\.\d+$/.test(t)) return { valor: Number(t), error: null };
    return { valor: NaN, error: `«${crudo}» no es un monto que pueda leer` };
  }
  // estricto
  if (DECIMAL_CORTO.test(t)) return { valor: Number(t.replace(",", ".")), error: null };
  const sugerido = MILES_PUNTO.test(t) ? t.replace(/\./g, "").replace(",", ".") : MILES_COMA.test(t) ? t.replace(/,/g, "") : null;
  return {
    valor: NaN,
    error: sugerido
      ? `«${crudo}» trae separador de miles y se puede leer de dos maneras; escríbelo sin separador: ${sugerido}`
      : `«${crudo}» no es un monto que pueda leer; escribe solo el número (por ejemplo 45000 o 1200.50)`,
  };
}

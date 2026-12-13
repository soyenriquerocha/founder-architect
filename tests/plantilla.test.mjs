// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
// La plantilla del agente de negocio instala completa con el respuestas.json de ejemplo que documenta
// skills/empezar/references/plantilla-agente.md: CLAUDE.md corto y sin campos, seis archivos de memoria, cuatro
// subagentes (lentes con memoria, comprador sin ella), un solo permiso estrecho y la guardia copiada tal cual.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT = path.join(RAIZ, "skills", "empezar", "scripts", "instalar.mjs");
const PLANTILLA = path.join(RAIZ, "plantilla-agente");
const temporal = (p = "plantilla-") => fs.mkdtempSync(path.join(os.tmpdir(), p));
const leer = (base, rel) => fs.readFileSync(path.join(base, rel), "utf8");

/** El ejemplo de respuestas.json tal como lo lee quien instala: el bloque json de plantilla-agente.md. */
function ejemplo() {
  const doc = fs.readFileSync(path.join(RAIZ, "skills", "empezar", "references", "plantilla-agente.md"), "utf8");
  const m = doc.match(/```json\n(\{\n\s+"NOMBRE"[\s\S]*?\n\})\n```/);
  assert.ok(m, "plantilla-agente.md trae el ejemplo de respuestas.json");
  return JSON.parse(m[1]);
}

function instalar(datos) {
  const d = temporal();
  const f = path.join(temporal("datos-"), "respuestas.json");
  fs.writeFileSync(f, JSON.stringify(datos));
  const r = spawnSync(process.execPath, [SCRIPT, "--plantilla", PLANTILLA, "--destino", d, "--datos", f, "--si", "--json"], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  return d;
}

const MARCO = /^---\n([\s\S]*?)\n---/;
const frontmatter = (texto) => (texto.match(MARCO) || [, ""])[1];

test("el ejemplo de plantilla-agente.md instala completo y sin campos sin rellenar", () => {
  const d = instalar(ejemplo());
  const claude = leer(d, "CLAUDE.md");
  // Meta del plano: ~110 líneas instalado; el límite duro de la serie es 200.
  assert.ok(claude.split("\n").length < 200, "CLAUDE.md < 200 líneas");
  const sinCampos = (rel) => assert.doesNotMatch(leer(d, rel), /«[A-ZÁÉÍÓÚÑ][A-ZÁÉÍÓÚÑ0-9_]*»/, rel);
  for (const rel of ["CLAUDE.md", "ESTADO.md", "env.example", ".claude/rules/trabajo.md", ".claude/rules/numeros.md", ".claude/rules/panel.md"]) sinCampos(rel);
  for (const f of ["negocio", "voz", "marca", "metas", "bitacora", "aprendizajes"]) sinCampos(`memoria/${f}.md`);
  for (const a of fs.readdirSync(path.join(d, ".claude", "agents"))) sinCampos(`.claude/agents/${a}`);
  for (const m of claude.matchAll(/^@(\S+)$/gm)) assert.ok(fs.existsSync(path.join(d, m[1])), `import @${m[1]}`);
  assert.match(claude, /^@memoria\/negocio\.md$/m);
  // Las tres frases del veredicto, literales, en las reglas.
  for (const frase of ["Los números cierran", "Así no cierran", "Faltan datos"]) assert.ok(claude.includes(frase), frase);
  // La tabla de ruteo nombra las 11 skills de negocio y las dos de mantenimiento.
  for (const s of ["junta", "competencia", "panel-compradores", "oferta", "precios", "cfo", "marca", "marketing", "operaciones", "lanzamiento", "plan-de-negocio", "evolucionar", "exportar"]) {
    assert.match(claude, new RegExp("la skill `" + s + "`"), s);
  }
});

test("memoria/negocio.md lleva los datos duros del brief y respeta los [FALTA]", () => {
  const d = instalar(ejemplo());
  const negocio = leer(d, "memoria/negocio.md");
  assert.match(negocio, /País: MX · Moneda: MXN/);
  assert.match(negocio, /Etapa: idea/);
  assert.match(negocio, /Tipo: servicio/);
  assert.match(negocio, /IVA de referencia: \[FALTA: confirma tu IVA con tu contador\]/);
  // Exprés: lo que la persona no dio se queda como [FALTA], nunca como una cifra.
  const expres = { ...ejemplo(), CAPITAL_DISPONIBLE: "[FALTA: cuánto dinero tienes para arrancar]", HORAS_SEMANA: "[FALTA: horas por semana]", PRECIO_TENTATIVO: "[FALTA: precio; lo sacamos con la skill precios]" };
  const n2 = leer(instalar(expres), "memoria/negocio.md");
  assert.match(n2, /Dinero para arrancar: \[FALTA: cuánto dinero tienes para arrancar\]/);
  assert.match(n2, /Horas por semana: \[FALTA: horas por semana\]/);
});

test("cuatro subagentes: lentes con memoria y sonnet; comprador sin memoria, haiku y solo Read, Write", () => {
  const d = instalar(ejemplo());
  const dir = path.join(d, ".claude", "agents");
  assert.deepEqual(fs.readdirSync(dir).sort(), ["comprador-simulado.md", "lente-experiencia.md", "lente-oferta.md", "lente-ventaja.md"]);
  for (const l of ["oferta", "ventaja", "experiencia"]) {
    const fm = frontmatter(leer(d, `.claude/agents/lente-${l}.md`));
    assert.match(fm, /^name: lente-/m);
    assert.match(fm, /^memory: project$/m);
    assert.match(fm, /^model: sonnet$/m);
    assert.match(fm, /^effort: high$/m);
    assert.match(fm, /^tools: Read, Grep, Glob, Write$/m);
  }
  const fm = frontmatter(leer(d, ".claude/agents/comprador-simulado.md"));
  assert.doesNotMatch(fm, /^memory:/m);
  assert.match(fm, /^model: haiku$/m);
  assert.match(fm, /^tools: Read, Write$/m);
  assert.match(fm, /^maxTurns: 6$/m);
});

test("las versiones del plugin y de la plantilla de cada subagente tienen el mismo frontmatter", () => {
  for (const a of ["lente-oferta", "lente-ventaja", "lente-experiencia", "comprador-simulado"]) {
    const plugin = fs.readFileSync(path.join(RAIZ, "agents", `${a}.md`), "utf8");
    const plantilla = fs.readFileSync(path.join(PLANTILLA, ".claude", "agents", `${a}.md`), "utf8");
    assert.equal(frontmatter(plantilla), frontmatter(plugin), a);
    // La de plantilla solo agrega la línea con el negocio y la moneda.
    assert.match(plantilla, /«NOMBRE» \(«NEGOCIO»\)\. Los montos van en «MONEDA»\./, a);
    assert.doesNotMatch(plugin, /«[A-Z_]+»/, a);
  }
});

test("settings.json: un solo allow, estrecho, para las respuestas del panel; sin bypass y con la guardia registrada", () => {
  const d = instalar(ejemplo());
  const s = JSON.parse(leer(d, ".claude/settings.json"));
  assert.deepEqual(s.permissions.allow, ["Edit(./trabajo/*-panel*/respuestas/**)"]);
  // El segundo panel del mismo día se llama <fecha>-panel-2 (rules/trabajo.md): el comodín tiene que cubrirlo.
  const comodin = new RegExp("^" + s.permissions.allow[0].slice(7, -1).replace(/[.]/g, "\\.").replace(/\*\*/g, "§").replace(/\*/g, "[^/]*").replace(/§/g, ".*") + "$");
  for (const ruta of ["trabajo/2026-12-14-panel/respuestas/C001.json", "trabajo/2026-12-14-panel-2/respuestas/C001.json"]) assert.match(ruta, comodin, ruta);
  assert.equal(s.permissions.disableBypassPermissionsMode, "disable");
  assert.doesNotMatch(JSON.stringify(s), /bypassPermissions|dontAsk/);
  assert.match(JSON.stringify(s.hooks), /\.claude\/hooks\/guardia\.mjs/);
  for (const f of ["guardia.mjs", "guardia-reglas.json"]) {
    assert.ok(fs.readFileSync(path.join(d, ".claude", "hooks", f)).equals(fs.readFileSync(path.join(RAIZ, "scripts", f))), `${f} idéntico al del plugin`);
  }
});

test("las tres reglas tienen paths: y aprendizajes.md trae las secciones que leen los scripts, vacías", () => {
  const d = instalar(ejemplo());
  assert.match(leer(d, ".claude/rules/trabajo.md"), /^---\npaths:\n\s+- "trabajo\/\*\*"/);
  assert.match(leer(d, ".claude/rules/numeros.md"), /^---\npaths:\n\s+- "trabajo\/\*\*\/numeros\*\.json"/);
  assert.match(leer(d, ".claude/rules/panel.md"), /^---\npaths:\n\s+- "trabajo\/\*-panel\*\/\*\*"/);
  const ap = leer(d, "memoria/aprendizajes.md");
  for (const sec of ["## Calibración (panel contra realidad)", "## Costo del panel", "## Supuestos que la realidad corrigió"]) assert.ok(ap.includes(sec), sec);
  // Los scripts solo cuentan renglones que empiezan con «- [AAAA-MM-DD]»: recién instalado no hay ninguno.
  assert.doesNotMatch(ap, /^- \[\d{4}-\d{2}-\d{2}\]/m);
  assert.match(leer(d, "ESTADO.md"), /pasar tu idea por la junta/);
});

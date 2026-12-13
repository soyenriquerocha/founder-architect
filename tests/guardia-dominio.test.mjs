// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
// Pruebas de las reglas propias de Founder Architect en scripts/guardia-reglas.json: cobros y pasarelas, tienda,
// anuncios, dominios, calendario, dinero que sale y scraping de reseñas. Por cada regla: casos que piden «sí» (o se
// niegan), casos parecidos que pasan, y el modo sin persona (bypassPermissions) que niega en vez de preguntar. Sin red.
import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const { decidir, cargarReglas } = await import(path.join(RAIZ, "scripts", "guardia.mjs"));
const REGLAS = cargarReglas(path.join(RAIZ, "scripts", "guardia-reglas.json"));
const ENV = {};
const d = (entrada) => decidir(entrada, { reglas: REGLAS, env: ENV });
const bash = (command, extra = {}) => d({ tool_name: "Bash", tool_input: { command }, ...extra });
const mcp = (tool_name, tool_input = {}, extra = {}) => d({ tool_name, tool_input, ...extra });
const escribe = (file_path, content) => d({ tool_name: "Write", tool_input: { file_path, content } });

// Cada regla «pedir»: [id, entradas que piden, entradas que pasan]. Entrada = [tipo, nombre o comando, args].
const PIDEN = {
  "stripe-escribe": {
    pide: [["mcp", "mcp__stripe__stripe_api_write", { path: "/v1/payment_links" }], ["mcp", "mcp__claude_ai_Stripe__stripe_api_write"], ["mcp", "mcp__stripe__atlas_company_formation"]],
    pasa: [["mcp", "mcp__stripe__stripe_api_read"], ["mcp", "mcp__stripe__search_stripe_documentation"], ["mcp", "mcp__stripe__stripe_api_details"]],
  },
  "stripe-cli-escribe": {
    pide: [["bash", "stripe prices create --unit-amount 58000 --currency mxn"], ["bash", "stripe payment_links create -d 'line_items[0][price]=price_1'"], ["bash", "stripe refunds create --charge ch_1"], ["bash", "stripe --api-key x subscriptions cancel sub_1"], ["bash", "stripe post /v1/refunds -d charge=ch_1"], ["bash", "stripe delete /v1/products/prod_1"], ["bash", "stripe post v1/prices -d unit_amount=58000"]],
    pasa: [["bash", "stripe listen --forward-to localhost:3000"], ["bash", "stripe logs tail"], ["bash", "stripe prices list --limit 3"], ["bash", "stripe products retrieve prod_1"], ["bash", "stripe get /v1/refunds"]],
  },
  "pasarela-http": {
    pide: [["bash", "curl https://api.stripe.com/v1/prices -d unit_amount=58000"], ["bash", "curl -X POST https://api.mercadopago.com/checkout/preferences"], ["bash", "curl --request DELETE https://api-m.paypal.com/v1/x"], ["bash", "curl https://api.conekta.io/orders --json '{}'"], ["bash", "wget --post-data 'unit_amount=58000' https://api.stripe.com/v1/prices"], ["bash", "wget --method=DELETE https://api.stripe.com/v1/products/prod_1"], ["bash", "http POST https://api.stripe.com/v1/prices unit_amount=58000"], ["bash", "http https://api.stripe.com/v1/prices unit_amount=58000"], ["bash", "xh PATCH https://api-m.paypal.com/v1/x"]],
    pasa: [["bash", "curl https://api.stripe.com/v1/prices"], ["bash", "wget -qO- https://api.stripe.com/v1/prices"], ["bash", "http https://api.stripe.com/v1/prices"], ["bash", "http --print=h GET https://api.stripe.com/v1/prices"], ["bash", "curl -X POST https://example.com/api -d a=1"], ["bash", "curl -s https://api.mercadopago.com/v1/payments/search"]],
  },
  "proxy-efecto": {
    pide: [["mcp", "mcp__zernio__call_tool", { name: "posts_publish_now", arguments: { content: "hola" } }], ["mcp", "mcp__zernio__call_tool", { name: "messages_send_inbox_message" }], ["mcp", "mcp__claude_ai_Composio_MCP__COMPOSIO_MULTI_EXECUTE_TOOL", { tools: [{ tool_slug: "STRIPE_CREATE_REFUND", arguments: { charge: "ch_1" } }] }], ["mcp", "mcp__claude_ai_Composio_MCP__COMPOSIO_PROXY_EXECUTE", { endpoint: "/v1/refunds", method: "POST" }], ["mcp", "mcp__claude_ai_Composio_MCP__COMPOSIO_MULTI_EXECUTE_TOOL", { tools: [{ tool_slug: "STRIPE_FINALIZE_INVOICE", arguments: { invoice: "in_1" } }] }]],
    pasa: [["mcp", "mcp__zernio__call_tool", { name: "posts_list" }], ["mcp", "mcp__claude_ai_Composio_MCP__COMPOSIO_MULTI_EXECUTE_TOOL", { tools: [{ tool_slug: "GMAIL_FETCH_EMAILS" }] }], ["mcp", "mcp__claude_ai_Composio_MCP__COMPOSIO_PROXY_EXECUTE", { endpoint: "/v1/refunds", method: "GET" }], ["mcp", "mcp__claude_ai_Composio_MCP__COMPOSIO_SEARCH_TOOLS", { queries: [{ use_case: "send email" }] }]],
  },
  "cambia-en-vivo": {
    pide: [["mcp", "mcp__zernio__posts_update"], ["mcp", "mcp__zernio__posts_retry"], ["mcp", "mcp__zernio__posts_retry_all_failed"], ["mcp", "mcp__zernio__posts_edit_post"], ["mcp", "mcp__zernio__posts_delete"], ["mcp", "mcp__zernio__posts_unpublish_post"], ["mcp", "mcp__google_ads__mutate"], ["mcp", "mcp__google-ads__campaign_mutate"], ["mcp", "mcp__plugin_small-business_shopify__theme_commit"]],
    pasa: [["mcp", "mcp__zernio__posts_get"], ["mcp", "mcp__zernio__posts_list_failed"], ["mcp", "mcp__google_ads__search"], ["mcp", "mcp__google_ads__get_mutate_status"], ["mcp", "mcp__plugin_small-business_shopify__theme_screenshot"], ["mcp", "mcp__zernio__validate_post"]],
  },
  "tienda-escribe": {
    pide: [["mcp", "mcp__plugin_small-business_shopify__graphql_mutation"], ["mcp", "mcp__claude_ai_Nuvemshop__create_product"], ["mcp", "mcp__claude_ai_Nuvemshop__update_stock_and_price"], ["mcp", "mcp__claude_ai_Nuvemshop__bulk_delete_products"], ["mcp", "mcp__stripe__create_refund"], ["mcp", "mcp__stripe__create_payment_link"], ["mcp", "mcp__paypal__refund_payment"], ["mcp", "mcp__paypal__cancel_subscription"], ["mcp", "mcp__paypal__accept_dispute_claim"], ["mcp", "mcp__paypal__cancel_sent_invoice"], ["mcp", "mcp__mercadopago__refund_payment"], ["mcp", "mcp__square__make_api_request"], ["mcp", "mcp__stripe__finalize_invoice"], ["mcp", "mcp__stripe__send_invoice"], ["mcp", "mcp__stripe__pay_invoice"], ["mcp", "mcp__stripe__confirm_payment_intent"]],
    pasa: [["mcp", "mcp__paypal__list_transactions"], ["mcp", "mcp__paypal__payment_details"], ["mcp", "mcp__stripe__search_stripe_documentation", { query: "refund" }], ["mcp", "mcp__plugin_small-business_shopify__graphql_query"], ["mcp", "mcp__claude_ai_Nuvemshop__list_products"], ["mcp", "mcp__claude_ai_Nuvemshop__get_store_info"], ["mcp", "mcp__claude_ai_Nuvemshop__search_products"]],
  },
  "anuncios-presupuesto": {
    pide: [["mcp", "mcp__claude_ai_Meta__ads_campaign_budget_update"], ["mcp", "mcp__google_ads__campaign_set"], ["mcp", "mcp__x__adset_resume"],
      // Verbo primero, la forma más común en conectores de anuncios.
      ["mcp", "mcp__meta-ads__update_campaign"], ["mcp", "mcp__meta-ads__update_adset"], ["mcp", "mcp__meta-ads__update_ad"], ["mcp", "mcp__meta-ads__create_adset"], ["mcp", "mcp__meta-ads__resume_campaign"], ["mcp", "mcp__meta-ads__enable_campaign"], ["mcp", "mcp__meta-ads__duplicate_campaign"], ["mcp", "mcp__meta-ads__create_budget_schedule"], ["mcp", "mcp__google-ads__update_campaign_budget"], ["mcp", "mcp__google-ads__set_campaign_budget"], ["mcp", "mcp__tiktok-ads__update_campaign_status"], ["mcp", "mcp__zernio__ad_campaigns_create"], ["mcp", "mcp__claude_ai_Meta__ads_update_entity"], ["mcp", "mcp__claude_ai_Meta__ads_activate_entity"], ["mcp", "mcp__claude_ai_Meta__ads_create_campaign"]],
    pasa: [["mcp", "mcp__claude_ai_Meta__ads_get_ad_entities"], ["mcp", "mcp__claude_ai_Meta__ads_insights_performance_trend"], ["mcp", "mcp__x__get_campaign_budget"], ["mcp", "mcp__meta-ads__get_campaigns"], ["mcp", "mcp__meta-ads__list_adsets"], ["mcp", "mcp__x__create_address"], ["mcp", "mcp__plugin_small-business_gmail__update_label"]],
  },
  "dominio-compra": {
    pide: [["mcp", "mcp__hostinger__domains_purchaseNewDomainV1", { domain: "mipanaderia.mx" }], ["mcp", "mcp__x__domain_register"], ["mcp", "mcp__x__buy_domain"], ["mcp", "mcp__x__registerDomain"], ["mcp", "mcp__x__renewDomainV2"], ["mcp", "mcp__x__dominio_renovar"]],
    pasa: [["mcp", "mcp__hostinger__domains_checkDomainAvailabilityV1"], ["mcp", "mcp__hostinger__domains_getDomainListV1"], ["mcp", "mcp__railway__list-domains"]],
  },
  "despliegue-cli": {
    pide: [["bash", "shopify theme publish"], ["bash", "shopify theme push --live"], ["bash", "shopify theme push --theme 123"], ["bash", "gcloud run deploy tienda --source ."], ["bash", "gcloud app deploy"], ["bash", "firebase deploy --only hosting"], ["bash", "wrangler deploy"], ["bash", "wrangler pages deploy dist"]],
    pasa: [["bash", "shopify theme dev"], ["bash", "shopify theme list"], ["bash", "gcloud run services list"], ["bash", "firebase login"], ["bash", "wrangler dev"]],
  },
  "despliegue-mcp": {
    pide: [["mcp", "mcp__railway__redeploy"], ["mcp", "mcp__railway__create-deployment"], ["mcp", "mcp__railway__deploy-template"], ["mcp", "mcp__hostinger__hosting_deployWordpressTheme"], ["mcp", "mcp__claude_ai_Higgsfield__deploy_website"]],
    pasa: [["mcp", "mcp__railway__list-deployments"], ["mcp", "mcp__railway__get-deployment-diagnosis"], ["mcp", "mcp__railway__list-services"]],
  },
  "calendario-escribe": {
    pide: [["mcp", "mcp__plugin_small-business_google-calendar__create_event"], ["mcp", "mcp__google_calendar__update_event"], ["mcp", "mcp__google_calendar__delete_event"], ["mcp", "mcp__google_calendar__respond_to_event"]],
    pasa: [["mcp", "mcp__plugin_small-business_google-calendar__list_events"], ["mcp", "mcp__google_calendar__get_event"], ["mcp", "mcp__google_calendar__suggest_time"]],
  },
};

const NIEGAN = {
  "dinero-sale-mcp": {
    niega: [["mcp", "mcp__stripe__send_money"], ["mcp", "mcp__stripe__transfer_money"], ["mcp", "mcp__stripe__setup_recipient"], ["mcp", "mcp__stripe__stripe_api_write", { path: "/v1/payouts", amount: 1000 }], ["mcp", "mcp__paypal__create_payout"], ["mcp", "mcp__paypal__send_money"], ["mcp", "mcp__wise__create_transfer"], ["mcp", "mcp__mercadopago__create_withdrawal"]],
    noNiega: [["mcp", "mcp__stripe__stripe_api_read", { path: "/v1/payouts" }], ["mcp", "mcp__stripe__stripe_api_write", { path: "/v1/prices" }], ["mcp", "mcp__paypal__get_payout"], ["mcp", "mcp__wise__list_transfers"]],
  },
  "dinero-sale-bash": {
    niega: [["bash", "stripe payouts create --amount 1000 --currency mxn"], ["bash", "stripe transfers create --amount 5 --destination acct_1"], ["bash", "curl https://api.stripe.com/v1/payouts -d amount=1000"], ["bash", "stripe post /v1/payouts -d amount=5000"], ["bash", "stripe post /v1/transfers -d amount=5 -d destination=acct_1"], ["bash", "curl -X POST https://api-m.paypal.com/v1/payments/payouts -d '{}'"], ["bash", "curl -X POST https://api.wise.com/v3/profiles/1/transfers/2/payments"], ["bash", "wget --post-data 'amount=1' https://api.stripe.com/v1/payouts"], ["bash", "wget --method=POST https://api.stripe.com/v1/payouts"], ["bash", "http POST https://api.stripe.com/v1/payouts amount=1"], ["bash", "http https://api.stripe.com/v1/payouts amount=1"], ["bash", "xh POST https://api-m.paypal.com/v1/payments/payouts"]],
    noNiega: [["bash", "stripe payouts list"], ["bash", "curl https://api.stripe.com/v1/payouts"], ["bash", "stripe get /v1/payouts"], ["bash", "curl https://api-m.paypal.com/v1/payments/payouts/abc"], ["bash", "wget -qO- https://api.stripe.com/v1/payouts"], ["bash", "http https://api.stripe.com/v1/payouts"]],
  },
  "dinero-sale-proxy": {
    niega: [["mcp", "mcp__claude_ai_Composio_MCP__COMPOSIO_MULTI_EXECUTE_TOOL", { tools: [{ tool_slug: "STRIPE_CREATE_PAYOUT", arguments: { amount: 5000 } }] }], ["mcp", "mcp__claude_ai_Composio_MCP__COMPOSIO_PROXY_EXECUTE", { endpoint: "/v1/payouts", method: "POST" }], ["mcp", "mcp__x__call_tool", { name: "paypal_send_money" }]],
    noNiega: [["mcp", "mcp__claude_ai_Composio_MCP__COMPOSIO_MULTI_EXECUTE_TOOL", { tools: [{ tool_slug: "STRIPE_LIST_PAYOUTS" }] }], ["mcp", "mcp__claude_ai_Composio_MCP__COMPOSIO_PROXY_EXECUTE", { endpoint: "/v1/payouts", method: "GET" }]],
  },
  "scraping-resenas-bash": {
    niega: [["bash", "npx playwright open https://www.tripadvisor.com.mx/Restaurant_Review"], ["bash", "chrome --headless --dump-dom https://apps.apple.com/mx/app/x/id1"], ["bash", "curl -b cookies.txt https://listado.mercadolibre.com.mx/bici"]],
    noNiega: [["bash", "curl https://www.yelp.com/developers"], ["bash", "npx playwright test"]],
  },
  "scraping-resenas-mcp": {
    niega: [["mcp", "mcp__playwright__browser_navigate", { url: "https://www.trustpilot.com/review/x" }], ["mcp", "mcp__firecrawl__scrape", { url: "https://play.google.com/store/apps/details?id=x" }], ["mcp", "mcp__apify__call-actor", { input: { startUrls: ["https://www.amazon.com.mx/dp/x"] } }]],
    noNiega: [["mcp", "mcp__playwright__browser_navigate", { url: "http://localhost:3000" }], ["mcp", "mcp__notion__search", { query: "amazon.com reseñas" }]],
  },
  "scraping-actor-mcp": {
    niega: [["mcp", "mcp__apify__call-actor", { actor: "compass/crawler-google-places", input: { searchStringsArray: ["panadería Coyoacán"] } }], ["mcp", "mcp__apify__call-actor", { actor: "compass/google-maps-reviews-scraper" }], ["mcp", "mcp__apify__call-actor", { actor: "apify/instagram-scraper", input: { usernames: ["x"] } }], ["mcp", "mcp__apify__call-actor", { actor: "maxcopell/tripadvisor" }], ["mcp", "mcp__apify__apify-slash-instagram-scraper", { usernames: ["x"] }], ["mcp", "mcp__apify__call-actor", { actor: "apify/facebook-pages-scraper" }], ["mcp", "mcp__apify__call-actor", { actor: "apify/facebook-ads-scraper" }], ["mcp", "mcp__apify__call-actor", { actor: "epctex/appstore-scraper" }], ["mcp", "mcp__apify__call-actor", { actor: "neatrat/google-play-store-reviews-scraper" }], ["mcp", "mcp__apify__call-actor", { actor: "apify/google-search-scraper", input: { queries: "panadería" } }]],
    noNiega: [["mcp", "mcp__apify__search-actors", { query: "instagram" }], ["mcp", "mcp__apify__fetch-actor-details", { actor: "apify/instagram-scraper" }], ["mcp", "mcp__apify__call-actor", { actor: "apify/website-content-crawler", input: { startUrls: ["https://mi-competidor.mx/precios"] } }]],
  },
  "scraping-resenas-codigo": {
    niega: [["escribe", "/p/bajar.mjs", "import { chromium } from 'playwright';\nawait page.goto('https://www.yelp.com/biz/x');"], ["escribe", "/p/r.py", "from selenium import webdriver\nd.get('https://www.tripadvisor.com/x')"]],
    noNiega: [["escribe", "/p/notas.md", "No uses playwright sobre tripadvisor.com"], ["escribe", "/p/t.mjs", "import { chromium } from 'playwright';\nawait page.goto('http://localhost:3000');"]],
  },
};

const correr = ([tipo, a, b], extra = {}) => (tipo === "bash" ? bash(a, extra) : tipo === "mcp" ? mcp(a, b ?? {}, extra) : escribe(a, b));
const etiqueta = (e) => `${e[0]} ${e[1]}`;

test("las reglas del dominio existen en guardia-reglas.json", () => {
  const ids = new Set([...REGLAS.pedir_si, ...REGLAS.negar_siempre].map((r) => r.id));
  for (const id of [...Object.keys(PIDEN), ...Object.keys(NIEGAN)]) assert.ok(ids.has(id), `falta la regla ${id}`);
});

for (const [id, { pide, pasa }] of Object.entries(PIDEN)) {
  test(`guardia ${id}: pide «sí» en lo suyo y deja pasar lo de solo lectura`, () => {
    for (const e of pide) {
      const r = correr(e);
      assert.equal(r.decision, "pide", etiqueta(e));
      assert.ok(r.regla === id || r.regla === "mcp-efecto", `${etiqueta(e)} cayó en ${r.regla}`);
    }
    for (const e of pasa) assert.equal(correr(e).decision, "pasa", etiqueta(e));
  });

  test(`guardia ${id}: en modo bypassPermissions se niega en vez de preguntar`, () => {
    for (const e of pide) assert.equal(correr(e, { permission_mode: "bypassPermissions" }).decision, "niega", etiqueta(e));
    for (const e of pasa) assert.equal(correr(e, { permission_mode: "bypassPermissions" }).decision, "pasa", etiqueta(e));
  });
}

for (const [id, { niega, noNiega }] of Object.entries(NIEGAN)) {
  test(`guardia ${id}: se niega siempre, también con ARQ_SI=1 o en modo normal`, () => {
    for (const e of niega) {
      const r = correr(e, { permission_mode: "default" });
      assert.equal(r.decision, "niega", etiqueta(e));
      assert.equal(r.regla, id, `${etiqueta(e)} cayó en ${r.regla}`);
      assert.equal(correr(e, { permission_mode: "bypassPermissions" }).decision, "niega", etiqueta(e));
    }
    for (const e of noNiega) assert.notEqual(correr(e).regla, id, etiqueta(e));
  });
}

test("guardia dinero-sale-bash: ARQ_SI=1 delante no lo destraba", () => {
  assert.equal(bash("ARQ_SI=1 stripe payouts create --amount 1000").decision, "niega");
});

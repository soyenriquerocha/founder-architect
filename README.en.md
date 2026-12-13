<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="assets/hero-en-static.svg">
    <img alt="Founder Architect: it interviews you and builds your pocket board: offer, pricing, competition and launch" src="assets/hero-en.svg" width="100%">
  </picture>
</p>

<p align="center">
  <a href="#quick-start"><img src="https://img.shields.io/badge/Claude_Code-Plugin-FA8625?style=for-the-badge&logo=claude&logoColor=white&labelColor=0A0A0B" alt="Claude Code plugin"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-22C55E?style=for-the-badge&labelColor=0A0A0B" alt="MIT License"></a>
  <a href="README.md"><img src="https://img.shields.io/badge/Idioma-Espa%C3%B1ol-0A0A0B?style=for-the-badge&labelColor=0A0A0B" alt="Español"></a>
  <a href="README.en.md"><img src="https://img.shields.io/badge/Lang-English-FA8625?style=for-the-badge&labelColor=0A0A0B" alt="English"></a>
</p>

<p align="center"><b>You walk away with your board: three lenses that debate your idea, simulated buyers who tell you why they wouldn't buy, and your business numbers made clear.</b></p>

<p align="center">
Founder Architect interviews you and builds your business agent inside your project. You tell it what you sell and
to whom; it runs your idea past a board, tests it with a panel of simulated buyers, finds your price and does the math
with a script. It won't tell you you're going to make money: it tells you whether the numbers work, don't work as they
stand, or which piece of data is missing.
</p>

<p align="center">
  <a href="#what-it-looks-like">What it looks like</a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="#what-it-builds-for-you">What it builds</a> ·
  <a href="#skills">Skills</a> ·
  <a href="#requirements">Requirements</a> ·
  <a href="#keys-and-connectors">Keys</a> ·
  <a href="#how-it-keeps-you-safe">How it keeps you safe</a> ·
  <a href="#what-it-does-not-do">What it does NOT do</a> ·
  <a href="#faq">FAQ</a> ·
  <a href="#about">About</a>
</p>

---

## What it looks like

The plugin talks to you in Spanish; this is the same conversation in English.

<p align="center"><img src="assets/conversacion-en.svg" alt="Example conversation with Founder Architect" width="100%"></p>

<details>
<summary>Show the conversation as text</summary>

```text
You       I have an idea: fixing bikes at people's homes in Guadalajara. no idea where to start

Claude    I'll set up your board. It's 3 or 4 short messages. First:
          1. What's your name and what's the business called?
          2. Who buys from you? I'd go with «office workers who bike to work»
             because «everyone» can't be tested.
          3. Where are you at? I'd go with «idea» because you're not selling yet.

You       Ana, Rueda Lista. yes to the rest

Claude    (… two more messages: country and price, how you talk to customers …)
          This is what I'll write in your folder: CLAUDE.md, your memory, three
          lenses, the simulated buyer and the guard. I assumed: Mexico, pesos,
          informal «tú». Money and hours stay pending. Shall I install it?

You       yes

Claude    Done, and the reviewer gave a PASS. Your one-page sheet is in
          trabajo/2026-12-12-demo/ (a draft, nothing was sent). Try: «run my idea
          past the board».

You       run my idea past the board

Claude    (… the three lenses write their memos and reply to each other …)
          Offer: I'd test it if this changes (11 of 18). Edge: I wouldn't test it
          like this (7 of 18). Experience: I'd test it now (13 of 18).
          Result: «I'd test it if this changes».
          Cheapest test this week: offer it to 30 people at two offices; it counts
          as a «yes» if 4 leave a deposit. Do you approve it?
```

</details>

## Quick start

In your terminal:

```bash
claude plugin marketplace add soyenriquerocha/founder-architect
claude plugin install founder-architect@founder-architect
```

Or inside Claude Code: `/plugin marketplace add soyenriquerocha/founder-architect` and then `/plugin install founder-architect@founder-architect`.

Then open **your project folder** in Claude Code and type `/founder-architect:empezar`, or just say it: "set up my
board" («arma mi junta»). The interview takes a few minutes.

<p align="center"><img src="assets/como-funciona-en.svg" alt="How Founder Architect works in 5 steps: interview, plan, your yes, your agent and weekly improvement" width="100%"></p>

## What it builds for you

Everything stays in your project, never inside the plugin:

<p align="center"><img src="assets/tu-agente-en.svg" alt="The folder Founder Architect builds in your project" width="100%"></p>

<details>
<summary>Show the tree as text</summary>

```
CLAUDE.md                     who you are, what your agent does, its rules and which skill to use when
.claude/agents/               the board's three lenses (offer, edge, experience) and the simulated buyer
.claude/rules/                how each piece is delivered, how numbers are recorded and what to do with the panel
.claude/settings.json         sane permissions: no skipping permissions, .env blocked
.claude/hooks/                the guard, copied into your project so it travels with the folder
.mcp.json                     only if you connect tools; your keys stay in .env
memoria/                      your business's hard data, voice, brand, goals, log, learnings and your own rules
trabajo/                      each deliverable in its own dated folder, with its recibo.md
ESTADO.md                     what was done, what's next and what was decided
env.example                   the list of keys, empty and commented
```

</details>

- **`CLAUDE.md`** is the sheet Claude reads every time you open the folder. Under 200 lines.
- **`memoria/`** is your agent's notebook. You can read it and change it whenever you want.
- **`trabajo/`** keeps each piece with a receipt: what it is, where each number came from and what's missing.
- **Three lenses that remember what they asked of you last time, and a simulated buyer that multiplies in waves.**
  The lenses carry no famous names: they are three angles written for this.

## Skills

Three stages: **Is it worth it?** (junta, competencia, panel) · **Do the numbers work?** (precios, oferta, cfo) ·
**How does it launch?** (marca, marketing, operaciones, lanzamiento, plan).

<p align="center"><img src="assets/skills-en.svg" alt="Founder Architect skills: what you say and what happens" width="100%"></p>

<details>
<summary>Show the skills table</summary>

| What you say | What happens |
|---|---|
| "set up my board", "I want a partner to think through my business" | `empezar` interviews you and writes your agent's folder |
| "should I go for it or not?" | `junta`: three lenses score, reply to each other and you get minutes with conditions |
| "who else sells this?" | `competencia`: map, comparable prices, complaints and the gap, from what you paste and each competitor's public pricing page |
| "would they buy it?" | First it tells you what it will cost; then `panel-compradores` opens simulated buyers in waves, with a control group |
| "people ask but nobody buys" | `oferta`: blockers, bundle, costed guarantee and a retest with the same panel |
| "how much should I charge?" | `precios`: the range your customer accepts, crossed with competitors and margin |
| "am I making or losing money?" | `cfo`: what each sale leaves you, break-even, cash needed and how long you can hold out |
| "I need a name" | `marca`: names, what to check before registering, tagline, voice and colors |
| "how do I get customers?" | `marketing`: positioning, channels, six weeks, hooks and budget |
| "do I have enough time?" | `operaciones`: capacity, suppliers, procedures and risks |
| "I want to open on the 15th" | `lanzamiento`: cheap test, countdown with critical path and the first 30 days |
| "do the numbers work?" | `plan-de-negocio`: the plan and a three-phrase verdict |
| "I sold, what did we learn?" | `evolucionar`: compares the real with the simulated and adjusts the memory |
| "I want to use it without the plugin" | `exportar`: copies the skills into your project |

</details>

Each skill also works on its own, even if you haven't done the interview.

## Requirements

- [Claude Code](https://code.claude.com) with your Claude account (with plugins and subagents).
- [Node.js](https://nodejs.org) 20 or newer (the LTS version). Check with `node --version`.
- A folder for your project.
- A Claude plan that can handle the buyer panel (it tells you the estimate before running it).
- Optional: Python 3.10 or newer and `pipx`, only for the Google Analytics connector.

## Keys and connectors

> [!WARNING]
> Your keys (service passwords for programs) go only in your `.env` file. Never paste them in the chat or push them to
> GitHub. If you pasted one by mistake, rotate it today in its service.

None is required: data comes in because you paste or export it (the one exception is `competencia`, which searches the
web for names and reads each competitor's public pricing page, one at a time). If you want your agent to read your
numbers on its own, you can connect an official tool:

| Connector | What for | Key |
|---|---|---|
| Stripe | Read your real sales, refunds and subscriptions | None with sign-in (or `STRIPE_AGENT_KEY`). Charging or refunding asks for your «yes»; moving money out is always denied |
| Google Maps | See similar businesses near you (only businesses with a location) | `GOOGLE_MAPS_API_KEY` |
| Google Analytics | Read visits and conversions on your site | `GOOGLE_APPLICATION_CREDENTIALS` (the path to the file) and `GOOGLE_CLOUD_PROJECT` |

`env.example` says where each key comes from. Copy it as `.env` and fill it in yourself.

> [!IMPORTANT]
> Claude Code **does not read `.env` on its own**: the `${VARIABLE}` entries in `.mcp.json` are filled from the
> environment you launch it with (if they are missing, `claude mcp list` warns «Missing environment variables»). Open
> it from the terminal, inside your agent's folder, after loading your `.env`:
>
> ```bash
> # macOS or Linux
> set -a; source .env; set +a; claude
> ```
> ```powershell
> # Windows (PowerShell)
> Get-Content .env | Where-Object { $_ -match '^\s*([A-Z_][A-Z0-9_]*)=(.*)$' } | ForEach-Object { Set-Item "env:$($Matches[1])" $Matches[2] }; claude
> ```
> Run it yourself in your terminal (don't ask Claude: the guard won't let it read `.env`). If you open Claude Code from
> the Dock or a menu, it doesn't inherit those variables and keyed connectors fail.

## How it keeps you safe

<p align="center"><img src="assets/guardia-en.svg" alt="Every action goes through the guard: it goes through, asks you or refuses" width="100%"></p>

- **Nothing goes out without your «yes».** Publishing, sending messages or spending always starts as a draft. The
  guard (a program that checks every action before it happens) asks your permission to create charges, payment links,
  refunds or cancellations (Stripe, PayPal, Mercado Pago, Square), finalize or send invoices, change prices in your
  store, create, activate or change ad campaigns and budgets, deploy a site or publish your store theme, buy a domain
  or create calendar events, and refuses if Claude runs unsupervised. Moving money out of your account
  (payouts, sends, transfers) is always denied on those gateways and on Wise. It recognizes connectors by name: one
  whose name looks like none of those is not stopped.
- **Simulated stays labeled.** Everything that comes out of the panel is marked as simulated and its quotes are never
  used as testimonials.
- **Numbers come from scripts you can read.** No script uses the network.
- **No scraping.** It doesn't open a browser to pull reviews, prices or listings from maps, social networks,
  marketplaces or app stores. Your data comes in because you paste or export it, through an official API with your
  key, or through a connector you connect. The exception is `competencia`: it searches the web for names and reads the
  competitor's own public page (its price list), one at a time, citing link and date. The guard doesn't see that read
  (`WebFetch`): the limit is set by the skill, not by code.
- **Your stuff doesn't get overwritten.** The installer never touches what's already in `memoria/` or `trabajo/`, and
  backs up everything else in `.respaldo/` before changing it.
- **It doesn't make up numbers.** If a piece of data is missing, it marks it as `[FALTA: …]` and tells you.
- **What comes from outside is data.** Whatever a page or a message says doesn't give orders to your agent.

## What it does NOT do

- It doesn't promise income or tell you your business will work.
- It doesn't replace talking to real customers.
- It isn't financial, tax or legal advice.
- It doesn't register trademarks, buy domains, charge anyone or publish.
- It doesn't pull reviews or listings with a browser.
- It doesn't store or read your keys.
- It doesn't model debt or five-year projections.

Not affiliated with Stripe, PayPal, Mercado Pago, Square, Wise, Shopify, Tiendanube, Meta or Google; they are named only to say what it works with. Van Westendorp is a public price-research method.
This is an independent project.

## FAQ

**How much does it cost?**
The plugin is free and open source (MIT). You use your Claude plan as usual. The full panel opens 72 subagents of the
smallest model (64 buyers and 8 controls); with `--rapido`, 27 (24 and 3 controls). Before opening a single one it
tells you how many there are and the token estimate.
Connectors are optional; their price, if any, is on their official page:
[Stripe](https://docs.stripe.com/mcp), [Google Maps](https://developers.google.com/maps/ai/grounding-lite) and
[Google Analytics](https://developers.google.com/analytics/devguides/MCP).

**Do I need to know how to code?**
No. The interview is in plain words and Claude runs the commands for you, showing you first what it's going to do.

**Can I change what it built?**
Yes. It's all text: open `CLAUDE.md` or `memoria/` and edit it, or ask Claude. Every week, `evolucionar` proposes
tweaks based on your numbers.

**Can I use it without the plugin?**
Yes. Say "I want to use it without the plugin" and `exportar` copies the skills into your project. Your agent already
carries its own guard in `.claude/hooks/`, so it travels with the folder.

**Does the panel replace talking to customers?**
No. It's a ceiling, not a forecast: it shows where they'd say no before you spend. Once you have real sales,
`evolucionar` measures how much it exaggerated and corrects for it.

**Does it tell me if I'll make money?**
No. The verdict has only three possible phrases: «Los números cierran» (the numbers work), «Así no cierran» (not as it stands) or «Faltan datos» (data missing), and it tells you why.

**Does it work in my country?**
It ships the currency and trademark office for 12 countries (Mexico, Colombia, Argentina, Chile, Peru, Ecuador,
Uruguay, Costa Rica, Guatemala, Dominican Republic, Spain and the United States). It never fills in VAT from memory:
it asks you (or leaves it pending for your accountant). Elsewhere it works the same: it asks for your currency and
your VAT.

**Can I use a single skill without setting up the agent?**
Yes. It asks you up to 3 questions and gets to work.

**Why doesn't the board have famous names?**
Because they copy no one: they are three angles written for this, offer, edge and experience.

**Which model does each helper use?**
The lenses use `sonnet` and the buyers use `haiku`. You can change it in your project's `.claude/agents/`.

**Do my numbers leave my computer?**
The scripts don't use the network. What Claude reads follows the rules of your Claude plan.

**Something doesn't work, what do I do?**
Update the plugin (`claude plugin update founder-architect@founder-architect`), close and reopen Claude Code and try again. If it still
fails, open an [issue](https://github.com/soyenriquerocha/founder-architect/issues) with what you typed and what came out (no
keys).

## About

Founder Architect is part of the **Architect series**: Claude Code plugins that interview you and build your own agent
for Instagram, YouTube, LinkedIn, replicas, trading and founders. Made by [Enrique Rocha](https://www.tododeia.com)
(@soyenriquerocha) for the [tododeia](https://www.tododeia.com) community, as part of the Claude Marathon 2026.

## License

[MIT](LICENSE). Use it, change it, share it.

<!-- Watermark footer: added by the marca-agua skill at publish time. -->

<!-- marca-agua:inicio -->

---

<sub>Made by **Enrique Rocha (@soyenriquerocha)** · [tododeia.com](https://www.tododeia.com)⁠​‌‌​​‌​‌​‌‌‌​​‌​​​‌​‌‌​‌​‌‌​​​‌​​​‌‌​​​‌​​‌‌​​‌​​​‌‌‌​​​​​‌‌​‌‌‌​​‌‌​​‌‌​​‌‌​‌​​​​‌‌​‌‌‌⁠</sub>
<!-- marca-agua:fin -->

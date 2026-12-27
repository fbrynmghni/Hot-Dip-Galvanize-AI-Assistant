**English** · [Bahasa Indonesia](README.id.md)

![GalvaAI home page: pixel art of a crane dipping steel beams into a zinc kettle](docs/images/home.png)

# GalvaAI: an AI assistant for hot-dip galvanizing

**Ask a question about zinc coating on steel. Tested code works out the numbers, the AI explains them, and you can check the sources.**

**[Try it live](https://galva-ai.onrender.com)**. It answers in Indonesian. It runs on a free server that sleeps when nobody uses it, so the first page can take about a minute and an answer can take up to 30 seconds.

I'm Febryan, a QA/QC engineer with 5+ years in hot-dip galvanizing. I built this to combine what I know from quality work with AI engineering.

## The problem

Bridges, towers and fences are often dipped in molten zinc (about 450 °C) so they don't rust. This is called hot-dip galvanizing. Afterwards, an inspector measures the zinc layer and decides whether it is thick enough.

That decision is easy to get wrong, because **the same measurement can pass under one standard and fail under another**. Take steel 10 mm thick with an average coating of 90 µm (0.09 mm):

| Rule used | Minimum average | Result |
|---|---|---|
| ISO 1461 | 85 µm | ✅ Pass |
| ASTM A123, steel plate | 75 µm | ✅ Pass |
| ASTM A123, structural beam | 100 µm | ❌ Fail |

Use the wrong row and good steel gets rejected, or bad steel gets shipped.

A normal chatbot makes this worse. It can give a wrong number that sounds right.

## The solution

GalvaAI splits the work: **code calculates, AI explains.**

![Chat answering whether a 90 micron coating passes ISO 1461, with its sources](docs/images/chat.png)

*A real answer from the live site, shown in the current design. In English: "Yes, 90 µm meets ISO 1461. For 10 mm steel the minimum is 70 µm at any one spot and 85 µm on average. The standard table used here has not been officially verified."*

| Feature | What it does |
|---|---|
| **Chat** | Answers questions in plain language and lists its sources |
| **Calculators** | Checks coating thickness against three standards, estimates how long a coating lasts, and flags steel that reacts strongly with zinc |
| **Knowledge hub** | 10 short articles and a glossary, with links to the American and Australian galvanizing associations (AGA and GAA) |

## How it works

```mermaid
flowchart TD
    U[You ask a question] --> API[Server checks the request<br/>and limits how often you can ask]
    API --> S[Search: finds matching passages<br/>in the knowledge hub]
    S --> AI[AI model reads the question<br/>and the passages]
    AI -->|needs a number| C[Calculators: tested code]
    T[(Standards tables<br/>JSON files)] --> C
    C -->|exact result| AI
    AI --> R[Answer with sources]
```

1. **Search.** The server looks for passages that match the question. This pattern is called RAG (retrieval-augmented generation): the AI reads first, then answers.
2. **Calculate.** If the question needs a number, the AI asks a calculator to run. This is called tool calling. The AI is told never to work out the number itself.
3. **Explain.** The AI turns the result into a short answer. The page lists the sources below it.

## Tech stack

| Part | Technology | Why |
|---|---|---|
| Website and server | Next.js 15, React 19, TypeScript | Pages and API live in one app, so there is one thing to deploy |
| Design | Tailwind CSS, own pixel art theme | Same look as my other projects |
| AI model | `gpt-oss-120b` on Groq | Free to start, supports tool calling, and follows the OpenAI format, so the provider can be changed in settings |
| Search | BM25 (keyword search), written in TypeScript | Groq has no embedding model. Meaning-based search is built too, but switched off |
| Input checks | Zod | Rejects bad input before it reaches a calculator |
| Data pipeline | Python | Collects and splits web articles. Built and tested, but not yet run on the real sites |
| Testing | Vitest, pytest | 150 tests for the web app, 37 for the pipeline |
| Hosting | Render | Every push to `main` is deployed automatically |

## What this project shows

| Skill | Where to look |
|---|---|
| Making AI safer to use for technical numbers | [`orchestrator.ts`](apps/web/lib/llm/orchestrator.ts) runs the search, the AI and the calculators in order |
| Turning industry standards into tested code | [`coating-thickness/`](apps/web/lib/tools/coating-thickness) and its [boundary tests](apps/web/tests/coating-thickness.test.ts) |
| Building search for AI (RAG) | [`retrieve.ts`](apps/web/lib/rag/retrieve.ts) |
| Checking AI answers in a systematic way | [123 test questions](eval/golden-set.ts) and a [scoring script](apps/web/scripts/run-eval.tsx) |
| Preparing an app for public use | [Rate limiting](apps/web/lib/rate-limit.ts) and [deployment setup](render.yaml) |

### Decisions I can explain

- **The AI is not allowed to calculate.** This costs an extra call to the model, but the number comes from code that can be tested.
- **A gap in a table stays a gap.** If a standard doesn't cover a case, the calculator says "not defined" instead of guessing from the nearest row.
- **Standards are never mixed.** ISO 1461 and AS/NZS 4680 look almost the same but treat 1.5 mm steel differently, so each has its own file.
- **I changed AI provider to keep it free.** Moving from OpenAI to Groq meant giving up meaning-based search for now.

## How it was tested

- **Calculators:** automated tests cover the exact thickness where a rule changes, because that is where mistakes happen.
- **AI answers:** the project has 123 questions with expected results. **The current model has not been scored on them yet.** The first run, on the previous model, stopped at question 81 when the API credit ran out. It also showed that the scoring script was counting unanswered questions as passed. I fixed the script and don't quote those scores. The [evaluation notes](eval/README.md) have the details.

## Limitations

- **Do not use this to accept or reject real products.** The standard values come from public web pages, not from the paid official documents, so they are marked "unverified" in every result.
- The knowledge base is small: 10 articles summarised from AGA and GAA pages.
- Keyword search can miss a question that uses different words from the articles.
- The free AI plan has a daily limit. When it runs out, the chat shows an error, but the calculators and articles still work.
- Questions are sent to Groq, an outside company. Don't enter confidential data.

**Next:** score the current model on all 123 questions, then turn meaning-based search back on and compare the two.

## Run it yourself

You need Node.js 24 and a free [Groq API key](https://console.groq.com/keys).

```bash
git clone https://github.com/fbrynmghni/Hot-Dip-Galvanize-AI-Assistant.git
cd Hot-Dip-Galvanize-AI-Assistant
npm install
cp .env.example .env
ln -s ../../.env apps/web/.env
```

Set these four values in `.env`:

```
OPENAI_API_KEY=your_groq_key
OPENAI_BASE_URL=https://api.groq.com/openai/v1
OPENAI_MODEL=openai/gpt-oss-120b
RAG_VECTOR_SEARCH=off
```

Then build the search index and start the app:

```bash
npm run index-hub --workspace=apps/web
npm run dev        # http://localhost:3000
npm test           # runs the web app tests
```

<details>
<summary>Folder structure</summary>

```
apps/web/                     Website, API, calculators and search
packages/engineering-config/  Standards tables (JSON)
eval/                         123 test questions and evaluation notes
workers/ingest/               Python pipeline for collecting articles
.claude/skills/               Written rules for the AI coding assistant
docs/                         Original design document and images
```

</details>

## About

Built by **Febryan Mughni**, QA/QC engineer moving into AI engineering. [LinkedIn](https://www.linkedin.com/in/fbrynmghni/) · [GitHub](https://github.com/fbrynmghni) · [My other project, QMS Copilot](https://github.com/fbrynmghni/qms-copilot)

Knowledge comes from the [American Galvanizers Association](https://galvanizeit.org/) and the [Galvanizers Association of Australia](https://gaa.com.au/). This project is not affiliated with either. Code is under the [MIT license](LICENSE).

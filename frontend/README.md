# CUQ Assessment Tool — Frontend

Web interface for the [CUQ Assessment Tool Backend](../cuq_assessment_tool_backend):
researchers create chatbot usability studies, share a link, and analyse Chatbot
Usability Questionnaire (CUQ) results; participants answer the questionnaire
anonymously through that link.

Built with Next.js (App Router), React and TypeScript. Charts use Recharts.
All data comes from the backend REST API; the frontend has no database of its own.

## Design

Split-screen sign-in and sign-up with a night-sky illustration (chat bubbles, a Likert card and a
CUQ score dial) and a rotating card of facts about the questionnaire. The researcher area uses a
left sidebar, KPI cards, study cards with a score ring, and a study page with a gradient header.
The participant flow is a single reading column with a progress rail. Light and dark themes follow
the operating system. Typefaces: Fraunces (headings), Instrument Sans (text), JetBrains Mono (numbers),
loaded from Google Fonts. All illustrations and icons are inline SVG, so there are no image assets.

## Screens

| Route | Who | What it does |
| --- | --- | --- |
| `/login`, `/register` | Researcher | Sign in / create an account (18+) |
| `/studies` | Researcher | List of studies with participants and mean CUQ score |
| `/studies/new` | Researcher | Create a study: objective, task, consent term, simple or comparative design, chatbots from the catalog, language, item randomization, demographics |
| `/studies/[id]` | Researcher | Participant link, results (statistics, comparison with 95% CI, score distribution, per-item contribution, demographics), CSV/JSON export, edit and delete |
| `/profile` | Researcher | Edit profile, change password, delete account |
| `/admin/chatbots` | Administrator | Manage the chatbot catalog |
| `/s/[shareToken]` | Participant | Consent → profile (optional) → for each chatbot in the assigned order: open it, then answer the 16 CUQ items → thank-you |

The researcher area is in Brazilian Portuguese. The participant flow follows
the study's language (English or Brazilian Portuguese); question text and answer
labels come from the backend.

## Run locally

1. Start the backend first (see its README). By default it listens on
   `http://localhost:3000/cuq_assessment_tool_backend`.
2. In this folder:

```bash
npm install
cp .env.example .env.local   # Windows: copy .env.example .env.local
npm run dev
```

3. Open <http://localhost:3001>. The frontend runs on port 3001 because the
   backend uses 3000.

If the backend runs elsewhere, change `NEXT_PUBLIC_API_URL` in `.env.local`
(it must include the `/cuq_assessment_tool_backend` prefix) and restart.

### Making an administrator

New accounts are researchers. To manage the chatbot catalog, set `isAdmin` to
`true` for your user directly in PostgreSQL, for example:

```sql
UPDATE "User" SET "isAdmin" = true WHERE email = 'you@example.com';
```

## Scripts

```bash
npm run dev        # development server on :3001
npm run build      # production build
npm run start      # serve the production build on :3001
npm run typecheck  # TypeScript check
npm test           # unit tests for the CUQ helpers (Node test runner)
```

## Project structure

```text
src/
├── app/
│   ├── layout.tsx              # Root layout, fonts, auth and toast providers
│   ├── globals.css             # Design tokens (light and dark) and all styles
│   ├── login/, register/       # Public auth pages
│   ├── (app)/                  # Researcher area (requires login)
│   │   ├── layout.tsx          # App bar and auth guard
│   │   ├── studies/            # List, new, and study detail ([id])
│   │   ├── profile/
│   │   └── admin/chatbots/
│   └── s/[shareToken]/         # Anonymous participant flow
├── components/                 # StudyForm, ResultsView, Toast, Logo, PublicShell
└── lib/
    ├── api.ts                  # API client: tokens, refresh on 401, all endpoints
    ├── auth.tsx                # Auth context (current user, login, logout)
    ├── types.ts                # Types mirroring the backend DTOs
    ├── i18n.ts                 # Participant text in EN and PT-BR
    └── cuq.ts                  # Score formula, histogram bins, number formatting
tests/cuq.test.ts               # Unit tests, including the official 79.7 example
```

## How it talks to the backend

- Researcher calls send `Authorization: Bearer <jwt>`. Tokens are kept in
  `localStorage`; on a 401 the client calls `POST /session/refresh` once with the
  `refresh-token` header and retries, otherwise it signs the user out.
- The participant link is `/s/<shareToken>`, where the token is the last segment
  of the backend's `sharePath`. The anonymous participant token is kept in
  `sessionStorage`, so a participant who reloads the page resumes where they stopped.
- Scores, counterbalancing, item randomization and statistics are all computed by
  the backend. `src/lib/cuq.ts` only re-implements the score formula for tests.

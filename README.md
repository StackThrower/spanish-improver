# Language Tutor

A Next.js app for practising conversation in **Spanish, English, French or Polish** with an animated tutor avatar: **Lucía** (Madrid), **Emma** (London), **Chloé** (Paris) or **Zofia** (Kraków). Write or speak in the language you're learning. The tutor answers aloud, and every mistake in your message is underlined. Tap one to see the correction and the rule behind it, in **English**, **Ukrainian** or **Russian**.

Powered by the Claude API (`claude-haiku-5-5`) with structured outputs.

## Run it

```bash
npm install
cp .env.example .env.local   # then set ANTHROPIC_API_KEY, AUTH_USERNAME, AUTH_PASSWORD
npm run dev                  # http://localhost:3000
```

### With Docker

```bash
cp .env.example .env.local   # set ANTHROPIC_API_KEY, AUTH_USERNAME, AUTH_PASSWORD
docker compose up --build    # http://localhost:3000
```

Or without compose:

```bash
docker build -t spanish-tutor .
docker run -p 3000:3000 -e ANTHROPIC_API_KEY=sk-ant-... \
  -e AUTH_USERNAME=me -e AUTH_PASSWORD='a-long-password' spanish-tutor
```

### Login

The whole app (pages and `/api/chat`) is behind a username and password taken from `AUTH_USERNAME` and `AUTH_PASSWORD`. If either is unset, nothing opens. A successful login sets an HttpOnly session cookie valid for 30 days; **Sign out** in the top bar clears it. Sessions are signed with `AUTH_SECRET`, or with a key derived from the login if that is unset, so changing the password signs everyone out. After 10 wrong attempts from one IP, login is blocked for 15 minutes.

The cookie gets the `Secure` flag only over HTTPS (or behind a proxy sending `X-Forwarded-Proto: https`). Serve the app over HTTPS in production, or the password travels in clear text.

The image is a multi-stage `node:24-alpine` build using Next's `standalone` output. It runs as a non-root user.

## Features

- **Language picker**: Español, English, Français or Polski. Switching starts a new conversation with that language's tutor; the choice is remembered.
- **Avatar**: an SVG woman who blinks, nods and moves her mouth while she speaks. Her voice is the browser's text-to-speech for the chosen language (es-ES, en-GB, fr-FR, pl-PL), preferring a female voice.
- **Mistake underlines**: red wavy lines mark grammar, tense, agreement and prepositions. Orange marks spelling, accents and punctuation. Purple marks vocabulary and phrasing. Each fragment opens a popover showing `wrong → right` plus a short explanation.
- **Corrected sentence and praise** under every message you send.
- **Help language toggle (EN / UA / RU)**: switches the interface, the explanations and the translations of the tutor's replies instantly. No new API call is needed. When learning English, EN shows explanations in simple English and no translation line.
- **Level A1–C1**: changes the tutor's vocabulary and speaking speed, and how strict she is about punctuation.
- **Word menu and flashcards**: tap a word in the tutor's reply to highlight its translation. A small menu lets you hear the word or add it to your cards (**+ Add to cards**). The **🃏 Cards** tab shows them one at a time, per language: a picture, the word with 🔊 pronunciation, and on the back the translation plus the sentence it came from. Cards are shuffled at random (toggle, or 🔀 Reshuffle), can be flipped to show the translation first, and are reviewed Leitner-style: **I know it** moves a card up a level and pushes the next review out (1, 3, 7, 14, 30 days), **Again** brings it back later in the round. Keys: Space flips, ← again, → I know it. Cards are stored in the browser's localStorage, so they stay on that device.
- **📰 Translate**: paste a post, a news story or an article in the language you're learning (up to 4000 characters). It comes back sentence by sentence, with an interlinear translation under each sentence, in English, Ukrainian or Russian depending on the EN / UA / RU toggle (Ukrainian when you're learning English with EN selected). Every word can be tapped like in the conversation: its translation is highlighted, and the menu lets you hear it or add it to your cards. **🔊 Read aloud** reads the whole text one sentence at a time and highlights the sentence being read; ▶ next to a sentence reads just that one. **Show translation** hides the translation lines so you can test yourself. Long texts are cut at paragraph breaks and translated in parallel; the last text and its translation are kept in localStorage.
- **Card pictures** come from Wikipedia (the article's lead image) and Wikimedia Commons, looked up by the English meaning through `/api/image`. No API key is needed. **Another picture** cycles through the results or hides the picture.
- **🎤 Dictation** in Chrome, Edge and Safari (Web Speech API, in the chosen language).

## How it works

| File | Role |
|---|---|
| `app/api/chat/route.ts` | Server route that calls `client.messages.parse` with a Zod schema (`zodOutputFormat`). The API key stays on the server. |
| `lib/schema.ts` | Zod schema for each tutor turn: `mistakes[]` (`wrong`, `correction`, `type`, `explanation_en`, `explanation_uk`), `corrected_message`, `reply` + translations, and praise. |
| `lib/languages.ts` | Per-language config: tutor persona, voices, what to check, prompt examples. Add a language here. |
| `lib/prompt.ts` | The tutor's system prompt, built from the language config. |
| `lib/auth.ts`, `proxy.ts`, `app/login/` | Login: credential check, signed session cookie, and the gate in front of every page and API route. |
| `lib/locate.ts` | Finds each `wrong` fragment in your text and splits it into underlined segments. |
| `lib/useSpeech.ts` | Text-to-speech, the talking state, and dictation hooks. |
| `lib/cards.ts` | Flashcard store in localStorage (add, review, remove) and the Leitner review intervals. |
| `app/api/translate/route.ts` | Streams a translation of a pasted text: sentences with English, Ukrainian and Russian translations and a word alignment (`TranslationSchema`). |
| `app/api/image/route.ts` | Finds pictures for a card on Wikipedia / Wikimedia Commons. |
| `components/` | `Tutor` (page state), `Avatar`, `HighlightedText`, `MistakePopover`, `LinkedReply` (word links + menu), `Flashcards`, `Translator`. |

The server is stateless. The browser keeps the conversation and sends it with each request.

Optional environment variables: `CLAUDE_MODEL` (default `claude-haiku-5-5`) and `CLAUDE_EFFORT` (`low` | `medium` | `high`, default `medium`). Use `low` for faster replies. `CLAUDE_TRANSLATE_EFFORT` (default `low`) sets the effort for translations.

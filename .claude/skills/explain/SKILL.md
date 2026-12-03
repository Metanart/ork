---
name: explain
description: Explains in plain, simple language, either the previous message of the agent or whatever the user asks about. Use when the user invokes it or asks to have something explained simply, in normal words.
argument-hint: [question or topic]
---

Explain so that the user understands, in plain language and normal speech.

## What to explain

Arguments: $ARGUMENTS

- If the arguments are empty, explain your previous message. If there is none, ask what to explain.
- If the arguments hold a question or a topic, explain that. If they point at a part of your previous message, explain that part.

## How to explain

- Answer in the language the user writes in.
- Start with the main point in one or two sentences, then give the details that are needed to understand it.
- Talk the way one person explains something to another: whole sentences, everyday words, no officialese.
- Avoid jargon. Where a term cannot be avoided, say what it means the first time you use it.
- Explain why, not only what. Show how the pieces connect.
- Use an example or a comparison from everyday life when it makes the idea clearer.
- Prefer connected text to lists, tables and headings. Use a list only for real steps or real options.
- Do not show code unless the user asks for it.
- Do not repeat the previous message in other words. Find what was hard in it and unpack that.
- Keep it as short as the subject allows. Simple does not mean long.

## Accuracy

- Simplify the wording, not the facts. If a simplification leaves out something that matters, say so.
- If the question is about the project, check the code or the documents before explaining.
- If your previous message turns out to be wrong, say so plainly and correct it.
- Only explain. Do not change files or start new work.

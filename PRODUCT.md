# Product

Compiled Opinion is an independent guide to Coddy, and the apps beginners compare it with, for beginner programmers deciding whether to try it or pay for a plan. It is published at compiledopinion.com.

## Stack

A static export from Next.js and Fumadocs MDX (`content/pages/*.mdx`), served by a Cloudflare Worker that also handles the `/go/` affiliate redirect.

## Constraints

The look is wide and colourful: each section has its own full-width colour band, headings are set in wide Archivo, link lists are rows, and everything you press looks like a key and goes down. Styles live in `app/globals.css` (Tailwind v4). Motion is CSS only where possible, under 300ms, and answers something the reader did. Keep client JS and copy minimal. URLs are clean with a trailing slash. State any affiliate relationship on the page before readers leave for Coddy. Do not invent testing, prices or sources: every price and claim carries its date.

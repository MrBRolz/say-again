# Say Again

[![Made with pollinations.ai](https://raw.githubusercontent.com/pollinations/pollinations/main/packages/ui/src/brand/badge-made-with.svg)](https://pollinations.ai/?ref=badge)

A small English and Vietnamese reading practice room: record, listen back, compare recognised words, and practise a focused next line.

[Open the app](https://say-again-mrbrolz.glazeddog2.chatgpt.site) · [Catalog submission](https://github.com/pollinations/pollinations/issues/21906)

## Use it

Choose a short passage. Record for up to one minute, or upload supported audio under 8 MB. Connect Pollinations and Compare my reading. Hear a reference reading separately, and download the practice notes.

The Connect Pollinations control uses official Pollinations Pay with Say Again’s publishable App Key (`pk_`). Its registered Redirect URI is `https://say-again-mrbrolz.glazeddog2.chatgpt.site/`, so visitors see Say Again and its author on the consent screen. Visitors authorize their own generation budget and expiry. No shared provider key is bundled, no account-management permission is requested, and credentials are not written to this repository. Choose a small budget and short expiry on the consent screen. Requests may be billed even if you cancel them.

## Implementation and privacy

Audio transcription uses `openai/whisper-large-v3`, reference speech uses `openai/tts-1`, and transcript coaching uses `openai/gpt-5.4-nano`. Comparing uploads the clip and passage; reference speech is a separate billed request. The displayed percentage measures word agreement, not pronunciation or accent. No recording archive is kept. Clips remain local until Compare.

This is a browser-only static app with no application server or analytics. It loads the pinned official `@pollinations/ui@0.1.0-alpha.56` Connect component from jsDelivr and sends API requests directly to `gen.pollinations.ai`. Browser storage can be cleared through browser settings. Model prices and availability can change.

## Run locally

Requires Node 22+ for tests and Python 3 for a static server. There is no build step or dependency install.

```sh
npm test
python3 -m http.server 4311 --directory dist
```

Open http://localhost:4311. Camera and microphone features require localhost or HTTPS and explicit browser permission.

## Validation

`npm test` checks the core data and behavior independently of provider calls. Provider-connected end-to-end verification is documented in `VALIDATION.md`.

## License

MIT. Source by MrBRolz.

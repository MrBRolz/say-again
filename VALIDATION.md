# Validation

Checked on 11 December 2026.

- 3 Node tests passed (Unicode normalization and word alignment).
- Public HTTPS app connected through Pollinations Pay with a 0.03 USD, one-day, Quest-only grant limited to Nano, Whisper and TTS.
- A reference passage returned playable MP3 audio from the real TTS API.
- Uploaded a previously generated Pollinations sample clip. Whisper correctly returned "Hello, welcome to the Pollinations API Learning Quest, December 10th." The intentionally different target passage produced a 0% word match, with missing/replaced words shown.
- Transcript-based coaching is a separate Nano request; the UI keeps a successful transcription if coaching fails.
- Hardware microphone recording was not tested. The audio-upload, transcription and reference-speech paths were tested with real providers.

Provider availability and pricing can change. Tests do not guarantee future model output quality.

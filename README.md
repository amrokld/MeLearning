# MeLearnig
Practice a Turkish shop conversation offline, save phrases and review with FSRS. This development build stores progress locally. Export from Profile before clearing storage.

Use Node 22.21.0 and run npm ci then npm run dev. For offline testing run npm run build then npm run preview. Tests use npm test and npm run e2e with Chromium and WebKit installed via npx playwright install chromium webkit and preview stopped. See LEDGER.md for coverage and remaining work.

## Turkish audio
The 200 MP3 files are synthetic speech from the original text for this project. They use eSpeak NG Turkish (tr), via espeakng-loader 0.2.4 and lameenc 1.9.0. No engine binaries are shipped. This is a single synthetic voice. The text labels identify turns. Naturalness and pronunciation review are pending. See https://github.com/espeak-ng/espeak-ng/blob/master/docs/languages.md for supported languages.

npm run audit:content verifies each SHA-256 digest and builds the starter files and per-unit packs. Regeneration is optional. After building the content packs, use a separate Python 3.12 environment, install espeakng-loader==0.2.4 and lameenc==1.9.0, run python voice.py and rerun npm run build. The voice manifest associates each exact spoken line with its MP3 digest. Re-rendering can change waveform hashes. Check every new file before publishing. The recorder holds a temporary blob URL and stops its stream on exit. There is no microphone upload endpoint.

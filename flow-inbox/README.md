# Flow Asset Drop Folder (`flow-inbox/`)

Drop your finished Google Flow exports right here using the exact **Asset ID** from `docs/ASSET_MANIFEST.md` as the filename — for example:

- `bofur-pose-waving.png`
- `bofur-pose-happy.png`
- `hub-phonics-sounds.png`
- `memory-card-back.png`
- `play-store-icon.png`

You do **not** need to resize images or convert them to WebP manually! Once your files are in this folder, just tell Antigravity you're done (or run `npm run ingest-assets -- --flip-ready`) and everything will be resized, converted to mobile-efficient WebP/PNG, and wired into the app automatically.

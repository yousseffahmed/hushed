# Secret Lily Garden

Sign in as Shosho or Yuyu and tap the existing **YUSHEF** wordmark five times within three seconds. A short heart and fade transition opens `/secret-garden`. A single tap keeps its previous effect. The URL also works directly for both signed-in accounts. The page is excluded from navigation and uses `noindex, nofollow`.

## Implementation

The bouquet uses original curved petal surfaces, speckles, veins, stems, a bud, and stamens sampled into 3D points and fine line segments. Custom shaders assemble the flowers over about 3.3 seconds, then animate their sway and shimmer. Dragging or moving a pointer gently turns the bouquet, and tapping sends a short ripple. The dedication fades in below the flowers. The message and soundtrack settings live in `src/lib/secretGardenConfig.ts`.

The renderer loads only after authorization. Mobile uses fewer grains, both sizes cap the pixel ratio, and sustained slower rendering lowers resolution and targets 30 FPS. The animation pauses when the document is hidden. Reduced motion draws a still frame. When WebGL initialization fails or the context is lost, a Canvas 2D rendering of the same bouquet remains available. Leaving disconnects observers and input handlers, cancels animation, and disposes geometry, shaders and renderer resources.

The visual reference is [Kenzamn's Lily Point-Lines](https://github.com/Kenzamn/lily). The reference was cloned, read and rendered locally. Its root contains `lily.html` and `gitattributes.txt`, with no visible license or redistribution terms. The reference is credited here. Yushef includes independently written geometry and shaders, with no reference code or assets redistributed.

## Soundtrack Setup

Provide a licensed MP3 of **Be More by Stephen Sanchez**, up to 20 MiB. Upload it as `audio/mpeg` to the private object below. A Google Cloud Storage Console or CLI upload lets you leave the Firebase download-token metadata unset. Keep the object private and avoid creating a shareable download URL.

```text
gs://yushef-b3534.firebasestorage.app/couples/yushef/secretGarden/audio/be-more.mp3
```

```sh
gcloud storage cp --content-type=audio/mpeg --cache-control=private,no-store ./be-more.mp3 gs://yushef-b3534.firebasestorage.app/couples/yushef/secretGarden/audio/be-more.mp3
```

For browser SDK downloads, check the bucket CORS policy for `GET` from your deployed Yushef origin and any localhost origin you use. Merge these origins into the existing policy if needed. Firebase Auth and the exact-path Storage rule authorize the read. [Firebase browser download setup](https://firebase.google.com/docs/storage/web/download-files#cors_configuration) · [Cloud Storage CORS configuration](https://cloud.google.com/storage/docs/using-cors)

The garden downloads the file through the authenticated SDK and plays an in-memory blob URL using a single looping audio element. Entry from the wordmark attempts playback after the source loads. Safari may require a fresh tap because navigation and the authenticated download outlast the original gesture. **Touch to enter** starts audio from a direct tap. The sound button pauses or resumes, and leaving pauses playback, clears the source, and revokes the blob URL. The flowers can open silently while the file is missing or slow to load.

## Files

| Files | Purpose |
| --- | --- |
| `src/app/secret-garden/page.tsx`, `garden.css` | Hidden route, metadata, scoped viewport and safe-area layout |
| `src/components/secret-garden/SecretGarden.tsx`, `useGardenAudio.ts` | Firebase UID gate, entrance, accessible controls, audio lifecycle |
| `src/components/secret-garden/LilyCanvas.tsx`, `lilyRenderer.ts`, `bouquet.ts` | Input, generated 3D bouquet, WebGL and static Canvas fallback |
| `src/hooks/useSecretGardenGesture.ts`, `src/components/anniversary/AnniversaryPage.tsx`, `gardenReveal.module.css` | Hidden wordmark gesture and transition |
| `src/lib/secretGardenConfig.ts` | Dedication, track name and Storage path |
| `storage.rules`, `tests/secretGardenStorage.test.cjs` | Exact-object get permission, emulator coverage |
| `package.json`, `package-lock.json` | `three` and development-only `@types/three` |

## Deployment

From the Firebase project directory, deploy the Storage rule. Deploy the frontend to the existing linked Vercel project after the rule is live.

```sh
firebase deploy --only storage --project yushef-b3534
vercel --prod
```

The Firebase Functions, Firestore rules and notification service worker have no changes. The production build and Storage emulator checks can be reproduced with:

```sh
npm run build
firebase emulators:exec --config firebase.wedding-test.json --project demo-yushef --only storage 'node --test tests/secretGardenStorage.test.cjs'
```

## Verification

- Chromium rendered the production build at 375 × 812, 393 × 852, and 1440 × 900. WebKit rendered at 390 × 844 and 430 × 932, including rotation to 844 × 390. Canvas pixel checks confirmed visible artwork without horizontal or vertical page scrolling.
- Browser checks covered the five-tap window and reset, untouched single-tap behavior, direct entry, both allowed accounts, locked-out users, pointer and touch movement, hidden-page frame suspension, context loss and restoration, static fallback, and no Three.js request from Home.
- A generated three-second tone tested looping, play/pause, cleanup, and reopening. WebKit accepted direct tap-to-play. A simulated Chromium autoplay denial exercised the fallback button.
- The Storage emulator allowed both accounts to fetch the exact file and denied outsiders, unauthenticated users, listing, alternate paths, replacement and deletion. Tests made zero production audio requests.
- All existing routes, the manifest, and the messaging worker returned HTTP 200 in the local build. Physical iPhone PWA playback, hardware safe-area insets, and device frame rates still need a device check.

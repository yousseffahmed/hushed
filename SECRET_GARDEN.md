# Secret Lily Garden

Sign in as Shosho or Yuyu and tap the existing **YUSHEF** wordmark five times within three seconds. A short heart and fade transition opens `/secret-garden`. A single tap keeps its previous effect. The URL also works directly for both signed-in accounts. The page is excluded from navigation and uses `noindex, nofollow`.

## Implementation

The bouquet uses original curved petal surfaces, speckles, veins, stems, a bud, and stamens sampled into 3D points and fine line segments. Custom shaders assemble the flowers over about 3.3 seconds, then animate their sway and shimmer. Dragging or moving a pointer gently turns the bouquet, and tapping sends a short ripple. The dedication fades in below the flowers. The message and soundtrack settings live in `src/lib/secretGardenConfig.ts`.

The renderer loads only after authorization. Mobile uses fewer grains, both sizes cap the pixel ratio, and sustained slower rendering lowers resolution and targets 30 FPS. The animation pauses when the document is hidden. Reduced motion draws a still frame. When WebGL initialization fails or the context is lost, a Canvas 2D rendering of the same bouquet remains available. Leaving disconnects observers and input handlers, cancels animation, and disposes geometry, shaders and renderer resources.

The visual reference is [Kenzamn's Lily Point-Lines](https://github.com/Kenzamn/lily). The reference was cloned, read and rendered locally. Its root contains `lily.html` and `gitattributes.txt`, with no visible license or redistribution terms. The reference is credited here. Yushef includes independently written geometry and shaders, with no reference code or assets redistributed.

## Soundtrack Setup

The supplied `Stephen Sanchez - Be More (Lyrics).mp3` is a valid stereo MP3 (3:52, 3.6 MB). The app reads Firebase Storage, so leaving this file in the repository directory does not make it available to the app. The local file is excluded from Git and Vercel CLI deployments.

```text
gs://yushef-b3534.firebasestorage.app/couples/yushef/secretGarden/audio/be-more.mp3
```

1. In [Firebase Console](https://console.firebase.google.com/project/yushef-b3534/storage), open project `yushef-b3534`, then **Storage → Files**. Select bucket `yushef-b3534.firebasestorage.app`.
2. Open or create the folders `couples/yushef/secretGarden/audio`, with that capitalization.
3. Make a local copy of the supplied MP3 named `be-more.mp3`, then use **Upload file** inside `audio`. Confirm the uploaded object is named exactly `be-more.mp3` and its content type is `audio/mpeg`.
4. Keep the object private. If the Firebase Console upload adds `firebaseStorageDownloadTokens` custom metadata, remove that metadata in Google Cloud Storage. A Google Cloud Storage upload can also create the object without a download token.
5. For a new environment, deploy the existing two-user Storage rule using the command below. Production already has the MP3 and this rule. There are no new environment variables.

Alternatively, upload the supplied file directly with Google Cloud CLI:

```sh
gcloud storage cp --content-type=audio/mpeg --cache-control=private,no-store 'Stephen Sanchez - Be More (Lyrics).mp3' gs://yushef-b3534.firebasestorage.app/couples/yushef/secretGarden/audio/be-more.mp3
```

The production bucket allows cross-origin `GET` requests from `https://hushed.vercel.app`. When using a new domain or localhost, add its exact origin to the bucket CORS policy. Firebase Auth and the exact-path Storage rule authorize the read. [Firebase browser download setup](https://firebase.google.com/docs/storage/web/download-files#cors_configuration) · [Cloud Storage CORS configuration](https://cloud.google.com/storage/docs/using-cors)

The garden downloads the file through the authenticated SDK and plays an in-memory blob URL using a single looping audio element. It attempts playback when the source loads. If Safari blocks it, **Tap to hear our song ♡** appears and tapping the sound button starts audio directly. The flowers remain visible. The same button mutes or unmutes in place during playback and resumes if playback pauses after the tab or app is backgrounded. Leaving pauses playback, clears the source, and revokes the blob URL. The interface distinguishes missing files, denied access, network failures, invalid formats and playback errors.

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
| `.gitignore`, `.vercelignore` | Exclude local soundtrack files from Git and Vercel CLI packaging |

## Deployment

From the Firebase project directory, deploy the Storage rule. Upload the MP3 using the steps above. Deploy the frontend to the existing linked Vercel project to ship the viewport and playback changes. Uploading or replacing the MP3 in Storage does not require a Vercel rebuild.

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

### Background and Soundtrack Fix

The fixed garden previously set an explicit `100dvh` height while the document continued to paint the shared cream background and body gradient. If the browser displayed any area outside the scene, that paint was visible at the bottom or through the translucent status-bar region. The fixed panel now uses edge insets, and a scoped selector paints the scene, document and body black for the duration of the route. The controls and dedication still apply safe-area spacing. Home restores its original gradient, scrolling and theme color when the garden closes.

The rebuilt app was checked in Chromium and WebKit at 390 × 844, 393 × 852, 430 × 932, and 1440 × 900. Pixel checks found black edges even when the scene was deliberately shortened to expose the document. The signed-out route also showed black above and below the page content on iPhone 17 Pro Simulator Safari. Installed PWA and physical phone-call interruption checks remain unverified.

With a locally mocked Firebase response containing the supplied MP3, both browser engines decoded and played the full 3:52 file. Tests covered rejected autoplay, tap-to-play, muting without restarting, looping at the end of the file, background pause and tap-to-resume, close/reopen cleanup, and separate responses for HTTP 403, 404 and non-audio content.

After the production upload, the authenticated media request returned HTTP 206 but WebKit rejected the response because it had no `Access-Control-Allow-Origin` header. Adding the deployed site to the bucket's GET CORS configuration resolved that failure. The live site fetched the uploaded file and advanced the audio playhead in Chromium and WebKit.

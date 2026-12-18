# Activity 1 — Web Essentials Review

## Project evidence checked

- `index.html` provides the FreshWash page structure, account forms, application shell, page sections, and navigation.
- `css/style.css` contains the visual styling, responsive breakpoints, and reduced-motion handling.
- `js/controller.js` and the view modules use browser JavaScript ES modules.
- `images/` contains the laundry image assets used by the interface.
- `media/freshwash-care-guide.mp4` remains in the project as the existing video asset. The existing dashboard video embed was intentionally left unchanged.
- `media/freshwash-ambient.wav` is the new original ambient audio asset. `DashboardView.js` exposes it through the native HTML audio controls without autoplay.
- The sidebar navigation is marked with a semantic `<nav>` landmark, and the account-access container is no longer a second `<main>` landmark.

## Automated checks performed for this package

- `npm test`: 7 tests passed, 0 failed.
- `npm run check`: passed.
- `node --check js/views/DashboardView.js`: passed.
- Additional source/asset checks confirmed the audio file is a WAV file, the audio source is referenced by the dashboard, and the existing video iframe remains present.

## Still requires team/browser verification

- Open the application in a browser and verify the page layout at desktop and mobile widths.
- Sign in as a customer and as an administrator and confirm the dashboard video and audio controls render in both roles.
- Press Play on the audio player and confirm sound is heard; confirm it does not autoplay.
- Confirm the video playback in the browser/network used for the instructor demonstration.
- Add genuine screenshots and team member review details required by the instructor.

This review records checks actually performed on the source package. It does not claim that unperformed browser checks, instructor sign-off, or group-member reviews are complete.

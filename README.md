# Saturn Timer

Saturn Timer is a speedcubing timer and practice app for Android and the web. Time solves, review your progress, and train with focused cubing tools. The app works offline.

## Features

- **Timer:** 2x2–5x5 scrambles, inspection, splits, solve sessions, history, averages, and time graphs.
- **Cross Trainer:** Practice white-cross solutions at levels from 1 to 8 moves.
- **PLL Recognition:** Quiz all 21 PLL cases or choose specific cases and cross colors. Track your score, streak, and average time.
- **Algorithm library:** Browse F2L, Advanced F2L, OLL, PLL, VLS, and ZBLL cases with algorithm and cube previews.
- **Personalization:** Dark and light themes, custom image or video backgrounds, and sound settings.

## Community setup (one time)

Community uses the Firebase project from `google-services.json`. In the Firebase console:
1. Build > Firestore Database > Rules: paste `firebase/firestore.rules` and publish.
2. Build > Storage > Rules: paste `firebase/storage.rules` and publish (Storage needs the Blaze plan).

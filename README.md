# ZenTimer

ZenTimer is a speedcubing timer and practice app for Android and the web. Time solves, review your progress, and train with focused cubing tools. The app works offline.

## Features

- **Timer:** 2x2–5x5 scrambles, inspection, splits, solve sessions, history, averages, and time graphs.
- **Cross Trainer:** Practice white-cross solutions at levels from 1 to 8 moves.
- **PLL Recognition:** Quiz all 21 PLL cases or choose specific cases and cross colors. Track your score, streak, and average time.
- **Algorithm library:** Browse F2L, Advanced F2L, OLL, PLL, VLS, and ZBLL cases with algorithm and cube previews.
- **Community (Android):** chat with online friends, public and private group chats (share solves and scrambles, send photos, videos and voice clips), long-press to remove a message for you or for everyone, and a username you can change any time. Private groups are hidden from the join list; their admin accepts or rejects join requests.
- **Automatic sync:** after Google sign-in, solves sync in the background. There is no manual sync button.
- **Personalization:** Dark and light themes, custom image or video backgrounds, and sound settings.

## Community setup (one time)

The Android application ID is `com.zewzepp.zentimer`. Register that package in the new ZenTimer Firebase project (ID `zentimerr`) and save its config as `app/google-services.json`. Community uses that Firebase project. In the Firebase console:
1. Build > Firestore Database > Rules: paste `firebase/firestore.rules` and publish.
2. Photos, videos and voice clips use Cloudinary's free plan (no card needed; Firebase Storage is not used). Create a free account at cloudinary.com, then Settings > Upload > Upload presets > Add preset: set Signing mode to **Unsigned**, folder `zentimer`, and save. Put the cloud name and preset name in `CLD` and `PRE` at the top of `app/src/main/assets/community.js`.

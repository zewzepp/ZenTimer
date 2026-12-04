# ZenTimer

ZenTimer is a speedcubing timer and practice app for Android and the web. Time solves, review your progress, and train with focused cubing tools. The app works offline.

## Features

- **Timer:** 2x2–5x5 scrambles, inspection, splits, solve sessions, history, averages, and time graphs.
- **Cross Trainer:** Practice white-cross solutions at levels from 1 to 8 moves.
- **PLL Recognition:** Quiz all 21 PLL cases or choose specific cases and cross colors. Track your score, streak, and average time.
- **Algorithm library:** Browse F2L, Advanced F2L, OLL, PLL, VLS, and ZBLL cases with algorithm and cube previews.
- **Community (Android):** Messenger-style chats. Group and friend chats with reactions, replies and shared solves, a profile menu (photo, username, friends, switch account, sign out), friend search by username or user ID (`12345zen`), group photos, group info (members, kick, add, mute, admin approval). Private groups are hidden from the join list; their admin accepts or rejects join requests.
- **Automatic sync:** after Google sign-in, solves sync in the background. There is no manual sync button.
- **Personalization:** Dark and light themes, custom image or video backgrounds, and sound settings.

## Community setup (one time)

The Android application ID is `com.zewzepp.zentimer`. Register that package in the new ZenTimer Firebase project (ID `zentimerr`) and save its config as `app/google-services.json`. Community uses that Firebase project. In the Firebase console:
1. Build > Firestore Database > Rules: paste `firebase/firestore.rules` and publish.

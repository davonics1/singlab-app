SINGLAB MODULAR SOURCE

This package reorganises the existing SingLab source by feature. It is intended to be copied into the project's src folder after making a backup.

MAIN FILES
- App.jsx: application shell, navigation, Supabase session handling, and page orchestration.
- features/PageContent.jsx: shared page renderer used by both the public layout and workspace, avoiding duplicate page markup.
- App.css: global design tokens, reset, and shared base styles.
- AppShell.css: theme preferences, public shell, workspace/sidebar layout and navigation styling.
- SingLabPages.css: existing stylesheet retained from the project.
- AuthPage.jsx / AuthPage.css: authentication and account UI.
- settings/: existing settings screen and preference persistence.

FEATURE MODULES
- audio/audioEngine.js: shared instrument audio synthesis and output-volume control.
- features/instruments/instrumentData.js: note names, chord definitions, guitar voicings, and instrument calculations.
- features/instruments/InstrumentComponents.jsx: Piano diagram, Guitar diagram, and Chord Library UI.
- features/instruments/ChordLibrary.css: chord, piano, and guitar styling. The existing locked instrument diagrams were moved without changing their rules.
- features/key-finder/keyDetection.js: pitch detection and key estimation calculations.
- features/key-finder/useKeyFinder.js: microphone lifecycle, live analysis loop, and Find Your Key state.
- features/key-finder/FindYourKey.css: Find Your Key styling.
- features/recording/useRecordingStudio.js: recording state, MediaRecorder lifecycle, playback URL and cleanup.
- features/recording/RecordingStudio.css: Recording Studio styling.
- features/home/HomePage.css: hero and homepage hero styling.
- features/home/PageLayout.css: feature navigation, feature pages, account page and footer styling.
- styles/Responsive.css: responsive rules for the original public pages and feature UI.

IMPORTANT
- Existing key-detection calculations, audio synthesis, chord voicing calculations, and instrument component markup were moved into dedicated modules.
- The two duplicated copies of page content were replaced with one shared PageContent component.
- Recording and key-finding lifecycle logic now live in their own custom hooks.
- App.jsx has been reduced from about 2,000 lines to roughly 550 lines.
- This is a structural refactor only. No new feature behavior has been added.
- Keep your existing main.jsx, supabase.js, SingLabPages.css, assets, package files, and .env.local. Do not overwrite or share .env.local.
- settings/ and AuthPage files are included as they existed in the recovered source package.

INSTALL
1. Back up the current src folder.
2. Extract this ZIP into src and allow the included files to replace matching files.
3. Keep all existing project files not included in this ZIP.
4. Run: npm.cmd run build
5. If the build succeeds, run: npm.cmd run dev
6. Test Piano, Guitar, Find Your Key, Recording Studio, Chord Library, Settings, and authentication.

The ZIP does not include node_modules, build output, Supabase credentials, or .env.local.

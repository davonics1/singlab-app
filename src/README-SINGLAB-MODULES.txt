SINGLAB MODULAR SOURCE UPDATE

INSTALLATION
1. Make a backup of your existing src folder.
2. Extract the contents of this ZIP directly into your project's src folder.
3. Allow the updated files to replace files with the same names.
4. Keep your existing index.css, main.jsx, supabase.js, SingLabPages.css and assets folder.
5. Do not replace or delete your .env.local file. It contains your private Supabase configuration.

FILE GUIDE
- App.jsx: application entry, page routing, shared audio/instrument logic and workspace composition.
- App.css: application shell and shared workspace styling.
- AuthPage.jsx: login, signup, password recovery and signed-in account view.
- AuthPage.css: authentication and account-view styling.
- settings/SettingsPage.jsx: all Settings screen UI and interactions.
- settings/SettingsPage.css: Settings-only layout and control styling.
- settings/preferences.js: shared preference defaults, persistence and microphone-volume helper used by Settings and audio tools.

IMPORTANT
This is a careful first modularisation step. Settings has been moved out of App.jsx into its own module. Authentication was already a separate module and its password visibility controls have been corrected. The existing piano, guitar, key-analysis and recording implementations remain in App.jsx for now because they share audio helpers and state. They have not been rewritten in this update.

After installing, run:
  npm.cmd run dev

Then check Settings, login/signup, Piano, Guitar, Find Your Key and Recording Studio. A full Vite production build was not run in this environment because project dependencies were not installed here.

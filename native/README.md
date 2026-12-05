# Insulin Buddy for iPhone (the app shell)

The iPhone app wraps the web app one folder up with Capacitor. The whole plan, and the first-day steps on the Mac, are in
[docs/IOS-PORT.md](../docs/IOS-PORT.md).

- `package.json`, `capacitor.config.json`: the shell. `npm install`, then `npm run sync` after any change to the web app.
- `ios-plugin/`: Apple Health (HealthKit) in Swift, and the view controller that registers it. Copied into the Xcode project once.
- `www/` (made by `node ../tools/make-www.mjs`) and `node_modules/` are rebuilt and never committed. `ios/` (the Xcode project,
  made by `npx cap add ios` on the Mac) should be committed.

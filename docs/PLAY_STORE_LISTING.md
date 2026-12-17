# Bofur's Learniverse — Google Play Store Launch Kit

Everything in this guide is written in plain, step-by-step English so you can publish **Bofur's Learniverse** as a **free, 100% ad-free, offline-friendly Android app** for ages 4–5 with zero guesswork.

---

## 1. Ready-to-Paste Store Listing Copy (Canadian English)

- **App Name (max 30 characters):**
  ```text
  Bofur's Learniverse
  ```
- **Short Description (79 / 80 characters):**
  ```text
  Free, ad-free space learning for ages 4–5: phonics, counting, colours & shapes!
  ```
- **Full Description:**
  ```text
  Blast off with Bofur the astronaut corgi into a cosy, ad-free space adventure built for curious little learners ages 4 to 5!

  Bofur's Learniverse turns early Kindergarten readiness into joyful, zero-pressure play across six interactive planet worlds — with zero ads, zero in-app purchases, zero accounts, and 100% offline reliability for car rides, flights, and quiet time.

  SIX INTERACTIVE LEARNING WORLDS:
  • Phonics Planet: Science-of-Reading letter sounds (guided SATPIN order), interactive letter tracing with helpful sparkle hints, sound blending, word spelling, and phonics mini-games.
  • Counting Planet: Tap-to-count space toys, Give Bofur basket play, quick-peek dot subitizing, Make 5 number bonds, Number Hop stepping stones, Catch Silly Bofur, and Count Up place value (+1, +10, +100).
  • Space Planet: Build the Solar System, spin Earth to discover Day & Night, identify Moon shapes, sort rocky vs. giant planets, and decorate your own Space Station.
  • Colours Planet: Realistic painterly colour mixing, musical seven-band rainbow play, Draw & Colour with 24 friendly pictures and an offline "My Art Shelf", plus a glowing Red-Green-Blue light lab.
  • Shapes Planet: Count sides and corners, build shapes with star-bolt sticks, solve tangram puzzles, test what rolls or stacks in 3D, spot hidden shapes, and build your own Shape City.
  • Memory Planet: Gentle, untimed matching card decks featuring Space Friends, Letter Pairs, Numbers & Dots, and Shapes & Colours.

  DESIGNED FOR LITTLE HANDS & PEACE OF MIND FOR GROWN-UPS:
  • 100% Free & Ad-Free Forever: No ads, no subscriptions, no locked paywalls, no tracking SDKs.
  • 100% Offline & Private: Works without Wi-Fi and collects zero personal data. Every progress record, optional custom tracing name, and saved drawing stays strictly on your device.
  • Kind, Non-Punitive Feedback: No red Xs, no harsh buzzers, and no countdown timers — just warm encouragement from Bofur.
  • Parental-Gated Grown-Ups Corner: Protected by an adult multiplication check, featuring a Calm Mode (gentle motion), Bofur's Voice Speed toggle (Slow-Friendly or Normal), an optional local custom name for tracing practice, and a clear Kindergarten readiness progress view.
  ```
- **App Category:** `Apps` → `Education` *(choose **App**, not Game)*
- **Tags (up to 5):** `Education`, `Early Learning`, `Phonics`, `Kids`, `Preschool`
- **Pricing:** **Free** (No in-app purchases)

---

## 2. Exact Google Play Console Policy Answers

When setting up the app in **Google Play Console → App content**, use these exact answers:

### A. Privacy Policy URL (Free 3-Click GitHub Pages Setup)
Google Play requires a public `https://` Privacy Policy link even when an app collects zero data. Your policy is already written in `PRIVACY_POLICY.md` and `public/privacy.html`.
1. Open your GitHub repository (`https://github.com/VoMAA/Bofurs-Learniverse`) after merging `rebuild/unified-learniverse` into `main`.
2. Go to **Settings → Pages**.
3. Under **Build and deployment**, select **Deploy from a branch** → choose `main` and `/docs` (or deploy `public/privacy.html` via GitHub Pages). Once published, paste your live `https://vomaa.github.io/...` privacy page link into Play Console! *(Before final submission, we can place a copy of `privacy.html` in `docs/` so GitHub Pages serves it automatically at `https://vomaa.github.io/Bofurs-Learniverse/privacy.html` with zero extra setup!)*

### B. App Access
- **Are parts of your app restricted?** → **All functionality in my app is available without any access restrictions** *(no sign-in needed; the Grown-Ups math check is a standard parental gate, not a user login)*.

### C. Ads
- **Does your app contain ads?** → **No, my app does not contain ads.**

### D. Content Rating (IARC Questionnaire)
- Select **Utility, Productivity, Communication, or Other** / **Educational**.
- Answer **No** to violence, fear, sexuality, profanity, controlled substances, user-to-user chat, location sharing, and digital purchases.
- Expected rating: **Everyone (ESRB) / PEGI 3 / Ages 3+**.

### E. Target Audience & Content (Designed for Families)
- **Target age group:** Check **ONLY `5 and under`** (matches your locked product positioning).
- **Appeal to children:** **Yes** — complies fully with Google Play's Families Policy:
  - Zero ads or third-party ad/analytics SDKs
  - Advertising ID (`com.google.android.gms.permission.AD_ID`) explicitly removed in `AndroidManifest.xml`
  - Zero dangerous Android permissions (no Camera, Microphone, Location, Contacts, or Photo Gallery access)
  - Adult multiplication parental gate (`4×4`–`9×9`) protecting the Grown-Ups screen
  - Zero external web links inside gameplay
- **Teacher Approved (optional):** Opt in if offered — the app is specifically built around Science-of-Reading phonics, early numeracy, and non-punitive early-childhood UX.

### F. Data Safety
- **Does your app collect or share any of the required user data types?** → **No**.
- **Is all of the user data collected by your app encrypted in transit?** → Not applicable (zero data leaves the device).
- **Android Backup:** `android:allowBackup="false"` is already set so local progress/drawings are never silently uploaded to cloud backups.

### G. Advertising ID
- **Does your app use advertising ID?** → **No** (`AD_ID` is explicitly stripped from the merged Android manifest).

---

## 3. Store Graphics Checklist (`store-assets/`)

Once Waves 4 & 5 complete, all required Play Store & Android launcher graphics will sit ready in `store-assets/`:

| Play Console Field | Required Size | File in Repo |
| :--- | :--- | :--- |
| **App Icon** | `512 × 512` PNG (32-bit, opaque square) | `store-assets/play-store-icon.png` |
| **Feature Graphic** | `1024 × 500` PNG (opaque) | `store-assets/play-store-feature-graphic.png` |
| **Android Adaptive Icon** | `1024 × 1024` Foreground + Background | `store-assets/android-icon-foreground.png` & `store-assets/android-icon-background.png` |
| **Android Launch Splash** | `2732 × 2732` PNG | `store-assets/android-splash.png` |
| **Phone Screenshots (2–8)** | `16:9` or `9:16` (min 320px, max 3840px) | Capture 5–6 screenshots on your Android phone (Home, Phonics Tracing, Counting, Space Orrery, Draw & Colour, Shapes) |
| **7-inch & 10-inch Tablet Screenshots** | Landscape `16:10` / `16:9` | Capture 4–6 tablet screenshots (greatly boosts Play Store visibility for Kids & Families!) |

---

## 4. Plain-English Guide: Testing & Building Your Android `.aab` (Linux Laptop)

### Step 1: Test Locally in Your Linux Browser (Fastest Check)
Open a terminal in your project folder and run:
```bash
npm install
npm run dev
```
Click the local link shown in the terminal to play through every world with your mouse or touchscreen.

### Step 2: Test on Your Real Android Phone or Tablet (USB Cable)
The easiest, most reliable tool for Android testing and `.aab` signing on Linux is **Android Studio** (free official tool from Google — handles Java, Android SDK, USB drivers, and visual `.aab` signing automatically with zero tricky command-line setup).

1. **Install Android Studio** on your Linux laptop (from `https://developer.android.com/studio` or your distro's software store / Flatpak). Open it once and let its Setup Wizard install the default Android SDK.
2. **Turn on USB Debugging on your Android phone/tablet:**
   - Open **Settings → About phone** (or **About tablet**).
   - Tap **Build number** 7 times until it says *"You are now a developer!"*
   - Go back to **Settings → System → Developer options** and turn **USB debugging** ON.
   - Plug your Android device into your Linux laptop with a USB data cable and tap **Allow** on the *"Allow USB debugging?"* popup on your phone.
3. **Sync the latest app into Android and open Android Studio:**
   ```bash
   npm run android:sync
   npm run android:open
   ```
4. Wait ~20 seconds for Android Studio's bottom progress bar (*Gradle sync*) to finish.
5. Make sure your plugged-in phone/tablet appears in the top toolbar dropdown, then click the **green Play ▶ button**! **Bofur's Learniverse** installs and opens right on your real device for touch, tracing, sound, and back-button testing.

### Step 3: Build Your Signed Android App Bundle (`.aab`) for Google Play
Google Play requires an **Android App Bundle (`.aab`)** signed with your private upload key.
1. Inside Android Studio, click the top menu: **Build → Generate Signed App Bundle / APK...**
2. Select **Android App Bundle** and click **Next**.
3. Under **Key store path**, click **Create new...** *(only needed the very first time!)*:
   - Choose a safe folder **outside** your git repo (for example `/home/<your-user>/play-keys/bofur-upload-key.jks`).
   - Pick a strong **Key store password** and **Key password** (write them down in a password manager!).
   - Set **Alias** to `bofur-upload` and fill in your name / country (`CA`), then click **OK**.
   - **IMPORTANT:** Back up that `.jks` file and password in two safe places (e.g., encrypted cloud drive + USB stick). You will reuse it for every future update.
4. Click **Next**, choose the **`release`** build variant, and click **Create**.
5. When the popup says *Generated Signed Bundle*, click **locate** — your finished Play Store file is:
   ```text
   android/app/release/app-release.aab
   ```

### Step 4: Upload & Publish on Google Play Console
1. Sign in to **Google Play Console** (`https://play.google.com/console`) → **Create app** (`Bofur's Learniverse`, English (Canada), **App**, **Free**).
2. Complete the **App content** checklist using Section 2 above.
3. Fill in **Main store listing** using Section 1 & Section 3 above.
4. Go to **Testing → Internal testing** (or **Closed testing** if required for new personal Play accounts) → **Create new release** → upload `app-release.aab` → test on your Android phone via the Play Store install link!
5. Once tested and happy, promote the release to **Production** and submit for Google Play review (Families reviews typically take 3–7 days).

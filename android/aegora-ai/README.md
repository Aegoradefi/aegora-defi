# Aegora AI Android Beta
Application ID: `org.aegora.ai.beta`. Min API 24, target API 34; compile API 35.

| Version | Code | APK SHA-256 |
| --- | ---: | --- |
| 0.2.1 | 3 | `a5253ba454af11b9035c3b3b86c0afc1b9a8c9b9be3bd3db93c781028c547b86` |
| 0.1.0 | 1 | `a70955e4ee608387f910e64f10a29bdc960c3542d8d741fac0b5dcc20c96ad0f` |

Signer certificate SHA-256 (both): `0e43c5f76d28b12aaf90d43016da420f49e56cd51b57071469d0cd3b9abe553b`. APKs are under `site/downloads/`. The app offers offline guidance and opt-in, session-key Gemini questions, separate from the web Worker API.

Version 0.2.1 puts the offline usage manual and optional AI first. The secondary external wallet menu opens only the official dashboard and ILO pages via TokenPocket's `tpdapp` navigation, scoped to the official Android package. The APK itself does not create, import, receive or store wallet keys, does not embed a wallet or signing provider, does not initiate a transaction, and adds no AGR charging. Users review any existing DApp action in TokenPocket. Browser fallback does not claim a connection. No automatic wallet return/callback.

The DApp navigation payloads, APK alignment, manifest, and v2/v3 signatures were tested. Physical Galaxy installation, TokenPocket handoff, live wallet UI, and Gemini response were not tested. No funds or signature requested during testing.

Use the approved existing beta signer for updates, retain this application ID, and increase versionCode. Supply BUILD_TOOLS, ANDROID_JAR, BETA_KEYSTORE, BETA_KEY_ALIAS and BETA_KEYSTORE_PASSWORD securely through the signing workflow. Do not commit signing material or a Gemini key.

Reference: [TokenPocket DApp deep links](https://help.tokenpocket.pro/developer-en/wallet/pull-up-wallet-with-deeplink) and [official Android package](https://play.google.com/store/apps/details?id=vip.mytokenpocket).

# Aegora AI Android Beta
Application ID: `org.aegora.ai.beta`. Min API 24, target API 34; compile API 35.

| Version | Code | APK SHA-256 |
| --- | ---: | --- |
| 0.2.3 | 5 | `1348705bad89cd66b337b0ddc23794e7df6e16f818e820284bae0653d74f476b` |
| 0.2.1 | 3 | `a5253ba454af11b9035c3b3b86c0afc1b9a8c9b9be3bd3db93c781028c547b86` |
| 0.1.0 | 1 | `a70955e4ee608387f910e64f10a29bdc960c3542d8d741fac0b5dcc20c96ad0f` |

Signer certificate SHA-256: `0e43c5f76d28b12aaf90d43016da420f49e56cd51b57071469d0cd3b9abe553b`.

Version 0.2.3 provides an offline manual and bundled FAQ lookup. It does not perform general-purpose generation or need an internet permission. The optional external wallet menu opens the official dashboard and ILO pages in TokenPocket. The APK does not hold wallet keys, charge AGR, or initiate transactions. Browser fallback does not claim a wallet connection.

Use the approved existing beta signer for updates and retain the application ID. Supply BUILD_TOOLS, ANDROID_JAR, BETA_KEYSTORE, BETA_KEY_ALIAS and BETA_KEYSTORE_PASSWORD through the signing workflow. Do not commit signing material.

Reference: [TokenPocket DApp deep links](https://help.tokenpocket.pro/developer-en/wallet/pull-up-wallet-with-deeplink) and [official Android package](https://play.google.com/store/apps/details?id=vip.mytokenpocket).

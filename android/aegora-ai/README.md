# Aegora AI Android Beta 0.1.0
Android application ID `org.aegora.ai.beta`, version code 1. Min API 24, target API 34; built against API 35. The beta has an offline guide and opt-in Gemini question mode. It does not connect wallets, sign transactions, move funds, or charge AGR. This is separate from the web AI; requests to Gemini use a user-entered session key, not the web Worker key.

Published artifact: `site/downloads/aegora-ai-beta-v0.1.0.apk`.
SHA-256: `a70955e4ee608387f910e64f10a29bdc960c3542d8d741fac0b5dcc20c96ad0f`.
APK signer certificate SHA-256: `0e43c5f76d28b12aaf90d43016da420f49e56cd51b57071469d0cd3b9abe553b`.
Signature schemes v2/v3 and zip alignment verified. Physical Galaxy installation and live Gemini response were not tested at release.

Use the approved beta release key and retain this application ID for updates; increase versionCode. Never commit a signing key, its passphrase, or a Gemini API key. Set BUILD_TOOLS and ANDROID_JAR to your SDK paths, and supply BETA_KEYSTORE, BETA_KEY_ALIAS and BETA_KEYSTORE_PASSWORD via your release credential workflow. Do not distribute an APK built with an ephemeral test key as an update.

# Security and privacy reports

Please use [Report a vulnerability](https://github.com/elreco/palmquest/security/advisories/new) for confidential security reports about the current release. Include the affected version, what you expected, observed impact and a reproduction with synthetic records. Do not include private keys, live links, customer IDs, photos or real addresses.

Use a local instance for testing. Do not test against another couple's data or the production payment flow. For ordinary billing questions, use the merchant contact on your receipt. For general feature requests, use [issues](https://github.com/elreco/palmquest/issues).

Review the [data boundaries](PRIVACY.md) and [operator guide](docs/hosting.md) before deploying. Protect the hosting gateway, webhook signing secret, database token, VAPID private key and all backups. If any secret is exposed, rotate it, invalidate affected sessions where relevant and review access logs without publishing their contents.

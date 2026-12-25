# Contributing to PalmQuest

Contributions in English or French are welcome. For a new feature, describe the experience from both sides of a duo in a GitHub issue. Keep bug reports reproducible with fictional data. Report security issues [privately](SECURITY.md).

## Development loop

1. Fork the repo and create a topic branch. Use Node.js 24, `npm ci` and `npm run dev`.
2. Open two browser profiles or use **Play demo**. Test both viewpoints on a small screen and with a keyboard. Include French strings for new labels. See [localization](docs/i18n.md).
3. Keep authorization in the server and reusable domain logic in `web/model.ts`. Add tests for invalid roles, repeat submissions and data deletion where relevant.
4. Run `npm run format`, `npm test`, `npm run build`, `npm run pages` and `npm run smoke`. Never commit secrets, real invites, credentials, locations, personal photos or customer records.
5. Open a focused pull request with behavior, tests and synthetic screenshots for visual changes. Include attribution and redistribution terms for assets. Contributions are under the [AGPL-3.0-only license](LICENSE).

Respect other contributors and players. Avoid coercive mechanics, covert tracking and shaming. Explain trade-offs kindly, and keep private information out of public discussions.

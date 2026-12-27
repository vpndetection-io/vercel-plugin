# Changelog

What each release changed for you, newest first. Each line is a commit's summary, linked to its full description and diff.

## 1.0.1 - 2026-12-27

### Fixes

- Check a path that steps out of `ALLOW_PATHS` behind an encoded tab, NUL or `?`, such as `/webhooks/%2e%09%2e/admin`: it was let through with no lookup ([`e935c43`](https://github.com/vpndetection-io/vercel-plugin/commit/e935c430a7e0ec4f0aff5108bbac0e0d74e29115))
- Keep `location` and `asn` in the header of a very long answer, which held the flags alone ([`e935c43`](https://github.com/vpndetection-io/vercel-plugin/commit/e935c430a7e0ec4f0aff5108bbac0e0d74e29115))
- Match `ALLOW_PATHS` in an app with a `basePath`, which is left out of it. A path you wrote with the `basePath` in front has to lose it ([`e935c43`](https://github.com/vpndetection-io/vercel-plugin/commit/e935c430a7e0ec4f0aff5108bbac0e0d74e29115))

## 1.0.0 - 2026-12-27

### Features

- Refuse visitors on a VPN or Tor in a Next.js app's proxy, before a page renders, or let them in and have your pages and routes read what they're behind ([`3793927`](https://github.com/vpndetection-io/vercel-plugin/commit/37939272f4df44d21cff7feca6aba2171f6c78db))

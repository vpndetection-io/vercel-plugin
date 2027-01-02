# Changelog

What each release changed for you, newest first. Each line is a commit's summary, linked to its full description and diff.

## 1.0.13 - 2027-01-02

### Fixes

- Check visitors who ask for `/assets/img%c0%ae%c0%ae%00x` when `ALLOW_PATHS` names `/assets`. Some older servers read that as the folder above, and it skipped the check, as it did with full-width dots. ([`00d2db5`](https://github.com/vpndetection-io/vercel-plugin/commit/00d2db57409822637d6339782581247393e38ddd))

## 1.0.12 - 2027-01-02

### Fixes

- Check visitors who ask for `/assets../admin` when `ALLOW_PATHS` names `/assets`. A server that maps the path to a folder can open the one above it. A folder name further down that ends in two dots counts too, and so do more ways to end a path early, such as `/files/.%00x`. ([`7e8888d`](https://github.com/vpndetection-io/vercel-plugin/commit/7e8888db6241e679fff60cea18627ccdeedd9018)) ([`fde9ee9`](https://github.com/vpndetection-io/vercel-plugin/commit/fde9ee9ba799241bb7876de62a80d90bc389550f))

## 1.0.11 - 2027-01-01

### Fixes

- Check visitors on a path in `ALLOW_PATHS` when the request carries `X-Script-Name`, `SCRIPT_NAME` or `PATH_INFO`, which can send your server to another page. More ways to write a path that leaves an allowed folder are checked too. ([`3b0b3be`](https://github.com/vpndetection-io/vercel-plugin/commit/3b0b3be0a805de2af6234a4fb5b27745caf9aa13))

## 1.0.10 - 2026-12-31

### Fixes

- Check visitors even on a path in `ALLOW_PATHS` when `X-Original-URL` or `X-Rewrite-URL` can send them to another page. The check also covers more ways to write a path that can leave the allowed folder. ([`9271ecc`](https://github.com/vpndetection-io/vercel-plugin/commit/9271eccea75487f67caf4a25faf9bbfc9b32b639))

## 1.0.9 - 2026-12-31

### Fixes

- Look up one more spelling of a path that can step out of `ALLOW_PATHS`, such as `/webhooks/%E9.%E9.%FFadmin`. It was let through with no lookup, though some servers read the parent folder in it. A file name whose initials are written in KOI8-R can be looked up now too ([`55b616a`](https://github.com/vpndetection-io/vercel-plugin/commit/55b616ad5b05cb537a82ef99690cc21081e2a8fd))
- Take Next.js 16.5.3 ([`f6003d1`](https://github.com/vpndetection-io/vercel-plugin/commit/f6003d17782490cb7a13bbc003301654336e293e))

## 1.0.8 - 2026-12-30

### Fixes

- Look up three more spellings of a path that can step out of `ALLOW_PATHS`, such as `/webhooks/.%80.%E9admin`. They were let through with no lookup, though some servers read the parent folder in them ([`e9a2513`](https://github.com/vpndetection-io/vercel-plugin/commit/e9a25132e11e23ad5bbcdda1cdeac8e2c50acd75), [`d70dc2b`](https://github.com/vpndetection-io/vercel-plugin/commit/d70dc2b3b7afb3fbb2db128d589716fa24378d23))
- Leave names of emoji written as `%ud83d%ude00` alone under `ALLOW_PATHS`. One such as `😀.😀.😀x.pdf` was looked up, and its visitor could be refused ([`e9a2513`](https://github.com/vpndetection-io/vercel-plugin/commit/e9a25132e11e23ad5bbcdda1cdeac8e2c50acd75), [`d70dc2b`](https://github.com/vpndetection-io/vercel-plugin/commit/d70dc2b3b7afb3fbb2db128d589716fa24378d23))
- Take a `VPNDETECTION_BASE_URL` with an empty login, such as `https://@api.example.com`. It was refused as one with an `@` in its path ([`e9a2513`](https://github.com/vpndetection-io/vercel-plugin/commit/e9a25132e11e23ad5bbcdda1cdeac8e2c50acd75), [`d70dc2b`](https://github.com/vpndetection-io/vercel-plugin/commit/d70dc2b3b7afb3fbb2db128d589716fa24378d23))

## 1.0.7 - 2026-12-30

### Fixes

- Look up more paths that can step out of `ALLOW_PATHS`, such as `/webhooks/..%E9admin`. They were let through with no lookup, though some servers read `/admin` or its parent folder in them ([`5edc923`](https://github.com/vpndetection-io/vercel-plugin/commit/5edc92370e1ae63bc9bb8c0335ecc84490e51e2d), [`1a56f49`](https://github.com/vpndetection-io/vercel-plugin/commit/1a56f4929a2054cb4049dedc96d5abf666d04e9a), [`fd8d905`](https://github.com/vpndetection-io/vercel-plugin/commit/fd8d905695503488dd25b8b1d47e755a6ac4c083))
- Leave more ordinary names alone under `ALLOW_PATHS`. One such as `. notes.txt` or `5¥. Sale.pdf` was looked up, and its visitor could be refused ([`5edc923`](https://github.com/vpndetection-io/vercel-plugin/commit/5edc92370e1ae63bc9bb8c0335ecc84490e51e2d), [`1a56f49`](https://github.com/vpndetection-io/vercel-plugin/commit/1a56f4929a2054cb4049dedc96d5abf666d04e9a), [`fd8d905`](https://github.com/vpndetection-io/vercel-plugin/commit/fd8d905695503488dd25b8b1d47e755a6ac4c083))

## 1.0.6 - 2026-12-29

### Fixes

- Check more paths that can step out of `ALLOW_PATHS`, such as `/webhooks/..%ff/admin` or one with an invisible character between its dots. They were let through with no lookup, though some servers read `/admin` in them ([`758b331`](https://github.com/vpndetection-io/vercel-plugin/commit/758b3312c10835c0b5c09d452f83950a2e889e44)) ([`0e61d5f`](https://github.com/vpndetection-io/vercel-plugin/commit/0e61d5f3be954b7a2ff17b09414fdc7be85f3f93)) ([`fee36db`](https://github.com/vpndetection-io/vercel-plugin/commit/fee36db20cf4389e964dc0f80c735d4ff5797f25)) ([`9d6e70a`](https://github.com/vpndetection-io/vercel-plugin/commit/9d6e70aee7a615c9129b6c0f8f4f76ddd6b974f8))
- Name a `VPNDETECTION_BASE_URL` with an `@` in its path as a wrong setting. The vpndetection library refuses one since 6.5.1, which the last release took, and no visitor was checked ([`758b331`](https://github.com/vpndetection-io/vercel-plugin/commit/758b3312c10835c0b5c09d452f83950a2e889e44))

## 1.0.5 - 2026-12-29

### Fixes

- Take vpndetection 6.5.1 and vpndetection-next 3.0.12, whose middleware reads an address written with its port and knows three more crawlers ([`ba389da`](https://github.com/vpndetection-io/vercel-plugin/commit/ba389da6426568a8e400d187dcb0d6c136c244cf))

## 1.0.4 - 2026-12-28

### Fixes

- Check a path under an `ALLOW_PATHS` prefix that spells a dot or a slash with a look-alike, such as `/webhooks/%e2%80%a5/admin` or one with full-width dots: it was let through with no lookup, though some servers read `/admin` in it ([`d37e917`](https://github.com/vpndetection-io/vercel-plugin/commit/d37e917c6074bb010d4995a175cb866dd43c5218)), ([`257ce22`](https://github.com/vpndetection-io/vercel-plugin/commit/257ce2279c79e5eab07ea41226f46f055058c3fc))

## 1.0.3 - 2026-12-28

### Fixes

- Check a path under an `ALLOW_PATHS` prefix that spells a dot or a slash in a way some older servers still read, such as `/webhooks/%c0%ae%c0%ae/admin` or `/webhooks/%u002e%u002e/admin`: it was let through with no lookup ([`6ce2b4c`](https://github.com/vpndetection-io/vercel-plugin/commit/6ce2b4c5722989389dbaf4db6735588fa79ea65c)) ([`d2f5342`](https://github.com/vpndetection-io/vercel-plugin/commit/d2f53428fbafb0bcac222dac6d4730636618d46e))
- Say in the log when a lookup is answered as a bad request, as with a wrong `VPNDETECTION_BASE_URL`. Nobody was checked and nothing said so ([`6ce2b4c`](https://github.com/vpndetection-io/vercel-plugin/commit/6ce2b4c5722989389dbaf4db6735588fa79ea65c)) ([`782637b`](https://github.com/vpndetection-io/vercel-plugin/commit/782637b26f8f4fee2897f2a128fe1414ac233be4))
- Take SDK 6.5.0 and `vpndetection-next` 3.0.11 ([`932a734`](https://github.com/vpndetection-io/vercel-plugin/commit/932a7347a74d893b69e7857ac2a8cef2f50de768))

## 1.0.2 - 2026-12-28

### Fixes

- Check a path that steps out of `ALLOW_PATHS` around a NUL, such as `/webhooks/%252e%252e%00x` or `/webhooks/%2%00e%2%00e%00x`: it was let through with no lookup ([`d39d7ca`](https://github.com/vpndetection-io/vercel-plugin/commit/d39d7ca93f79491ad6d76859c4ca77ab122417a2)) ([`de12556`](https://github.com/vpndetection-io/vercel-plugin/commit/de12556078470ee2c0209f26e580482df1ee6f60))
- Keep a login out of the log when the base URL is typed without `https://` in front ([`d39d7ca`](https://github.com/vpndetection-io/vercel-plugin/commit/d39d7ca93f79491ad6d76859c4ca77ab122417a2))
- Go on asking about the next visitor after a gateway answers one lookup with a `403` page of its own, which stopped every lookup for half a minute ([`d39d7ca`](https://github.com/vpndetection-io/vercel-plugin/commit/d39d7ca93f79491ad6d76859c4ca77ab122417a2))

## 1.0.1 - 2026-12-27

### Fixes

- Check a path that steps out of `ALLOW_PATHS` behind an encoded tab, NUL or `?`, such as `/webhooks/%2e%09%2e/admin`: it was let through with no lookup ([`e935c43`](https://github.com/vpndetection-io/vercel-plugin/commit/e935c430a7e0ec4f0aff5108bbac0e0d74e29115))
- Keep `location` and `asn` in the header of a very long answer, which held the flags alone ([`e935c43`](https://github.com/vpndetection-io/vercel-plugin/commit/e935c430a7e0ec4f0aff5108bbac0e0d74e29115))
- Match `ALLOW_PATHS` in an app with a `basePath`, which is left out of it. A path you wrote with the `basePath` in front has to lose it ([`e935c43`](https://github.com/vpndetection-io/vercel-plugin/commit/e935c430a7e0ec4f0aff5108bbac0e0d74e29115))

## 1.0.0 - 2026-12-27

### Features

- Refuse visitors on a VPN or Tor in a Next.js app's proxy, before a page renders, or let them in and have your pages and routes read what they're behind ([`3793927`](https://github.com/vpndetection-io/vercel-plugin/commit/37939272f4df44d21cff7feca6aba2171f6c78db))

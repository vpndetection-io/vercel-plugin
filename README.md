# [<img src="https://s3.vpndetection.io/vpndetection-public/brand/mark.svg" alt="VPNDetection" height="28"/>](https://vpndetection.io/?utm_source=readme&utm_medium=referral&utm_campaign=vercel-plugin) VPNDetection Vercel Template

[![release](https://img.shields.io/github/v/release/vpndetection-io/vercel-plugin)](CHANGELOG.md)
[![license](https://img.shields.io/github/license/vpndetection-io/vercel-plugin)](LICENSE)

Stop VPN and Tor visitors before a page of your Next.js app renders. This template asks the [VPNDetection](https://vpndetection.io/?utm_source=readme&utm_medium=referral&utm_campaign=vercel-plugin) API about each visitor in the app's proxy, refuses the ones you name, and hands your pages and routes the answer for everybody else.

![The template's page showing a visitor on a VPN in Amsterdam, who is refused](https://raw.githubusercontent.com/vpndetection-io/vercel-plugin/main/assets/screenshot.png)

## Getting Started

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fvpndetection-io%2Fvercel-plugin&env=VPNDETECTION_API_KEY&envDescription=Your%20VPNDetection%20API%20key%3A%20free%2C%20with%20no%20card&envLink=https%3A%2F%2Fapp.vpndetection.io&project-name=vpndetection&repository-name=vpndetection-vercel)

1. [Sign up](https://app.vpndetection.io/auth/signup?utm_source=readme&utm_medium=referral&utm_campaign=vercel-plugin) and copy your key from the console. It's free, without a card, and enough to recognize VPNs, Tor and privacy relays.
2. Click the button. Vercel puts a copy of this repository in your Git account, asks for the key and deploys it.
3. Open the deployment and pick **VPN**, **Tor** and **Server** at the top. The page looks each of those addresses up and says what would happen to a visitor who came from it.
4. Write your own `app/page.tsx`. The check is `proxy.ts` and `lib/`, so leave those.

From here on a VPN or Tor visitor gets a `403`: a short page in a browser, JSON for anything else. Each one leaves a line in the project's **Logs**:

```json
{"vpndetection":"block","ip":"185.65.134.1","signals":["vpn"],"path":"/"}
```

### In an app you already have

This takes Next.js 16, on Vercel. Copy `proxy.ts` and `lib/` to where your `app` folder is, which is `src/` in some projects, and install what they import:

```bash
npm install vpndetection vpndetection-next zod
```

They import each other with their `.ts` endings, so `tsconfig.json` needs `allowImportingTsExtensions` set to `true`. An app can have one `proxy.ts`. If you have your own, name this one `visitor-check.ts`, do your redirects first, and end on `return check(request)`, with `check` being its `proxy` function. Don't answer with a `NextResponse.next()` of your own instead: the header a visitor forged would reach your pages, and the real one wouldn't.

Vercel writes the visitor's address into `X-Forwarded-For` itself. On a server of your own a visitor can write it, so set up [the address your framework trusts](https://docs.vpndetection.io/get-started/visitor-address?utm_source=readme&utm_medium=referral&utm_campaign=vercel-plugin) before you use this there.

## Keep the site open and guard one offer

Say you sell meal kits, and the first box is half price. Nobody should be turned away from the recipes for using a VPN, but one person with a VPN can be fifty new customers. So set `ACTION` to `log`, which refuses nobody, and decide in the route that hands out the discount:

```ts
// app/api/first-box/route.ts
import { readVisitor } from '../../../lib/visitor.ts';

function decide(request: Request): 'allow' | 'ask' | 'refuse' {
    const visitor = readVisitor(request.headers)?.result;
    if (visitor === undefined) {
        return 'ask'; // no answer: a code by text message costs a real customer little
    }
    if (visitor.is_relay) {
        return 'allow';
    }
    if (visitor.is_tor) {
        return 'refuse';
    }
    return visitor.is_vpn ? 'ask' : 'allow';
}

export function POST(request: Request): Response {
    return Response.json({ discount: decide(request) });
}
```

`readVisitor` reads the `x-vpndetection` request header, which the proxy writes after deleting any copy the visitor sent. In a page, call it with `await headers()`. It returns:

- `ip`, the address that was looked up
- `matched` and `signals`, whether the visitor fits `BLOCK` and on what
- `result`, the [API's answer](https://docs.vpndetection.io/api?utm_source=readme&utm_medium=referral&utm_campaign=vercel-plugin)
- `error`, why there is no answer, and `exempt`, which is `verified-bot` for a crawler that was let in

## Whom to name in BLOCK

| Signal | Who comes from there | Your key |
| --- | --- | --- |
| `vpn` | people on a VPN service, and on VPN servers somebody runs for themselves | any |
| `tor` | people on Tor | any |
| `relay` | iPhone users with iCloud Private Relay, offices behind a company gateway | any |
| `hosting` | servers: scripts and bots, but also webhooks and uptime monitors | a paid plan |
| `pubproxy` | whoever uses an open proxy | a paid plan that includes it |
| `resproxy` | whoever rents a home connection as a proxy, and the home's own people | a paid plan that includes it |
| `mobproxy` | the same with a phone's connection, whose address many phones share | a paid plan that includes it |
| `dcproxy` | proxies that run in a datacenter | a paid plan that includes it |
| `ispproxy` | proxies that run in a datacenter on an internet provider's addresses, so they look like homes | a paid plan that includes it |
| `smtp` | addresses with a mail server on them, which homes and phones hardly ever have | a paid plan that includes it |

[Pricing](https://vpndetection.io/pricing?utm_source=readme&utm_medium=referral&utm_campaign=vercel-plugin) says which paid plan answers what. A signal your key doesn't answer never matches, and the log says so once.

- **iPhone users on [iCloud Private Relay](https://docs.vpndetection.io/guides/relays?utm_source=readme&utm_medium=referral&utm_campaign=vercel-plugin) share addresses with servers and proxies.** They are judged by `relay` alone, so `hosting` or `resproxy` doesn't refuse them.
- **One phone in a proxy network marks an address that thousands of phones share.** Before you put `resproxy` or `mobproxy` in `BLOCK`, run them for a week with `ACTION` on `log`.
- **`hosting` stops webhooks and some crawlers.** Name the webhooks' folder in `ALLOW_PATHS`. A crawler whose owner vouches for its address gets in, if your key's answers have the `bot` object. If they don't, put the ranges your search engines publish in `ALLOW_IPS`.

## Settings

These are environment variables, under **Settings** > **Environment Variables** in your Vercel project. A change needs a redeploy.

| Variable | Default | What it does |
| --- | --- | --- |
| `VPNDETECTION_API_KEY` | | your key |
| `BLOCK` | `vpn,tor` | the signals to act on. Set to nothing, it acts on nobody |
| `ACTION` | `block` | `block` refuses with a `403`, `log` lets the visitor in, marked |
| `ALLOW_PATHS` | | path prefixes to skip, such as `/webhooks/, /robots.txt` |
| `ALLOW_IPS` | | addresses and ranges that are never checked, such as `203.0.113.7, 2001:db8::/32` |
| `BLOCK_MESSAGE` | | your own sentence for a refused visitor |
| `FORWARD` | `true` | whether your app gets the answer |
| `FAIL_CLOSED` | `false` | `true` refuses whoever couldn't be looked up |
| `TIMEOUT_MS` | `2500` | the longest a lookup may hold up a request |
| `CACHE_TTL` | `3600` | how many seconds an answer is kept |

If your app has a `basePath`, leave it out of `ALLOW_PATHS`. A path has to stay inside the prefix that `ALLOW_PATHS` names. `/webhooks/..%2Fadmin` is checked although it starts with an allowed prefix, and `/webhooks/group%2Fproject` isn't.

If a request carries `X-Original-URL`, `X-Rewrite-URL`, `X-Script-Name`, `SCRIPT_NAME` or `PATH_INFO`, your server may serve a different page. In that case `ALLOW_PATHS` doesn't skip the check. An address in `ALLOW_IPS` still goes through.

## Costs and failures

Each running copy of the proxy remembers an address for an hour, so a visitor who opens ten pages costs one lookup, or a few on a busy site. Next.js's own files under `/_next` are never looked up. Your files in `public/` are, because `/blog/a.png` can just as well be a page. Put their folder in `ALLOW_PATHS` if you don't want that.

When there is no answer, the visitor gets in and `error` says why: `network` if none came in time, `quota_exceeded` once your quota is used, `unauthorized` for a key that was refused. After three lookups in a row without an answer, or one that says the key or the quota is no good, the proxy stops asking for half a minute, so an outage doesn't slow every page down. A setting whose value makes no sense turns the whole check off. The template's page names the setting, and the log says what's wrong with it.

## What it sends

Your key and the visitor's address go to `https://api.vpndetection.io`. The page, the cookies and everything else about the request stay in your app.

## On your own machine

```bash
git clone https://github.com/vpndetection-io/vercel-plugin.git vpndetection-vercel
cd vpndetection-vercel
npm install
cp .env.example .env.local   # put your key in it
npm run dev
```

You are `127.0.0.1` there, which nobody can look up, so use the visitors at the top of the page. `npm test` builds the app and tests it against a stand-in for the API.

## Other Libraries

There are official VPNDetection client libraries available for many languages including PHP, Python, Go, Java, Ruby, and many popular frameworks such as Django, Rails, and Laravel. See our GitHub at https://github.com/vpndetection-io for more.

## About VPNDetection

VPN Detection API: Accurate anonymity detection identifying VPNs, residential proxies, hosting servers, Tor nodes, CDNs, relays and more.

[<picture><source media="(prefers-color-scheme: dark)" srcset="https://s3.vpndetection.io/vpndetection-public/brand/logo-dark.svg"><img src="https://s3.vpndetection.io/vpndetection-public/brand/logo.svg" alt="VPNDetection" height="40"/></picture>](https://vpndetection.io/?utm_source=readme&utm_medium=referral&utm_campaign=vercel-plugin)

## License

This project is licensed under the [MIT License](LICENSE).

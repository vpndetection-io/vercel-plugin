import * as z from 'zod/mini';

import { inRanges, parseRange, type Range } from './address.ts';

/** What `BLOCK` can name: each is one flag of a lookup answer. */
export const SIGNALS = [
    'vpn', 'tor', 'pubproxy', 'resproxy', 'mobproxy', 'dcproxy', 'ispproxy', 'hosting', 'relay', 'smtp',
] as const;
export type Signal = (typeof SIGNALS)[number];

export const ACTIONS = ['block', 'log'] as const;
export type Action = (typeof ACTIONS)[number];

/** Every setting by its name, as the platform hands it over: a string, or nothing where it isn't set. */
export type Env = Record<string, string | undefined>;

export interface Settings {
    apiKey: string;
    baseUrl?: string;
    block: Signal[];
    action: Action;
    allowIps: Range[];
    allowPaths: string[];
    blockMessage?: string;
    failClosed: boolean;
    forward: boolean;
    timeoutMs: number;
    /** How long an answer is kept, in seconds. */
    cacheTtl: number;
}

export type Parsed = { ok: true; settings: Settings } | { ok: false; problems: string[] };

const schema = z.object({
    VPNDETECTION_API_KEY: field((v, fail) => {
        if (v === '') {
            return fail('is not set');
        }
        // A key copied out of a document can bring a curly quote or an invisible space along.
        return /^[!-~]+$/.test(v) ? v : fail('holds a character no key has: copy it again from the console');
    }),
    VPNDETECTION_BASE_URL: field((v, fail) => {
        if (v === '') {
            return undefined;
        }
        // The SDK refuses one as it starts, which would fail every request. Never repeated here: a page shows these words.
        if (holdsLogin(v)) {
            return fail('holds a user name or a password, which a lookup cannot send');
        }
        return /^https?:\/\/[^/\s]+/.test(v) ? v : fail(`is "${v}", not an http or https URL`);
    }),
    BLOCK: field((v, fail) => split(v).map((e) => {
        const signal = SIGNALS.find((s) => s === e.toLowerCase());
        return signal ?? fail(`names "${e}", which is none of ${SIGNALS.join(', ')}`);
    }), 'vpn,tor'),
    ACTION: field((v, fail) => {
        const action = ACTIONS.find((a) => a === (v.toLowerCase() || 'block'));
        return action ?? fail(`is "${v}", not ${ACTIONS.join(' or ')}`);
    }),
    ALLOW_IPS: field((v, fail) => split(v).map((e) => {
        return parseRange(e) ?? fail(`names "${e}", which is not an address or a range`);
    })),
    ALLOW_PATHS: field((v, fail) => split(v).map((e) => {
        return e.startsWith('/') ? e : fail(`names "${e}", which does not start with a slash`);
    })),
    BLOCK_MESSAGE: field((v) => (v === '' ? undefined : v)),
    FAIL_CLOSED: flag(false),
    FORWARD: flag(true),
    TIMEOUT_MS: whole(2500, 100, 30_000),
    CACHE_TTL: whole(3600, 0, 86_400),
});

/** The name of every setting. */
export const SETTINGS: readonly string[] = Object.keys(schema.shape);

/** The settings these values hold, or every problem with them, each opening with the setting's name. */
export function parseSettings(env: Env): Parsed {
    const parsed = schema.safeParse(env);
    if (!parsed.success) {
        return {
            ok: false,
            problems: parsed.error.issues.map((issue) => `${String(issue.path[0] ?? '')} ${issue.message}`),
        };
    }
    const v = parsed.data;
    return {
        ok: true,
        settings: {
            apiKey: v.VPNDETECTION_API_KEY,
            baseUrl: v.VPNDETECTION_BASE_URL,
            block: [...new Set(v.BLOCK)],
            action: v.ACTION,
            allowIps: v.ALLOW_IPS,
            allowPaths: v.ALLOW_PATHS,
            blockMessage: v.BLOCK_MESSAGE,
            failClosed: v.FAIL_CLOSED,
            forward: v.FORWARD,
            timeoutMs: v.TIMEOUT_MS,
            cacheTtl: v.CACHE_TTL,
        },
    };
}

// A step up or in place, with either slash, with the semicolon a Java server ends a part of a path at, and with the marks
// a path itself ends at. A NUL stands here for any control character, space or DEL: nothing to one server and the end of the
// path to another, so it may stand between any two characters and after the last.
const DOTS = /(?:^|[/\\])\0?\.\0?\.?\0?(?:[/\\;?#\0]|$)/;
const ESCAPE = /%\0?([0-9a-f])\0?([0-9a-f])/gi;
const WIDE_ESCAPE = /%\0?u((?:\0?[0-9a-f]){4})/gi;

// The characters that NFKC or Windows folds to ASCII, in UTF-8's bytes, beside the full-width ones.
const LOOK_ALIKES: Record<string, string> = {
    '\xe2\x80\xa4': '.', '\xe2\x80\xa5': '..', '\xef\xb8\xb0': '..', '\xef\xb9\x92': '.',
    '\xe2\x81\x84': '/', '\xe2\x88\x95': '/', '\xe2\x88\x96': '\\', '\xef\xb9\xa8': '\\', '\xc2\xa5': '\\', '\xe2\x82\xa9': '\\',
    '\xcd\xbe': ';', '\xef\xb9\x94': ';', '\xef\xb9\x96': '?', '\xef\xb9\x9f': '#', '\xef\xb9\xaa': '%',
};
const LOOK_ALIKE = new RegExp(Object.keys(LOOK_ALIKES).join('|'), 'g');
const FULL_WIDTH = /\xef(?:\xbc([\x81-\xbf])|\xbd([\x80-\x9e]))/g;

// ASCII in more bytes of UTF-8 than it takes, `%c0%ae`, as a server reads it that checks neither the length nor that the
// later bytes are later bytes: `%e0%40%ae` is a dot too.
const NONE = '\\0?[\\0@\\x80\\xc0]';
const HIGH = '\\0?([\\0\\x01@A\\x80\\x81\\xc0\\xc1])';
const OVERLONG = new RegExp(
    `(?:([\\xc0\\xc1])|\\xe0${HIGH}|\\xf0${NONE}${HIGH}|\\xf8(?:${NONE}){2}${HIGH}|\\xfc(?:${NONE}){3}${HIGH})\\0?([^\\0])`, 'g');

/** A path with every odd spelling of an ASCII character that some server still reads as one put as that character. */
function fold(text: string): string {
    return text
        .replace(WIDE_ESCAPE, (_, hex: string) => bytes(String.fromCharCode(parseInt(hex.replaceAll('\0', ''), 16))))
        .replace(LOOK_ALIKE, (found) => LOOK_ALIKES[found] ?? found)
        .replace(FULL_WIDTH, (_, low?: string, high?: string) =>
            String.fromCharCode(low === undefined ? high!.charCodeAt(0) - 0x20 : low.charCodeAt(0) - 0x60))
        .replace(OVERLONG, (_, ...found: (string | undefined)[]) => {
            const high = found.slice(0, 5).find((byte) => byte !== undefined)!;
            return String.fromCharCode((high.charCodeAt(0) & 1) << 6 | found[5]!.charCodeAt(0) & 0x3f);
        });
}

/** Text with each character past `\xff` as its bytes in UTF-8, since a platform hands over a path's raw ones either way. */
function bytes(text: string): string {
    return text.replace(/[^\0-\xff]/gu, (character) => String.fromCharCode(...new TextEncoder().encode(character)));
}

/**
 * Whether what follows an allowed path can lead out of it: `/webhooks/..%2Fadmin` is `/admin` to many servers, and
 * `/webhooks/..%252Fadmin` where a proxy and an app each decode it once. An escape that hides no step is let be, and so is
 * a look-alike in a file's name.
 */
function leadsOut(rest: string): boolean {
    let texts = [bytes(rest)];
    for (let round = 0; round < 4; round++) {
        const next = new Set<string>();
        for (const blanked of texts) {
            const text = blanked.replace(/[\0- \x7f]+/g, '\0');
            // One server folds what the next takes as it stands, so both readings go on.
            for (const read of new Set([text, fold(text)])) {
                if (DOTS.test(read)) {
                    return true;
                }
                const decoded = read.replace(ESCAPE, (_, high: string, low: string) => String.fromCharCode(parseInt(high + low, 16)));
                if (decoded !== text) {
                    next.add(decoded);
                }
            }
        }
        if (next.size === 0) {
            return false;
        }
        texts = [...next];
    }
    return true;
}

/**
 * Whether `ALLOW_IPS` or `ALLOW_PATHS` keeps a request to `url`, or to a path alone, from being looked up. It is judged as
 * the platform hands it over, unparsed where it can be: `/webhooks//../admin` parses to `/webhooks/admin`, and a server
 * that merges slashes first reads `/admin`. What an allowed path itself holds is the owner's word, so only what follows it
 * is judged, a raw `#` and what comes after it included, since some servers keep one in a path.
 */
export function isAllowed(settings: Settings, ip: string | undefined, url: string): boolean {
    const path = url.replace(/^[a-z][a-z0-9+.-]*:\/\/[^/?#\\]*/i, '').replace(/\?.*$/s, '');
    return settings.allowPaths.some((prefix) => path.startsWith(prefix) && !leadsOut(path.slice(prefix.length)))
        || (ip !== undefined && inRanges(ip, settings.allowIps));
}

// One setting: its text, trimmed, parsed by `parse`, which reports a problem through `fail`. One that isn't set at all reads
// as `unset`, and one set to nothing as nothing, so an empty `BLOCK` acts on no signal.
function field<T>(parse: (value: string, fail: (message: string) => never) => T, unset = '') {
    return z.pipe(z.optional(z.string()), z.transform((raw: string | undefined, ctx) => {
        const fail = (message: string): never => {
            ctx.issues.push({ code: 'custom', input: raw, message: message });
            return z.NEVER;
        };
        return parse((raw ?? unset).trim(), fail);
    }));
}

// A login in a base URL, with a slash in its password or no scheme in front too, so that no message repeats one. An `@` in a
// URL's path is none.
function holdsLogin(baseUrl: string): boolean {
    if (!baseUrl.includes('@')) {
        return false;
    }
    try {
        const url = new URL(baseUrl);
        return !/^https?:$/.test(url.protocol) || url.username !== '' || url.password !== '';
    } catch {
        return true;
    }
}

function flag(fallback: boolean) {
    return field((v, fail) => {
        const lower = v.toLowerCase();
        if (lower === '') {
            return fallback;
        }
        return lower === 'true' || lower === 'false' ? lower === 'true' : fail(`is "${v}", not true or false`);
    });
}

function whole(fallback: number, min: number, max: number) {
    return field((v, fail) => {
        if (v === '') {
            return fallback;
        }
        const n = Number(v);
        return Number.isInteger(n) && n >= min && n <= max
            ? n
            : fail(`is "${v}", not a whole number from ${min} to ${max}`);
    });
}

function split(text: string): string[] {
    return text.split(/[\s,]+/).filter((e) => e !== '');
}

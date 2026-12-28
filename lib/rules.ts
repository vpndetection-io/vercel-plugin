import type { Result } from 'vpndetection';
import {
    matchesCondition, missingMembers, type BlockCondition, type Lookup,
} from 'vpndetection/middleware';

import type { Settings, Signal } from './config.ts';

/** What the rules made of one visitor. */
export interface Verdict {
    /** Whether the visitor matched a rule. */
    matched: boolean;
    /**
     * What matched: the signals `BLOCK` names, or `unavailable` when the lookup failed while `FAIL_CLOSED` is true.
     */
    signals: string[];
    /** Why a visitor who would have matched was let through. */
    exempt?: 'verified-bot';
}

/**
 * Judge one visitor's lookup against the settings. `warn` hears of a signal the answer lacks because your plan doesn't
 * include it, which never matches; a lookup that failed is the SDK's to log, bar a bad request. A bot whose operator vouches for
 * its address is never refused for where it comes from, since search engines crawl from hosting networks. Where the plan
 * doesn't say who they are, `warn` hears that `hosting` can catch them.
 */
export function judge(lookup: Lookup, settings: Settings, warn: (message: string) => void): Verdict {
    const result = lookup.result;
    if (result === undefined) {
        // The SDK keeps quiet about a bad request, since elsewhere a visitor can cause one. Here the address is the
        // platform's own. It says a 404 itself, and one with no status was never sent. An app run off its platform can take
        // the address from the visitor, who writes what they like in a zone.
        const status = lookup.error?.kind === 'bad_request' ? lookup.error.status : undefined;
        if (status !== undefined && status !== 404 && !lookup.ip?.includes('%')) {
            warn(`a lookup was answered with ${status}, which the API never does to an address, so visitors are not being `
                + 'checked: is VPNDETECTION_BASE_URL right?');
        }
        return settings.failClosed
            ? { matched: true, signals: ['unavailable'] }
            : { matched: false, signals: [] };
    }
    // Private and reserved addresses are answered by the SDK itself, with nothing to match.
    if (result.isBogon === true) {
        return { matched: false, signals: [] };
    }
    if (result.isHosting !== undefined && result.bot === undefined && settings.block.includes('hosting')) {
        warn('your plan\'s answers don\'t say which crawlers are genuine, so BLOCK\'s hosting can refuse a search engine: '
            + 'name its ranges in ALLOW_IPS');
    }
    const signals = settings.block.filter((signal) => {
        const term = termFor(signal, result);
        if (term === null) {
            return false;
        }
        const gaps = missingMembers(term, result);
        if (gaps.length > 0) {
            warn(`BLOCK names ${signal}, but your plan's answers don't include ${gaps.join(', ')}, so it never matches`);
            return false;
        }
        return matchesCondition(term, result);
    });
    if (signals.length > 0 && result.bot?.verified === true) {
        return { matched: false, signals: [], exempt: 'verified-bot' };
    }
    return { matched: signals.length > 0, signals: signals };
}

// Many addresses of iCloud Private Relay and company gateways are on hosting networks or seen in proxy pools as well, so
// neither counts against a relay: `relay` alone says what becomes of its people.
const NOT_FOR_RELAYS: ReadonlySet<Signal> = new Set(['hosting', 'pubproxy', 'resproxy', 'mobproxy', 'dcproxy', 'ispproxy']);

function termFor(signal: Signal, result: Result): BlockCondition | null {
    if (result.isRelay === true && NOT_FOR_RELAYS.has(signal)) {
        return null;
    }
    switch (signal) {
    case 'vpn':
        return { isVpn: true };
    case 'tor':
        return { isTor: true };
    case 'pubproxy':
        return { isPubproxy: true };
    case 'resproxy':
        return { isResproxy: true };
    case 'mobproxy':
        return { isMobproxy: true };
    case 'dcproxy':
        return { isDcproxy: true };
    case 'ispproxy':
        return { isIspproxy: true };
    case 'hosting':
        return { isHosting: true };
    case 'relay':
        return { isRelay: true };
    case 'smtp':
        return { isSmtp: true };
    }
}

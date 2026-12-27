import { headers } from 'next/headers';
import Link from 'next/link';

import type { LookupResponse } from 'vpndetection';

import { SIGNALS, type Settings, type Signal } from '../lib/config.ts';
import type { VisitorRecord } from '../lib/record.ts';
import { lookUp, problems, readVisitor, settings } from '../lib/visitor.ts';

// Addresses to try your settings on, beside your own. Each costs one lookup an hour.
const SAMPLES = [
    { id: 'vpn', name: 'VPN', ip: '185.65.134.1' },
    { id: 'tor', name: 'Tor', ip: '171.25.193.25' },
    { id: 'server', name: 'Server', ip: '8.8.8.8' },
] as const;

const SIGNAL_NAMES: Record<Signal, string> = {
    vpn: 'VPN',
    tor: 'Tor',
    pubproxy: 'Public proxy',
    resproxy: 'Residential proxy',
    mobproxy: 'Mobile proxy',
    dcproxy: 'Datacenter proxy',
    ispproxy: 'ISP proxy',
    hosting: 'Server',
    relay: 'Privacy relay',
    smtp: 'Mail server',
};

export default async function Page({ searchParams }: { searchParams: Promise<{ visitor?: string | string[] }> }) {
    const { visitor: picked } = await searchParams;
    const sample = SAMPLES.find((s) => s.id === picked);
    const visitor = sample === undefined ? readVisitor(await headers()) : await lookUp(sample.ip);

    return (
        <main>
            <header className="intro">
                <p className="eyebrow">Next.js + VPNDetection</p>
                <h1>What is this visitor behind?</h1>
                <p className="lede">
                    <code>proxy.ts</code> asked before this page rendered. It refuses whoever <code>BLOCK</code> names,
                    and your pages and routes read the answer for everybody else.
                </p>
            </header>
            <nav className="tabs" aria-label="Visitor to show">
                <Tab href="/" current={sample === undefined}>You</Tab>
                {SAMPLES.map((s) => (
                    <Tab key={s.id} href={`/?visitor=${s.id}`} current={s === sample}>{s.name}</Tab>
                ))}
            </nav>
            {problems.length > 0 ? <Problems /> : <Visitor visitor={visitor} />}
            {settings === undefined ? null : <><Usage visitor={visitor} /><Choices settings={settings} /></>}
        </main>
    );
}

function Tab({ href, current, children }: { href: string; current: boolean; children: string }) {
    return <Link href={href} scroll={false} prefetch={false} aria-current={current ? 'page' : undefined}>{children}</Link>;
}

function Visitor({ visitor }: { visitor: VisitorRecord | undefined }) {
    if (visitor === undefined) {
        return (
            <section className="card">
                <p>Nobody looked this visitor up, or the answer stayed in the proxy: the address or the path is on an allow list, or <code>FORWARD</code> is <code>false</code>.</p>
            </section>
        );
    }
    const answer = visitor.result;
    return (
        <section className="card" aria-labelledby="visitor">
            <div className="summary">
                <h2 id="visitor" className="address" translate="no">{visitor.ip ?? 'Unknown address'}</h2>
                <Outcome visitor={visitor} />
            </div>
            {answer === undefined
                ? <p className="note">No answer came (<code>{visitor.error}</code>), so the visitor gets in unless <code>FAIL_CLOSED</code> is <code>true</code>.</p>
                : <Answer answer={answer} matched={visitor.signals} />}
            <details>
                <summary>The <code>x-vpndetection</code> header</summary>
                <pre tabIndex={0}>{JSON.stringify(visitor, null, 2)}</pre>
            </details>
        </section>
    );
}

function Outcome({ visitor }: { visitor: VisitorRecord }) {
    if (!visitor.matched) {
        return <p className="outcome pass">{visitor.exempt === undefined ? 'Gets in' : 'Gets in, a verified crawler'}</p>;
    }
    const refused = settings?.action === 'block';
    return <p className="outcome match">{refused ? 'Refused' : 'Gets in, marked'}: {visitor.signals.join(', ')}</p>;
}

function Answer({ answer, matched }: { answer: LookupResponse; matched: string[] }) {
    if (answer.is_bogon) {
        return <p className="note">A private address, which is what you have on your own machine, so there was nothing to look up. Pick another visitor above.</p>;
    }
    const { location, asn, company } = answer;
    const place = [location?.city, location?.country_name].filter((part) => part !== undefined && part !== '').join(', ');
    return (
        <>
            <dl>
                <Fact name="Location" value={place === '' ? undefined : `${location?.flag_emoji ?? ''} ${place}`} />
                <Fact name="Network" value={asn === undefined || asn.asn === 0 ? undefined : `AS${asn.asn} ${asn.name}`} />
                <Fact name="Company" value={company?.name} missing={company === undefined} />
                <Fact name="Hostname" value={answer.hostname} />
            </dl>
            <h3>Behind it</h3>
            <ul className="signals">
                {SIGNALS.map((signal) => {
                    const flag = answer[`is_${signal}`];
                    const state = flag === undefined ? 'absent' : (flag ? 'yes' : 'no');
                    const words = { absent: 'not in your plan', yes: 'yes', no: 'no' }[state];
                    return (
                        <li key={signal} data-state={state} data-matched={matched.includes(signal) || undefined}>
                            {SIGNAL_NAMES[signal]}<span className="state">{words}</span>
                        </li>
                    );
                })}
            </ul>
        </>
    );
}

function Fact({ name, value, missing = false }: { name: string; value: string | undefined; missing?: boolean }) {
    const known = value !== undefined && value !== '';
    return (
        <div>
            <dt>{name}</dt>
            <dd className={known ? undefined : 'unknown'}>{known ? value : (missing ? 'Not in your plan' : 'Not known')}</dd>
        </div>
    );
}

function Usage({ visitor }: { visitor: VisitorRecord | undefined }) {
    const answer = visitor?.result;
    const lines = [
        ['visitor?.result?.is_vpn', answer?.is_vpn],
        ['visitor?.result?.is_relay', answer?.is_relay],
        ['visitor?.signals', visitor?.signals],
    ] as const;
    return (
        <section className="card" aria-labelledby="usage">
            <h2 id="usage">Decide in your own code</h2>
            <pre tabIndex={0}><code>
                {'const visitor = readVisitor(await headers());\n\n'}
                {lines.map(([code, value]) => (
                    <span key={code}>{code} <span className="comment">{`// ${JSON.stringify(value)}\n`}</span></span>
                ))}
            </code></pre>
        </section>
    );
}

function Choices({ settings: chosen }: { settings: Settings }) {
    const rows = [
        ['BLOCK', chosen.block.join(', ')],
        ['ACTION', chosen.action],
        ['ALLOW_PATHS', chosen.allowPaths.join(', ')],
        ['FAIL_CLOSED', String(chosen.failClosed)],
    ] as const;
    return (
        <section className="card" aria-labelledby="choices">
            <h2 id="choices">Whom you refuse</h2>
            <p className="note">
                These are environment variables on your Vercel project. Change one, redeploy, and try the visitors above
                again.
            </p>
            <dl className="settings">
                {rows.map(([name, value]) => (
                    <div key={name}>
                        <dt><code translate="no">{name}</code></dt>
                        <dd className={value === '' ? 'unknown' : undefined}>{value === '' ? 'Nothing' : value}</dd>
                    </div>
                ))}
            </dl>
            <p className="links">
                <a href="https://docs.vpndetection.io/integrations/vercel">Every setting</a>
                <a href="https://app.vpndetection.io">Your API key</a>
            </p>
        </section>
    );
}

function Problems() {
    const wrong = problems.map((problem) => problem.split(' ', 1)[0]);
    return (
        <section className="card" aria-labelledby="problems">
            <h2 id="problems">Fix these first</h2>
            <p className="note">Everybody gets in unchecked until these environment variables are right. Your project’s log says what is wrong with each:</p>
            <ul className="problems">{wrong.map((name) => <li key={name}><code translate="no">{name}</code></li>)}</ul>
        </section>
    );
}

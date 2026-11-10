import type { NetworkInterfaceInfo } from 'node:os';
import { describe, expect, it } from 'vitest';
import { addsChapToken, lanAddress } from './vite';

const ipv4 = (address: string, internal = false) => ({ address, family: 'IPv4', internal }) as NetworkInterfaceInfo;

describe('lanAddress', () => {
    const mac = { lo0: [ipv4('127.0.0.1', true)], bridge100: [ipv4('192.168.64.1')], en0: [ipv4('193.157.118.32')], en10: [ipv4('169.254.49.227')] };

    it('is the wifi address, not a virtual machine bridge or link-local address', () => {
        expect(lanAddress(['vite', '--host'], mac, undefined)).toBe('193.157.118.32');
    });

    it('is off without --host, and LIVE_HOST overrides the guess', () => {
        expect(lanAddress(['vite'], mac, undefined)).toBeNull();
        expect(lanAddress(['vite', '--host'], mac, '10.0.0.5')).toBe('10.0.0.5');
        expect(lanAddress(['vite', '--host'], { lo0: [ipv4('127.0.0.1', true)] }, undefined)).toBeNull();
    });
});

describe('addsChapToken', () => {
    const request = (method: string, remoteAddress: string, headers: Record<string, string> = {}) =>
        ({ method, socket: { remoteAddress }, headers: { host: '127.0.0.1:5190', ...headers } });

    it('adds the token to reads the deck makes from this computer', () => {
        expect(addsChapToken(request('GET', '127.0.0.1'))).toBe(true);
        expect(addsChapToken(request('GET', '::1', { 'sec-fetch-site': 'same-origin', origin: 'http://127.0.0.1:5190' }))).toBe(true);
    });

    it('does not add it to writes, to phones on the wifi, or to other websites in the same browser', () => {
        expect(addsChapToken(request('DELETE', '127.0.0.1'))).toBe(false);
        expect(addsChapToken(request('GET', '192.168.68.20'))).toBe(false);
        expect(addsChapToken(request('GET', '127.0.0.1', { 'sec-fetch-site': 'cross-site' }))).toBe(false);
        expect(addsChapToken(request('GET', '127.0.0.1', { origin: 'https://evil.example' }))).toBe(false);
        expect(addsChapToken(request('GET', '127.0.0.1', { origin: 'null' }))).toBe(false);
    });
});

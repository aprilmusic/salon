import { randomBytes, randomInt } from 'crypto'
import { parse, serialize } from 'cookie'
import type { NextApiRequest, NextApiResponse } from 'next'

export const PARTICIPANT_COOKIE = 'ss_token'
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365

export function newParticipantToken() {
    return randomBytes(24).toString('hex')
}

export function newClaimCode() {
    let code = ''
    for (let i = 0; i < 6; i++) {
        code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]
    }
    return code
}

export function normalizeClaimCode(value: string) {
    return value.toUpperCase().replace(/[^A-Z0-9]/g, '')
}

export function readParticipantToken(request: NextApiRequest) {
    const cookies = parse(request.headers.cookie || '')
    return cookies[PARTICIPANT_COOKIE] || null
}

function cookieOptions(maxAge: number) {
    return {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax' as const,
        path: '/',
        maxAge,
    }
}

export function setParticipantCookie(response: NextApiResponse, token: string) {
    response.setHeader(
        'Set-Cookie',
        serialize(PARTICIPANT_COOKIE, token, cookieOptions(ONE_YEAR_SECONDS)),
    )
}

export function clearParticipantCookie(response: NextApiResponse) {
    response.setHeader(
        'Set-Cookie',
        serialize(PARTICIPANT_COOKIE, '', cookieOptions(0)),
    )
}

export function derangement(ids: string[]): Map<string, string> | null {
    if (ids.length < 2) return null
    const copy = [...ids]
    for (let attempt = 0; attempt < 80; attempt++) {
        for (let i = copy.length - 1; i > 0; i--) {
            const j = randomInt(i + 1)
            const swap = copy[i]
            copy[i] = copy[j]
            copy[j] = swap
        }
        const valid = ids.every((id, index) => copy[index] !== id)
        if (valid) {
            return new Map(ids.map((id, index) => [id, copy[index]]))
        }
    }
    return null
}

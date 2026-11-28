import { createHash, timingSafeEqual } from 'crypto'
import { parse, serialize } from 'cookie'
import type { NextApiRequest, NextApiResponse } from 'next'

export const ADMIN_COOKIE_NAME = 'admin_token'
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365

export function adminPassword() {
    return process.env.ADMIN_PASSWORD || 'SALONISGREAT'
}

function sha256(value: string) {
    return createHash('sha256').update(value).digest()
}

export function expectedAdminToken() {
    return sha256(`salon-admin:${adminPassword()}`).toString('hex')
}

function tokensMatch(got: string, expected: string) {
    const left = sha256(got)
    const right = sha256(expected)
    return timingSafeEqual(left, right)
}

export function isAdminRequest(request: NextApiRequest) {
    const cookies = parse(request.headers.cookie || '')
    const token = cookies[ADMIN_COOKIE_NAME]
    if (!token) return false
    return tokensMatch(token, expectedAdminToken())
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

export function setAdminCookie(response: NextApiResponse) {
    response.setHeader(
        'Set-Cookie',
        serialize(ADMIN_COOKIE_NAME, expectedAdminToken(), cookieOptions(ONE_YEAR_SECONDS)),
    )
}

export function clearAdminCookie(response: NextApiResponse) {
    response.setHeader(
        'Set-Cookie',
        serialize(ADMIN_COOKIE_NAME, '', cookieOptions(0)),
    )
}

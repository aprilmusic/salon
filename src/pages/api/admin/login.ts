import type { NextApiRequest, NextApiResponse } from 'next'
import { createHash, timingSafeEqual } from 'crypto'
import { adminPassword, setAdminCookie } from '@/lib/adminAuth'

function samePassword(given: string, expected: string) {
    const left = createHash('sha256').update(given).digest()
    const right = createHash('sha256').update(expected).digest()
    return timingSafeEqual(left, right)
}

export default function handler(request: NextApiRequest, response: NextApiResponse) {
    if (request.method !== 'POST') {
        response.setHeader('Allow', 'POST')
        return response.status(405).end('Method Not Allowed')
    }

    const password = typeof request.body?.password === 'string' ? request.body.password : ''
    if (!samePassword(password, adminPassword())) {
        return response.status(401).json({
            success: false,
            error: { message: 'Wrong password' },
        })
    }

    setAdminCookie(response)
    return response.status(200).json({ success: true })
}

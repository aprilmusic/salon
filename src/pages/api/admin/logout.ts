import type { NextApiRequest, NextApiResponse } from 'next'
import { clearAdminCookie } from '@/lib/adminAuth'

export default function handler(request: NextApiRequest, response: NextApiResponse) {
    if (request.method !== 'POST') {
        response.setHeader('Allow', 'POST')
        return response.status(405).end('Method Not Allowed')
    }

    clearAdminCookie(response)
    return response.status(200).json({ success: true })
}

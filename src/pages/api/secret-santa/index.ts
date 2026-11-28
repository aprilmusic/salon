import { PrismaClient } from '@prisma/client'
import type { NextApiRequest, NextApiResponse } from 'next'
import { z } from 'zod'
import { isAdminRequest } from '@/lib/adminAuth'
import {
    clearParticipantCookie,
    newClaimCode,
    newParticipantToken,
    normalizeClaimCode,
    readParticipantToken,
    setParticipantCookie,
} from '@/lib/secretSanta'

const prisma = new PrismaClient()

const signupSchema = z.object({
    action: z.literal('signup'),
    name: z.string().trim().min(1).max(40),
    wishlist: z.string().trim().max(400).optional().default(''),
})

const claimSchema = z.object({
    action: z.literal('claim'),
    code: z.string().trim().min(1).max(20),
})

const updateSchema = z.object({
    action: z.literal('update'),
    name: z.string().trim().min(1).max(40),
    wishlist: z.string().trim().max(400),
})

const forgetSchema = z.object({
    action: z.literal('forget'),
})

const postSchema = z.discriminatedUnion('action', [
    signupSchema,
    claimSchema,
    updateSchema,
    forgetSchema,
])

export type SecretSantaMe = {
    id: string
    name: string
    wishlist: string
    claimCode: string
}

export type SecretSantaAssignment = {
    name: string
    wishlist: string
}

export type SecretSantaAdminPerson = {
    id: string
    name: string
    wishlist: string
    claimCode: string
    gifteeId: string | null
    gifteeName: string | null
}

export type SecretSantaState = {
    revealed: boolean
    drawn: boolean
    complete: boolean
    count: number
    me: SecretSantaMe | null
    assignment: SecretSantaAssignment | null
    participants?: SecretSantaAdminPerson[]
}

async function createParticipant(name: string, wishlist: string) {
    for (let attempt = 0; attempt < 5; attempt++) {
        try {
            return await prisma.secretSantaParticipant.create({
                data: {
                    name,
                    wishlist,
                    token: newParticipantToken(),
                    claimCode: newClaimCode(),
                },
            })
        } catch (error) {
            if (attempt === 4) throw error
        }
    }
    throw new Error('Could not create a participant')
}

export async function loadSecretSantaState(
    request: NextApiRequest,
    tokenOverride?: string | null,
): Promise<SecretSantaState> {
    const settings = await prisma.secretSantaSettings.upsert({
        where: { id: 'singleton' },
        update: {},
        create: { id: 'singleton' },
    })
    const people = await prisma.secretSantaParticipant.findMany({
        orderBy: { createdAt: 'asc' },
        include: {
            giftee: { select: { id: true, name: true, wishlist: true } },
        },
    })
    const token = tokenOverride === undefined ? readParticipantToken(request) : tokenOverride
    const me = token ? people.find((person) => person.token === token) ?? null : null
    const admin = isAdminRequest(request)
    const complete = people.length >= 2 && people.every((person) => person.gifteeId)

    return {
        revealed: settings.revealed,
        drawn: Boolean(settings.drawnAt),
        complete,
        count: people.length,
        me: me
            ? {
                id: me.id,
                name: me.name,
                wishlist: me.wishlist,
                claimCode: me.claimCode,
            }
            : null,
        assignment: settings.revealed && me?.giftee
            ? { name: me.giftee.name, wishlist: me.giftee.wishlist }
            : null,
        ...(admin
            ? {
                participants: people.map((person) => ({
                    id: person.id,
                    name: person.name,
                    wishlist: person.wishlist,
                    claimCode: person.claimCode,
                    gifteeId: person.gifteeId,
                    gifteeName: person.giftee?.name ?? null,
                })),
            }
            : {}),
    }
}

export default async function handler(request: NextApiRequest, response: NextApiResponse) {
    try {
        if (request.method === 'GET') {
            const state = await loadSecretSantaState(request)
            return response.status(200).json({ success: true, state })
        }

        if (request.method !== 'POST') {
            response.setHeader('Allow', ['GET', 'POST'])
            return response.status(405).end('Method Not Allowed')
        }

        const body = postSchema.parse(request.body)
        let tokenOverride: string | null | undefined

        if (body.action === 'signup') {
            const person = await createParticipant(body.name, body.wishlist)
            setParticipantCookie(response, person.token)
            tokenOverride = person.token
        } else if (body.action === 'claim') {
            const code = normalizeClaimCode(body.code)
            const person = await prisma.secretSantaParticipant.findUnique({
                where: { claimCode: code },
            })
            if (!person) {
                return response.status(404).json({
                    success: false,
                    error: { message: 'That code does not match anyone.' },
                })
            }
            setParticipantCookie(response, person.token)
            tokenOverride = person.token
        } else if (body.action === 'update') {
            const token = readParticipantToken(request)
            const person = token
                ? await prisma.secretSantaParticipant.findUnique({ where: { token } })
                : null
            if (!person) {
                return response.status(401).json({
                    success: false,
                    error: { message: 'Sign up again to edit your wishlist.' },
                })
            }
            await prisma.secretSantaParticipant.update({
                where: { id: person.id },
                data: { name: body.name, wishlist: body.wishlist },
            })
        } else if (body.action === 'forget') {
            clearParticipantCookie(response)
            tokenOverride = null
        }

        const state = await loadSecretSantaState(request, tokenOverride)
        return response.status(200).json({ success: true, state })
    } catch (error) {
        console.error('Secret santa request failed:', error)
        if (error instanceof z.ZodError) {
            return response.status(400).json({
                success: false,
                error: { message: 'Check the name and wishlist and try again.' },
            })
        }
        return response.status(500).json({
            success: false,
            error: { message: 'Secret santa is unavailable right now.' },
        })
    } finally {
        await prisma.$disconnect()
    }
}

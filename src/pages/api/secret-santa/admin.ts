import { PrismaClient } from '@prisma/client'
import type { NextApiRequest, NextApiResponse } from 'next'
import { z } from 'zod'
import { isAdminRequest } from '@/lib/adminAuth'
import { derangement, newClaimCode, newParticipantToken } from '@/lib/secretSanta'
import { loadSecretSantaState } from './index'

const prisma = new PrismaClient()

const revealSchema = z.object({
    action: z.literal('reveal'),
    revealed: z.boolean(),
})

const drawSchema = z.object({ action: z.literal('draw') })
const clearSchema = z.object({ action: z.literal('clear') })

const addSchema = z.object({
    action: z.literal('add'),
    name: z.string().trim().min(1).max(40),
    wishlist: z.string().trim().max(400).optional().default(''),
})

const editSchema = z.object({
    action: z.literal('edit'),
    id: z.string().min(1),
    name: z.string().trim().min(1).max(40),
    wishlist: z.string().trim().max(400),
})

const removeSchema = z.object({
    action: z.literal('remove'),
    id: z.string().min(1),
})

const assignSchema = z.object({
    action: z.literal('assign'),
    id: z.string().min(1),
    gifteeId: z.string().min(1).nullable(),
})

const bodySchema = z.discriminatedUnion('action', [
    revealSchema,
    drawSchema,
    clearSchema,
    addSchema,
    editSchema,
    removeSchema,
    assignSchema,
])

async function ensureSettings() {
    return prisma.secretSantaSettings.upsert({
        where: { id: 'singleton' },
        update: {},
        create: { id: 'singleton' },
    })
}

export default async function handler(request: NextApiRequest, response: NextApiResponse) {
    if (request.method !== 'POST') {
        response.setHeader('Allow', 'POST')
        return response.status(405).end('Method Not Allowed')
    }
    if (!isAdminRequest(request)) {
        return response.status(401).json({ success: false, error: { message: 'Unauthorized' } })
    }

    try {
        const body = bodySchema.parse(request.body)
        await ensureSettings()

        if (body.action === 'reveal') {
            await prisma.secretSantaSettings.update({
                where: { id: 'singleton' },
                data: { revealed: body.revealed },
            })
        } else if (body.action === 'draw') {
            const people = await prisma.secretSantaParticipant.findMany({ select: { id: true } })
            const pairs = derangement(people.map((person) => person.id))
            if (!pairs) {
                return response.status(400).json({
                    success: false,
                    error: { message: 'Need at least two people, and nobody can be left with themselves.' },
                })
            }
            await prisma.$transaction(async (tx) => {
                await tx.secretSantaParticipant.updateMany({ data: { gifteeId: null } })
                for (const [id, gifteeId] of pairs) {
                    await tx.secretSantaParticipant.update({
                        where: { id },
                        data: { gifteeId },
                    })
                }
                await tx.secretSantaSettings.update({
                    where: { id: 'singleton' },
                    data: { drawnAt: new Date(), revealed: false },
                })
            })
        } else if (body.action === 'clear') {
            await prisma.$transaction([
                prisma.secretSantaParticipant.updateMany({ data: { gifteeId: null } }),
                prisma.secretSantaSettings.update({
                    where: { id: 'singleton' },
                    data: { drawnAt: null, revealed: false },
                }),
            ])
        } else if (body.action === 'add') {
            await prisma.secretSantaParticipant.create({
                data: {
                    name: body.name,
                    wishlist: body.wishlist,
                    token: newParticipantToken(),
                    claimCode: newClaimCode(),
                },
            })
        } else if (body.action === 'edit') {
            await prisma.secretSantaParticipant.update({
                where: { id: body.id },
                data: { name: body.name, wishlist: body.wishlist },
            })
        } else if (body.action === 'remove') {
            await prisma.secretSantaParticipant.delete({ where: { id: body.id } })
        } else if (body.action === 'assign') {
            if (body.gifteeId === body.id) {
                return response.status(400).json({
                    success: false,
                    error: { message: 'Nobody can be assigned to themselves.' },
                })
            }
            if (body.gifteeId) {
                const giftee = await prisma.secretSantaParticipant.findUnique({
                    where: { id: body.gifteeId },
                })
                if (!giftee) {
                    return response.status(404).json({
                        success: false,
                        error: { message: 'That person is not in the drawing.' },
                    })
                }
                await prisma.secretSantaParticipant.updateMany({
                    where: { gifteeId: body.gifteeId, NOT: { id: body.id } },
                    data: { gifteeId: null },
                })
            }
            await prisma.secretSantaParticipant.update({
                where: { id: body.id },
                data: { gifteeId: body.gifteeId },
            })
            if (body.gifteeId) {
                await prisma.secretSantaSettings.update({
                    where: { id: 'singleton' },
                    data: { drawnAt: new Date() },
                })
            }
        }

        const state = await loadSecretSantaState(request)
        return response.status(200).json({ success: true, state })
    } catch (error) {
        console.error('Secret santa admin failed:', error)
        if (error instanceof z.ZodError) {
            return response.status(400).json({
                success: false,
                error: { message: 'That change could not be saved.' },
            })
        }
        return response.status(500).json({
            success: false,
            error: { message: 'Could not update secret santa.' },
        })
    } finally {
        await prisma.$disconnect()
    }
}

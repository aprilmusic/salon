const { PrismaClient } = require('@prisma/client')

const databaseUrl = process.env.DATABASE_URL || ''
if (!/localhost|127\.0\.0\.1/.test(databaseUrl)) {
    console.error('Refusing to seed a database that is not on localhost.')
    process.exit(1)
}

const prisma = new PrismaClient()

async function main() {
    await prisma.performance.deleteMany()
    await prisma.concert.deleteMany()
    await prisma.secretSantaParticipant.deleteMany()
    await prisma.secretSantaSettings.deleteMany()

    await prisma.concert.create({
        data: {
            name: 'Salon 23',
            date: new Date('2026-12-19T12:00:00.000Z'),
            passcode: 'cocoa',
            frozen: false,
            featured: false,
            videoLink: 'https://example.com/salon-23',
            performances: {
                create: [
                    { title: 'Nocturne #7', composer: 'Frédéric Chopin', performers: 'April Chen', order: '0001000.000' },
                    { title: "What's Up", composer: '4 Non Blondes', performers: 'Emily Shin and Ashwini', order: '0002000.000' },
                    { title: 'Linger', composer: 'The Cranberries', performers: 'Emily Shin and Ashwini', order: '0003000.000' },
                    { title: 'Work in Progress', composer: 'Rohan and Eli', performers: 'Rohan and Eli', order: '0004000.000' },
                ],
            },
        },
    })

    await prisma.concert.create({
        data: {
            name: 'Salon 22',
            date: new Date('2026-10-25T00:00:00.000Z'),
            passcode: 'guitars',
            frozen: true,
            featured: false,
            performances: {
                create: [
                    { title: 'Moon River', composer: 'Henry Mancini', performers: 'April Chen', order: '0001000.000' },
                    { title: 'Cherry Wine', composer: 'Hozier', performers: 'Emily Shin', order: '0002000.000' },
                ],
            },
        },
    })

    await prisma.secretSantaSettings.create({
        data: { id: 'singleton', revealed: false },
    })

    await prisma.secretSantaParticipant.createMany({
        data: [
            {
                name: 'April',
                wishlist: 'A mug that stays warm through a whole salon',
                token: 'seed-token-april',
                claimCode: 'APRIL7',
            },
            {
                name: 'Rohan',
                wishlist: 'A tin of guitar picks',
                token: 'seed-token-rohan',
                claimCode: 'ROHAN4',
            },
            {
                name: 'Emily',
                wishlist: 'Sheet music and new strings',
                token: 'seed-token-emily',
                claimCode: 'EMILY2',
            },
            {
                name: 'Eli',
                wishlist: 'Hot cocoa and a scarf',
                token: 'seed-token-eli',
                claimCode: 'ELI123',
            },
        ],
    })

    console.log('Seeded local concerts and secret santa.')
}

main()
    .catch((error) => {
        console.error(error)
        process.exit(1)
    })
    .finally(async () => {
        await prisma.$disconnect()
    })

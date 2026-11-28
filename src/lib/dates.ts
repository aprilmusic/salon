const DAY = /^(\d{4})-(\d{2})-(\d{2})/

export function concertDateFromInput(value: string): Date {
    const match = DAY.exec(value.trim())
    if (!match) {
        throw new Error('Date must be a calendar day')
    }
    const year = Number(match[1])
    const month = Number(match[2])
    const day = Number(match[3])
    const date = new Date(Date.UTC(year, month - 1, day, 12, 0, 0, 0))
    if (
        date.getUTCFullYear() !== year ||
        date.getUTCMonth() !== month - 1 ||
        date.getUTCDate() !== day
    ) {
        throw new Error('Date must be a real calendar day')
    }
    return date
}

export function concertDateInputValue(value: string): string {
    const date = concertDateFromInput(value.slice(0, 10))
    const month = String(date.getUTCMonth() + 1).padStart(2, '0')
    const day = String(date.getUTCDate()).padStart(2, '0')
    return `${date.getUTCFullYear()}-${month}-${day}`
}

export function formatConcertDate(value: string): string {
    const date = concertDateFromInput(value.slice(0, 10))
    return new Intl.DateTimeFormat('en-US', {
        timeZone: 'UTC',
        month: 'numeric',
        day: 'numeric',
        year: 'numeric',
    }).format(date)
}

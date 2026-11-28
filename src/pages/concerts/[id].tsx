import Head from "next/head";
import { Box, Text } from "@chakra-ui/react";
import { Playfair_Display } from "next/font/google";
import Concert from "@/components/Concert";
import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { GetConcertByIdResponse, getConcertByIdResponseSchema } from "../api/concerts/[id]";
import { Spinner } from "@chakra-ui/react"

const playfair = Playfair_Display({
    subsets: ["latin"],
    weight: ["400", "600"],
});

export default function ConcertPage() {
    const [concert, setConcert] = useState<GetConcertByIdResponse | null>(null);
    const [loadError, setLoadError] = useState<string | null>(null);
    const router = useRouter();
    const { id } = router.query;

    useEffect(() => {
        if (!id) return;
        let cancelled = false;
        async function fetchConcert() {
            try {
                const response = await fetch('/api/concerts/' + id);
                const data = await response.json();
                const parsed = getConcertByIdResponseSchema.parse(data);
                if (cancelled) return;
                setConcert(parsed);
                if (!parsed.success) setLoadError(parsed.error.message);
            } catch (error) {
                console.error('Error fetching concert:', error);
                if (!cancelled) setLoadError('Could not load this concert.');
            }
        }
        fetchConcert();
        return () => {
            cancelled = true;
        };
    }, [id]);

    return (
        <Box
            as="main"
            minH="100vh"
            bg="var(--background)"
            className={playfair.className}
        >
            <Head>
                <title>{concert?.success ? `${concert.result.name} · SFSalon.art` : 'Concert · SFSalon.art'}</title>
            </Head>
            <div className="content-container">
                <Box py={4} px={3}>
                    {concert?.success ? (
                        <Concert concert={concert.result} />
                    ) : (
                        <Box minH="50vh" display="flex" alignItems="center" justifyContent="center">
                            {loadError ? <Text textAlign="center">{loadError}</Text> : <Spinner />}
                        </Box>
                    )}
                </Box>
            </div>
        </Box>
    );
}


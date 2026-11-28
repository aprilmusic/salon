import Head from "next/head";
import { Great_Vibes, Playfair_Display } from "next/font/google";
import Concert from "@/components/Concert";
import { Box, Text } from "@chakra-ui/react";
import { useEffect, useState } from "react";
import { GetLatestConcertResponse, getLatestConcertResponseSchema } from "./api/concerts/latest";
import { Spinner } from "@chakra-ui/react"
import { useAdmin } from "@/lib/hooks/useAdmin";

const greatVibes = Great_Vibes({
  subsets: ["latin"],
  weight: ["400"],
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "600"],
});

export default function Home() {
  const [concert, setConcert] = useState<GetLatestConcertResponse | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const { isAdmin } = useAdmin();

  useEffect(() => {
    let cancelled = false;
    async function fetchLatestConcert() {
      try {
        const response = await fetch('/api/concerts/latest');
        const data = await response.json();
        const parsed = getLatestConcertResponseSchema.parse(data);
        if (cancelled) return;
        setConcert(parsed);
        if (!parsed.success) setLoadError(parsed.error.message);
      } catch (error) {
        console.error('Error fetching latest concert:', error);
        if (!cancelled) setLoadError('Could not load the concert.');
      }
    }
    fetchLatestConcert();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <>
      <Head>
        <title>SFSalon.art</title>
        <meta name="description" content="Home-brewed concerts in the heart of San Francisco" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <Box
        as="main"
        minH="100vh"
        bg="var(--background)"
        className={playfair.className}
      >
        <div className="content-container">
          <Box py={4} px={3} pt={8}>
            {isAdmin && (
              <div className={`text-4xl mb-2 text-center ${greatVibes.className}`}>🎵</div>
            )}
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
    </>
  );
}

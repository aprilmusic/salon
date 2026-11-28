import Head from "next/head";
import Link from "next/link";
import { FormEvent, useState } from "react";
import { Box, Button, Input, Text } from "@chakra-ui/react";
import { Playfair_Display } from "next/font/google";
import { useAdmin } from "@/lib/hooks/useAdmin";

const playfair = Playfair_Display({
    subsets: ["latin"],
    weight: ["400", "600"],
});

export default function AdminPage() {
    const { isAdmin, checked, revokeAdmin } = useAdmin();
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [pending, setPending] = useState(false);

    async function onSubmit(event: FormEvent) {
        event.preventDefault();
        setPending(true);
        setError("");
        try {
            const response = await fetch("/api/admin/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ password }),
            });
            const data = await response.json();
            if (!response.ok) {
                setError(data.error?.message || "Wrong password");
                setPending(false);
                return;
            }
            window.location.reload();
        } catch {
            setError("Could not sign in.");
            setPending(false);
        }
    }

    return (
        <>
            <Head>
                <title>Admin · SFSalon.art</title>
            </Head>
            <Box as="main" minH="100vh" bg="var(--background)" className={playfair.className}>
                <div className="content-container">
                    <Box px={6} py={10} color="var(--text-primary)">
                        {!checked ? (
                            <Text>Loading...</Text>
                        ) : isAdmin ? (
                            <>
                                <Text fontSize="2xl" mb={4}>You are signed in.</Text>
                                <Box display="flex" flexDirection="column" alignItems="flex-start" gap={3}>
                                    <Link href="/">Home</Link>
                                    <Link href="/concerts">All concerts</Link>
                                    <Link href="/secret-santa">Secret Santa</Link>
                                    <Button
                                        px={3}
                                        alignSelf="flex-start"
                                        onClick={() => {
                                            revokeAdmin().then(() => window.location.reload());
                                        }}
                                    >
                                        Log out
                                    </Button>
                                </Box>
                            </>
                        ) : (
                            <form onSubmit={onSubmit}>
                                <Text fontSize="2xl" mb={4}>Admin</Text>
                                <Text mb={3}>Enter the admin password. This browser stays signed in.</Text>
                                <Input
                                    type="password"
                                    value={password}
                                    onChange={(event) => setPassword(event.target.value)}
                                    paddingLeft={2}
                                    color="var(--text-primary)"
                                    autoComplete="current-password"
                                />
                                {error && (
                                    <Text color="red.500" mt={2}>{error}</Text>
                                )}
                                <Button type="submit" mt={4} px={3} disabled={pending}>
                                    {pending ? "Checking..." : "Sign in"}
                                </Button>
                            </form>
                        )}
                    </Box>
                </div>
            </Box>
        </>
    );
}

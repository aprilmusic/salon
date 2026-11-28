import Head from "next/head";
import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { Press_Start_2P, VT323 } from "next/font/google";
import { PixelScene } from "@/components/secret-santa/PixelScene";
import { useAdmin } from "@/lib/hooks/useAdmin";
import styles from "@/styles/secret-santa.module.css";
import type {
    SecretSantaAdminPerson,
    SecretSantaState,
} from "./api/secret-santa/index";

const pressStart = Press_Start_2P({
    subsets: ["latin"],
    weight: "400",
});

const vt = VT323({
    subsets: ["latin"],
    weight: "400",
});

type StateResponse = {
    success: boolean;
    state?: SecretSantaState;
    error?: { message: string };
};

export default function SecretSantaPage() {
    const { isAdmin } = useAdmin();
    const [state, setState] = useState<SecretSantaState | null>(null);
    const [error, setError] = useState("");
    const [pending, setPending] = useState(false);
    const [name, setName] = useState("");
    const [wishlist, setWishlist] = useState("");
    const [code, setCode] = useState("");

    useEffect(() => {
        let cancelled = false;
        fetch("/api/secret-santa")
            .then((response) => response.json())
            .then((data: StateResponse) => {
                if (cancelled) return;
                if (data.success && data.state) {
                    setState(data.state);
                    setName(data.state.me?.name ?? "");
                    setWishlist(data.state.me?.wishlist ?? "");
                } else {
                    setError(data.error?.message || "Could not load secret santa.");
                }
            })
            .catch(() => {
                if (!cancelled) setError("Could not load secret santa.");
            });
        return () => {
            cancelled = true;
        };
    }, []);

    function applyState(next: SecretSantaState) {
        setState(next);
        setName(next.me?.name ?? "");
        setWishlist(next.me?.wishlist ?? "");
        setError("");
    }

    async function post(url: string, body: unknown) {
        setPending(true);
        setError("");
        try {
            const response = await fetch(url, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(body),
            });
            const data = await response.json() as StateResponse;
            if (!response.ok || !data.success || !data.state) {
                setError(data.error?.message || "That did not work.");
                return;
            }
            applyState(data.state);
        } catch {
            setError("That did not work.");
        } finally {
            setPending(false);
        }
    }

    function onSignup(event: FormEvent) {
        event.preventDefault();
        post("/api/secret-santa", { action: "signup", name, wishlist });
    }

    function onClaim(event: FormEvent) {
        event.preventDefault();
        post("/api/secret-santa", { action: "claim", code });
    }

    function onUpdate(event: FormEvent) {
        event.preventDefault();
        post("/api/secret-santa", { action: "update", name, wishlist });
    }

    return (
        <>
            <Head>
                <title>Secret Santa · SFSalon.art</title>
            </Head>
            <main className={`${styles.page} ${vt.className}`}>
                <div className={styles.wrap}>
                    <Link href="/" className={styles.back}>← salon</Link>
                    <div className={styles.sceneFrame}>
                        <PixelScene />
                    </div>
                    <h1 className={`${styles.title} ${pressStart.className}`}>Secret Santa</h1>
                    <p className={styles.lede}>
                        Snow on the bay, coffee in hand. Sign up, write what you would like,
                        and come back when the drawing is revealed.
                    </p>

                    {!state ? (
                        <section className={styles.panel}>
                            <p className={styles.note}>{error || "Stringing the lights..."}</p>
                        </section>
                    ) : state.me && state.revealed && state.assignment ? (
                        <section className={styles.gift}>
                            <h2 className={pressStart.className}>You have</h2>
                            <p className={`${styles.giftName} ${pressStart.className}`}>{state.assignment.name}</p>
                            <p className={styles.wishlist}>
                                {state.assignment.wishlist || "They kept their wishlist a surprise."}
                            </p>
                            <YourCode code={state.me.claimCode} />
                        </section>
                    ) : state.me ? (
                        <section className={styles.panel}>
                            <h2 className={pressStart.className}>You are in, {state.me.name}</h2>
                            {state.revealed ? (
                                <p className={styles.note}>
                                    The names are out, and yours is still being sorted. An admin can redraw.
                                </p>
                            ) : (
                                <p className={styles.note}>
                                    {state.count} {state.count === 1 ? "person is" : "people are"} in the hat.
                                    Assignments stay hidden until the switch is flipped.
                                </p>
                            )}
                            <form className={styles.stack} onSubmit={onUpdate}>
                                <label className={styles.label} htmlFor="your-name">Name</label>
                                <input id="your-name" className={styles.input} value={name} onChange={(event) => setName(event.target.value)} />
                                <label className={styles.label} htmlFor="your-wish">Wishlist</label>
                                <textarea id="your-wish" className={styles.textarea} value={wishlist} onChange={(event) => setWishlist(event.target.value)} />
                                <div className={styles.row}>
                                    <button className={`${styles.button} ${styles.green}`} disabled={pending} type="submit">Save</button>
                                    <button
                                        className={`${styles.button} ${styles.quiet}`}
                                        type="button"
                                        onClick={() => post("/api/secret-santa", { action: "forget" })}
                                    >
                                        This isn&apos;t me
                                    </button>
                                </div>
                            </form>
                            <YourCode code={state.me.claimCode} />
                            {error && <p className={styles.error}>{error}</p>}
                        </section>
                    ) : (
                        <section className={styles.panel}>
                            <h2 className={pressStart.className}>Join the drawing</h2>
                            <p className={styles.note}>
                                {state.count} {state.count === 1 ? "person is" : "people are"} already in.
                            </p>
                            <form className={styles.stack} onSubmit={onSignup}>
                                <label className={styles.label} htmlFor="signup-name">Your name</label>
                                <input id="signup-name" className={styles.input} value={name} onChange={(event) => setName(event.target.value)} required />
                                <label className={styles.label} htmlFor="signup-wish">Wishlist, optional</label>
                                <textarea id="signup-wish" className={styles.textarea} value={wishlist} onChange={(event) => setWishlist(event.target.value)} />
                                <button className={styles.button} disabled={pending} type="submit">Count me in</button>
                            </form>
                            <form className={styles.stack} onSubmit={onClaim} style={{ marginTop: 16 }}>
                                <label className={styles.label} htmlFor="claim-code">Already signed up? Enter your code</label>
                                <input id="claim-code" className={styles.input} value={code} onChange={(event) => setCode(event.target.value)} />
                                <button className={`${styles.button} ${styles.quiet}`} disabled={pending} type="submit">Find me</button>
                            </form>
                            {error && <p className={styles.error}>{error}</p>}
                        </section>
                    )}

                    {isAdmin && state && (
                        <AdminPanel
                            state={state}
                            pending={pending}
                            error={error}
                            onAction={(body) => post("/api/secret-santa/admin", body)}
                        />
                    )}
                </div>
            </main>
        </>
    );
}

function YourCode({ code }: { code: string }) {
    return (
        <p className={styles.code}>
            Your code is {code}. Use it to open this page on another phone.
        </p>
    );
}

function AdminPanel({
    state,
    pending,
    error,
    onAction,
}: {
    state: SecretSantaState;
    pending: boolean;
    error: string;
    onAction: (body: unknown) => void;
}) {
    const [draftName, setDraftName] = useState("");
    const [draftWish, setDraftWish] = useState("");
    const people = state.participants ?? [];

    return (
        <section className={styles.panel}>
            <h2 className={pressStart.className}>Admin</h2>
            <p className={styles.note}>
                {state.revealed ? "Assignments are visible." : "Assignments are hidden."}
                {state.drawn ? " A drawing exists." : " Nobody has been drawn yet."}
                {state.drawn && !state.complete ? " Someone is still unassigned." : ""}
            </p>
            <div className={styles.row}>
                <button
                    className={`${styles.button} ${styles.green}`}
                    disabled={pending}
                    onClick={() => onAction({ action: "draw" })}
                    type="button"
                >
                    Draw names
                </button>
                <button
                    className={styles.button}
                    disabled={pending}
                    onClick={() => onAction({ action: "reveal", revealed: !state.revealed })}
                    type="button"
                >
                    {state.revealed ? "Hide assignments" : "Reveal assignments"}
                </button>
                <button
                    className={`${styles.button} ${styles.quiet}`}
                    disabled={pending}
                    onClick={() => onAction({ action: "clear" })}
                    type="button"
                >
                    Clear drawing
                </button>
            </div>
            <p className={styles.note}>Drawing again hides the results until you reveal them.</p>
            <div className={styles.people}>
                {people.map((person) => (
                    <PersonRow key={person.id} person={person} people={people} pending={pending} onAction={onAction} />
                ))}
            </div>
            <form
                className={styles.stack}
                style={{ marginTop: 16 }}
                onSubmit={(event) => {
                    event.preventDefault();
                    onAction({ action: "add", name: draftName, wishlist: draftWish });
                    setDraftName("");
                    setDraftWish("");
                }}
            >
                <label className={styles.label} htmlFor="admin-add">Add someone</label>
                <input id="admin-add" className={styles.input} value={draftName} onChange={(event) => setDraftName(event.target.value)} placeholder="Name" required />
                <input className={styles.input} value={draftWish} onChange={(event) => setDraftWish(event.target.value)} placeholder="Wishlist" />
                <button className={styles.button} disabled={pending} type="submit">Add</button>
            </form>
            {error && <p className={styles.error}>{error}</p>}
        </section>
    );
}

function PersonRow({
    person,
    people,
    pending,
    onAction,
}: {
    person: SecretSantaAdminPerson;
    people: SecretSantaAdminPerson[];
    pending: boolean;
    onAction: (body: unknown) => void;
}) {
    const [name, setName] = useState(person.name);
    const [wishlist, setWishlist] = useState(person.wishlist);

    useEffect(() => {
        setName(person.name);
        setWishlist(person.wishlist);
    }, [person.name, person.wishlist]);

    return (
        <div className={styles.person}>
            <div className={styles.stack}>
                <input className={styles.input} value={name} onChange={(event) => setName(event.target.value)} aria-label={`${person.name} name`} />
                <span className={styles.meta}>Code {person.claimCode}</span>
            </div>
            <input className={styles.input} value={wishlist} onChange={(event) => setWishlist(event.target.value)} aria-label={`${person.name} wishlist`} />
            <select
                className={styles.select}
                value={person.gifteeId ?? ""}
                aria-label={`${person.name} assignment`}
                onChange={(event) => onAction({
                    action: "assign",
                    id: person.id,
                    gifteeId: event.target.value || null,
                })}
            >
                <option value="">No assignment</option>
                {people.filter((other) => other.id !== person.id).map((other) => (
                    <option key={other.id} value={other.id}>{other.name}</option>
                ))}
            </select>
            <div className={styles.row}>
                <button
                    className={`${styles.button} ${styles.green}`}
                    type="button"
                    disabled={pending}
                    onClick={() => onAction({ action: "edit", id: person.id, name, wishlist })}
                >
                    Save
                </button>
                <button
                    className={`${styles.button} ${styles.quiet}`}
                    type="button"
                    disabled={pending}
                    onClick={() => onAction({ action: "remove", id: person.id })}
                >
                    Remove
                </button>
            </div>
        </div>
    );
}

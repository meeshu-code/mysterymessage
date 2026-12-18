
"use client";

import React, {
    useCallback,
    useEffect,
    useState,
} from "react";

// Components
import { MessageCard } from "@/components/MessageCard";
import { ShareQrCard } from "@/components/ShareQrCard";

// Shadcn UI
import {
    Button,
    buttonVariants,
} from "@/components/ui/button";

import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";

// Models and types
import { Message } from "@/model/User";
import { acceptMessageSchema } from "@/schemas/acceptMessageSchema";
import { ApiResponse } from "@/types/apiResponse";

import { zodResolver } from "@hookform/resolvers/zod";

import axios, { AxiosError } from "axios";

import {
    Loader2,
    RefreshCcw,
    MessageCircle,
    ShieldCheck,
    Inbox,
} from "lucide-react";

import { User } from "next-auth";
import { useSession } from "next-auth/react";

import { useForm } from "react-hook-form";
import { toast } from "sonner";

import Link from "next/link";
import * as z from "zod";


// ==========================================
// MAIN DASHBOARD COMPONENT
// ==========================================

export default function UserDashboard() {

    // --------------------------------------
    // 1. STATES
    // --------------------------------------

    // Store all received messages
    const [messages, setMessages] = useState<Message[]>([]);

    // Messages loading state
    const [isLoading, setIsLoading] = useState(false);

    // Accept messages toggle loading state
    const [isSwitchLoading, setIsSwitchLoading] = useState(false);

    // NextAuth session
    const { data: session, status } = useSession();

    // Get authenticated user's username
    const username = (session?.user as User | undefined)?.username ?? "";

    // --------------------------------------
    // 2. REACT HOOK FORM
    // --------------------------------------

    const form = useForm<z.infer<typeof acceptMessageSchema>>({
        resolver: zodResolver(acceptMessageSchema),

        defaultValues: {
            acceptMessages: false,
        },
    });

    const { watch, setValue } = form;

    // Watch acceptMessages value
    const acceptMessages = watch("acceptMessages");


    // ======================================
    // 3. DELETE MESSAGE FROM UI
    // ======================================

    const handleDeleteMessage = (messageId: string) => {

        // Remove deleted message from state
        setMessages((previousMessages) =>
            previousMessages.filter(
                (message) => String(message._id) !== messageId
            )
        );

    };


    // ======================================
    // 4. FETCH ACCEPT MESSAGE SETTINGS
    // ======================================

    const fetchAcceptMessages = useCallback(async () => {

        setIsSwitchLoading(true);

        try {

            const response = await axios.get<ApiResponse>(
                "/api/accept-messages"
            );

            // Update switch according to database
            setValue(
                "acceptMessages",
                response.data.isAcceptingMessages ?? false
            );

        } catch (error) {

            const axiosError = error as AxiosError<ApiResponse>;

            toast.error("Error", {
                description:
                    axiosError.response?.data.message ??
                    "Failed to fetch message settings",
            });

        } finally {

            setIsSwitchLoading(false);

        }

    }, [setValue]);


    // ======================================
    // 5. FETCH MESSAGES
    // ======================================

    const fetchMessages = useCallback(
        async (refresh: boolean = false) => {

            setIsLoading(true);

            try {

                const response = await axios.get<ApiResponse>(
                    "/api/get-messages"
                );

                // Update messages state
                setMessages(response.data.messages || []);

                // Show notification only on manual refresh
                if (refresh) {

                    toast.success("Messages Refreshed", {
                        description: "Showing latest messages",
                    });

                }

            } catch (error) {

                const axiosError = error as AxiosError<ApiResponse>;

                toast.error("Error", {
                    description:
                        axiosError.response?.data.message ??
                        "Failed to fetch messages",
                });

            } finally {

                setIsLoading(false);

            }

        },
        []
    );


    // ======================================
    // 6. INITIAL DASHBOARD DATA
    // ======================================

    useEffect(() => {

        // Wait until authentication is complete
        if (status !== "authenticated" || !session?.user) {
            return;
        }

        // Fetch messages and user settings
        fetchMessages();
        fetchAcceptMessages();

    }, [
        status,
        session,
        fetchMessages,
        fetchAcceptMessages,
    ]);


    // ======================================
    // 7. HANDLE ACCEPT MESSAGE SWITCH
    // ======================================

    const handleSwitchChange = async (checked: boolean) => {

        setIsSwitchLoading(true);

        try {

            const response = await axios.post<ApiResponse>(
                "/api/accept-messages",
                {
                    acceptMessages: checked,
                }
            );

            // Update form only after successful API response
            setValue("acceptMessages", checked);

            toast.success(response.data.message);

        } catch (error) {

            const axiosError = error as AxiosError<ApiResponse>;

            toast.error("Error", {
                description:
                    axiosError.response?.data.message ??
                    "Failed to update message settings",
            });

        } finally {

            setIsSwitchLoading(false);

        }

    };


    // ======================================
    // 8. SESSION LOADING UI
    // ======================================

    if (status === "loading") {

        return (

            <div className="flex min-h-[80vh] items-center justify-center">

                <Loader2 className="h-8 w-8 animate-spin text-gray-700" />

            </div>

        );

    }


    // ======================================
    // 9. UNAUTHENTICATED USER UI
    // ======================================

    if (!session?.user) {

        return (

            <div className="flex min-h-[80vh] flex-col items-center justify-center px-4 text-center">

                <ShieldCheck className="mb-4 h-12 w-12 text-gray-400" />

                <h2 className="mb-2 text-2xl font-bold">
                    You are not signed in
                </h2>

                <p className="mb-6 text-gray-600">
                    Please sign in to access your dashboard
                    and anonymous messages.
                </p>

                <Link
                    href="/sign-in"
                    className={buttonVariants()}
                >
                    Go to Sign In
                </Link>

            </div>

        );

    }


    // ======================================
    // 10. MAIN DASHBOARD UI
    // ======================================

    return (

        <main className="min-h-screen bg-slate-50 py-6">

            <div className="mx-auto w-full max-w-6xl space-y-6 px-4 md:px-8">


                {/* ==================================
                    DASHBOARD HEADER
                ================================== */}

                <section className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">

                    <div>

                        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
                            User Dashboard
                        </h1>

                        <p className="mt-1 text-sm text-slate-500">
                            Welcome back, @{username}
                        </p>

                    </div>

                    <div className="flex items-center gap-2 rounded-full border bg-white px-4 py-2">

                        <ShieldCheck className="h-4 w-4 text-green-600" />

                        <span className="text-sm font-medium text-gray-700">
                            Your account is active
                        </span>

                    </div>

                </section>


                {/* ==================================
                    QR CODE + SHARE LINK
                ================================== */}

                {username ? (

                    <section>

                        <ShareQrCard username={username} />

                    </section>

                ) : (

                    <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-4">

                        <p className="text-sm text-yellow-800">
                            Username is not available in your session.
                            Please check your NextAuth configuration.
                        </p>

                    </div>

                )}


                {/* ==================================
                    ACCEPT MESSAGES + REFRESH
                ================================== */}

                <section className="rounded-xl border bg-white p-5 shadow-sm">

                    <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">

                        {/* ACCEPT MESSAGES */}

                        <div className="flex items-center gap-3">

                            <div className="rounded-lg bg-blue-50 p-3">

                                <MessageCircle className="h-6 w-6 text-blue-600" />

                            </div>

                            <div className="space-y-1">

                                <h2 className="font-semibold text-gray-900">
                                    Accept Anonymous Messages
                                </h2>

                                <p className="text-sm text-gray-500">
                                    Control whether people can send you messages.
                                </p>

                                <div className="flex items-center gap-2 pt-1">

                                    <Switch
                                        checked={Boolean(acceptMessages)}
                                        onCheckedChange={handleSwitchChange}
                                        disabled={isSwitchLoading}
                                        aria-label="Accept anonymous messages"
                                    />

                                    <span
                                        className={`text-sm font-semibold ${acceptMessages
                                                ? "text-green-600"
                                                : "text-red-600"
                                            }`}
                                    >
                                        {isSwitchLoading
                                            ? "Updating..."
                                            : acceptMessages
                                                ? "Currently On"
                                                : "Currently Off"}
                                    </span>

                                </div>

                            </div>

                        </div>


                        {/* REFRESH BUTTON */}

                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => fetchMessages(true)}
                            disabled={isLoading}
                        >

                            {isLoading ? (

                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />

                            ) : (

                                <RefreshCcw className="mr-2 h-4 w-4" />

                            )}

                            Refresh Messages

                        </Button>

                    </div>

                </section>


                {/* ==================================
                    MESSAGE SECTION HEADER
                ================================== */}

                <section className="space-y-5">

                    <div className="flex items-center justify-between">

                        <div className="flex items-center gap-2">

                            <Inbox className="h-6 w-6 text-gray-700" />

                            <h2 className="text-xl font-bold text-gray-900">
                                Your Messages
                            </h2>

                            <span className="rounded-full bg-blue-100 px-2.5 py-1 text-xs font-semibold text-blue-700">
                                {messages.length}
                            </span>

                        </div>

                    </div>

                    <Separator />


                    {/* ==================================
                        MESSAGES GRID
                    ================================== */}

                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">

                        {messages.length > 0 ? (

                            messages.map((message) => (

                                <MessageCard
                                    key={String(message._id)}
                                    message={message}
                                    onMessageDelete={handleDeleteMessage}
                                />

                            ))

                        ) : (

                            <div className="col-span-full rounded-xl border border-dashed bg-white py-14 text-center">

                                <MessageCircle className="mx-auto mb-4 h-10 w-10 text-gray-300" />

                                <p className="font-semibold text-gray-600">
                                    No messages to display yet.
                                </p>

                                <p className="mt-1 text-sm text-gray-400">
                                    Share your unique link to start receiving
                                    anonymous feedback!
                                </p>

                            </div>

                        )}

                    </div>

                </section>

            </div>

        </main>

    );

}

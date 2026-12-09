"use client";

import React, { useCallback, useEffect, useState } from "react";
import { MessageCard } from "@/components/MessageCard";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Message } from "@/model/User";
import { acceptMessageSchema } from "@/schemas/acceptMessageSchema";
import { ApiResponse } from "@/types/apiResponse";
import { zodResolver } from "@hookform/resolvers/zod";
import axios, { AxiosError } from "axios";
import { Copy, Loader2, RefreshCcw } from "lucide-react";
import { User } from "next-auth";
import { useSession } from "next-auth/react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function UserDashboard() {
    const [messages, setMessages] = useState<Message[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isSwitchLoading, setIsSwitchLoading] = useState(false);
    const [profileUrl, setProfileUrl] = useState("");

    const { data: session, status } = useSession();

    const form = useForm({
        resolver: zodResolver(acceptMessageSchema),
    });

    const { register, watch, setValue } = form;
    const acceptMessages = watch("acceptMessages");

    const handleDeleteMessage = (messageId: string) => {
        setMessages((prev) =>
            prev.filter((message) => String(message._id) !== messageId)
        );
    };

    const fetchAcceptMessages = useCallback(async () => {
        setIsSwitchLoading(true);
        try {
            const response = await axios.get<ApiResponse>("/api/accept-messages");
            setValue("acceptMessages", response.data.isAcceptingMessages ?? false);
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

    const fetchMessages = useCallback(
        async (refresh: boolean = false) => {
            setIsLoading(true);
            try {
                const response = await axios.get<ApiResponse>("/api/get-messages");
                setMessages(response.data.messages || []);
                if (refresh) {
                    toast.success("Refreshed Messages", {
                        description: "Showing latest messages",
                    });
                }
            } catch (error) {
                const axiosError = error as AxiosError<ApiResponse>;
                toast.error("Error", {
                    description:
                        axiosError.response?.data.message ?? "Failed to fetch messages",
                });
            } finally {
                setIsLoading(false);
            }
        },
        []
    );

    useEffect(() => {
        if (!session || !session.user) return;

        fetchMessages();
        fetchAcceptMessages();

        const username = (session.user as User).username;
        const baseUrl = `${window.location.protocol}//${window.location.host}`;
        setProfileUrl(`${baseUrl}/u/${username}`);
    }, [session, fetchAcceptMessages, fetchMessages]);

    const handleSwitchChange = async () => {
        try {
            const response = await axios.post<ApiResponse>("/api/accept-messages", {
                acceptMessages: !acceptMessages,
            });
            setValue("acceptMessages", !acceptMessages);
            toast.success(response.data.message);
        } catch (error) {
            const axiosError = error as AxiosError<ApiResponse>;
            toast.error("Error", {
                description:
                    axiosError.response?.data.message ??
                    "Failed to update message settings",
            });
        }
    };

    const copyToClipboard = () => {
        navigator.clipboard.writeText(profileUrl);
        toast.success("URL Copied!", {
            description: "Profile URL has been copied to clipboard.",
        });
    };

    // 1. Jab session load ho raha ho
    if (status === "loading") {
        return (
            <div className="flex justify-center items-center min-h-[80vh]">
                <Loader2 className="h-8 w-8 animate-spin text-gray-700" />
            </div>
        );
    }

    // 2. Agar user logged in na ho to blank screen ki jagah clean prompt dikhayein
    if (!session || !session.user) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[80vh] px-4 text-center">
                <h2 className="text-2xl font-bold mb-2">You are not signed in</h2>
                <p className="text-gray-600 mb-6">
                    Please sign in to access your dashboard and anonymous messages.
                </p>
                <Link href="/sign-in" className={buttonVariants()}>
                    Go to Sign In
                </Link>
            </div>
        );
    }

    // 3. Logged-in User Dashboard UI
    return (
        <div className="my-8 mx-4 md:mx-8 lg:mx-auto p-6 bg-white rounded-xl shadow-sm border w-full max-w-6xl">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-6">
                <div>
                    <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
                        User Dashboard
                    </h1>
                    <p className="text-sm text-muted-foreground mt-1">
                        Welcome back, {(session.user as User).username}
                    </p>
                </div>
            </div>

            {/* Copy Unique Link Section */}
            <div className="mb-6 p-4 bg-gray-50 rounded-lg border">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-600 mb-2">
                    Copy Your Unique Feedback Link
                </h2>
                <div className="flex items-center gap-2">
                    <input
                        type="text"
                        value={profileUrl}
                        disabled
                        className="w-full p-2.5 text-sm bg-white border rounded-md text-gray-700"
                    />
                    <Button onClick={copyToClipboard} className="shrink-0">
                        <Copy className="h-4 w-4 mr-2" />
                        Copy
                    </Button>
                </div>
            </div>

            {/* Accept Messages Toggle & Refresh Button */}
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                <div className="flex items-center space-x-3">
                    <Switch
                        {...register("acceptMessages")}
                        checked={acceptMessages}
                        onCheckedChange={handleSwitchChange}
                        disabled={isSwitchLoading}
                    />
                    <span className="text-sm font-medium">
                        Accept Messages:{" "}
                        <span
                            className={
                                acceptMessages
                                    ? "text-green-600 font-semibold"
                                    : "text-red-600 font-semibold"
                            }
                        >
                            {acceptMessages ? "On" : "Off"}
                        </span>
                    </span>
                </div>

                <Button
                    variant="outline"
                    onClick={(e) => {
                        e.preventDefault();
                        fetchMessages(true);
                    }}
                >
                    {isLoading ? (
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    ) : (
                        <RefreshCcw className="h-4 w-4 mr-2" />
                    )}
                    Refresh Messages
                </Button>
            </div>

            <Separator className="my-6" />

            {/* Messages Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {messages.length > 0 ? (
                    messages.map((message) => (
                        <MessageCard
                            key={String(message._id)}
                            message={message}
                            onMessageDelete={handleDeleteMessage}
                        />
                    ))
                ) : (
                    <div className="col-span-full text-center py-12 bg-gray-50 rounded-lg border border-dashed">
                        <p className="text-gray-500 font-medium">
                            No messages to display yet.
                        </p>
                        <p className="text-xs text-gray-400 mt-1">
                            Share your unique link above to start receiving anonymous feedback!
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}
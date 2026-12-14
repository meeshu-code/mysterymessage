"use client";

import React, { Suspense, useEffect, useState } from "react";
import axios, { AxiosError } from "axios";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { Loader2 } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { CardHeader, CardContent, Card } from "@/components/ui/card";
import { useCompletion } from "@ai-sdk/react";
import { Textarea } from "@/components/ui/textarea";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { toast } from "sonner";
import * as z from "zod";
import { ApiResponse } from "@/types/apiResponse";
import Link from "next/link";
import { useParams } from "next/navigation";
import { messageSchema } from "@/schemas/messageSchema";

const specialChar = "||";

const initialMessageString =
    "What's your favorite movie?||Do you have any pets?||What's your dream job?";

const parseStringMessages = (messageString: string): string[] => {
    const source = messageString.trim() ? messageString : initialMessageString;
    const parts = source.includes(specialChar)
        ? source.split(specialChar)
        : source.split(/\r?\n+/);

    return parts
        .map((msg) => msg.replace(/^\s*(\d+[\.\)]\s*|[-*]\s*)/, "").trim())
        .filter((msg) => msg.length > 0);
};

function SendMessageContent() {
    const params = useParams<{ username: string }>();
    const username = params.username;

    const [isLoading, setIsLoading] = useState(false);
    const [rateLimitSeconds, setRateLimitSeconds] = useState<number | null>(null);

    const {
        complete,
        completion,
        isLoading: isSuggestLoading,
        error,
    } = useCompletion({
        api: "/api/suggest-messages",
        streamProtocol: "text",
    });

    const form = useForm<z.infer<typeof messageSchema>>({
        resolver: zodResolver(messageSchema),
        defaultValues: {
            content: "",
        },
    });

    const messageContent = form.watch("content");

    useEffect(() => {
        if (!rateLimitSeconds || rateLimitSeconds <= 0) return;

        const timer = setInterval(() => {
            setRateLimitSeconds((prev) => {
                if (!prev || prev <= 1) {
                    clearInterval(timer);
                    return null;
                }
                return prev - 1;
            });
        }, 1000);

        return () => clearInterval(timer);
    }, [rateLimitSeconds]);

    const handleMessageClick = (message: string) => {
        form.setValue("content", message, { shouldValidate: true });
    };

    const onSubmit = async (data: z.infer<typeof messageSchema>) => {
        setIsLoading(true);
        try {
            const response = await axios.post<ApiResponse>("/api/send-message", {
                ...data,
                username,
            });

            toast.success(response.data.message);
            form.reset({ content: "" });
        } catch (error) {
            const axiosError = error as AxiosError<
                ApiResponse & { retryAfter?: number }
            >;
            const status = axiosError.response?.status;
            const message =
                axiosError.response?.data.message ?? "Failed to send message";

            if (status === 429) {
                const waitSec = axiosError.response?.data.retryAfter ?? 60;
                setRateLimitSeconds(waitSec);
            }

            toast.error("Cannot Send Message", {
                description: message,
            });
        } finally {
            setIsLoading(false);
        }
    };

    const fetchSuggestedMessages = async () => {
        try {
            await complete("");
        } catch (err) {
            console.error("Error fetching messages:", err);
            toast.error("Failed to fetch suggested messages");
        }
    };

    const suggestedMessages = parseStringMessages(completion);

    return (
        <div className="container mx-auto my-8 p-6 bg-white rounded max-w-4xl">
            <h1 className="text-4xl font-bold mb-6 text-center">
                Public Profile Link
            </h1>

            {rateLimitSeconds !== null && rateLimitSeconds > 0 && (
                <div
                    role="alert"
                    className="mb-6 flex items-center justify-between gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 shadow-xs"
                >
                    <p className="font-medium leading-relaxed">
                        Rate limit reached. Please wait{" "}
                        <span className="inline-flex items-center rounded-md bg-amber-200/80 px-2 py-0.5 font-mono text-xs font-semibold text-amber-950 tabular-nums">
                            {rateLimitSeconds}s
                        </span>{" "}
                        before sending another message.
                    </p>
                </div>
            )}

            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <Controller
                    name="content"
                    control={form.control}
                    render={({ field, fieldState }) => (
                        <Field data-invalid={fieldState.invalid}>
                            <FieldLabel htmlFor="content">
                                Send Anonymous Message to @{username}
                            </FieldLabel>
                            <Textarea
                                {...field}
                                id="content"
                                placeholder="Write your anonymous message here"
                                className="resize-none"
                                aria-invalid={fieldState.invalid}
                            />
                            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                        </Field>
                    )}
                />

                <div className="flex justify-center">
                    {isLoading ? (
                        <Button disabled>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Please wait
                        </Button>
                    ) : (
                        <Button type="submit" disabled={isLoading || !messageContent}>
                            Send It
                        </Button>
                    )}
                </div>
            </form>

            <div className="space-y-4 my-8">
                <div className="space-y-2">
                    <Button
                        type="button"
                        onClick={fetchSuggestedMessages}
                        className="my-4"
                        disabled={isSuggestLoading}
                    >
                        {isSuggestLoading ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Generating...
                            </>
                        ) : (
                            "Suggest Messages"
                        )}
                    </Button>
                    <p className="text-sm text-muted-foreground">
                        Click on any message below to select it.
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <h3 className="text-xl font-semibold">Messages</h3>
                    </CardHeader>
                    <CardContent className="flex flex-col space-y-4">
                        {error ? (
                            <p className="text-red-500">{error.message}</p>
                        ) : (
                            suggestedMessages.map((message, index) => (
                                <Button
                                    type="button"
                                    key={`${index}-${message.slice(0, 12)}`}
                                    variant="outline"
                                    className="mb-2 text-left whitespace-normal h-auto py-3"
                                    onClick={() => handleMessageClick(message)}
                                >
                                    {message}
                                </Button>
                            ))
                        )}
                    </CardContent>
                </Card>
            </div>

            <Separator className="my-6" />

            <div className="text-center">
                <div className="mb-4">Get Your Own Message Board</div>
                <Link href="/sign-up" className={buttonVariants()}>
                    Create Your Account
                </Link>
            </div>
        </div>
    );
}

export default function SendMessagePage() {
    return (
        <Suspense
            fallback={
                <div className="flex justify-center items-center min-h-screen">
                    <Loader2 className="h-8 w-8 animate-spin" />
                </div>
            }
        >
            <SendMessageContent />
        </Suspense>
    );
}
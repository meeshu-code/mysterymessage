"use client";

import React, { Suspense, useState } from "react";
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

const parseStringMessages = (messageString: string): string[] => {
    return messageString.split(specialChar).filter((msg) => msg.trim() !== "");
};

const initialMessageString =
    "What's your favorite movie?||Do you have any pets?||What's your dream job?";

function SendMessageContent() {
    const params = useParams<{ username: string }>();
    const username = params.username;

    const [isLoading, setIsLoading] = useState(false);

    const {
        complete,
        completion,
        isLoading: isSuggestLoading,
        error,
    } = useCompletion({
        api: "/api/suggest-messages",
        initialCompletion: initialMessageString,
    });

    const form = useForm<z.infer<typeof messageSchema>>({
        resolver: zodResolver(messageSchema),
        defaultValues: {
            content: "",
        },
    });

    const messageContent = form.watch("content");

    const handleMessageClick = (message: string) => {
        form.setValue("content", message);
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
            const axiosError = error as AxiosError<ApiResponse>;
            toast.error("Cannot Send Message", {
                description:
                    axiosError.response?.data.message ?? "Failed to send message",
            });
        } finally {
            setIsLoading(false);
        }
    };

    const fetchSuggestedMessages = async () => {
        try {
            complete("");
        } catch (error) {
            console.error("Error fetching messages:", error);
            toast.error("Failed to fetch suggested messages");
        }
    };

    return (
        <div className="container mx-auto my-8 p-6 bg-white rounded max-w-4xl">
            <h1 className="text-4xl font-bold mb-6 text-center">
                Public Profile Link
            </h1>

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
                            parseStringMessages(completion).map((message, index) => (
                                <Button
                                    key={index}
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
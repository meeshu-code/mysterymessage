"use client";

import React, { useState } from "react";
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

// Helper function: String ko '||' se tod kar array banata hai
const parseStringMessages = (messageString: string): string[] => {
    return messageString.split(specialChar).filter((msg) => msg.trim() !== "");
};

// Hardcoded Initial Messages
const initialMessageString =
    "What's your favorite movie?||Do you have any pets?||What's your dream job?";

export default function SendMessagePage() {
    const params = useParams<{ username: string }>();
    const username = params.username;

    const [isLoading, setIsLoading] = useState(false);

    // 1. Vercel AI SDK useCompletion for Streaming Response
    const {
        complete,
        completion,
        isLoading: isSuggestLoading,
        error,
    } = useCompletion({
        api: "/api/suggest-message",
        initialCompletion: initialMessageString,
    });

    // 2. React Hook Form + Zod Validation
    const form = useForm<z.infer<typeof messageSchema>>({
        resolver: zodResolver(messageSchema),
        defaultValues: {
            content: "",
        },
    });

    const messageContent = form.watch("content");

    // Suggested message par click karne se textarea auto-fill hoga
    const handleMessageClick = (message: string) => {
        form.setValue("content", message);
    };

    // 3. First API Hit: Send Message (/api/send-messages)
    const onSubmit = async (data: z.infer<typeof messageSchema>) => {
        setIsLoading(true);
        try {
            const response = await axios.post<ApiResponse>("/api/send-messages", {
                ...data,
                username,
            });

            toast.success(response.data.message);
            form.reset({ content: "" });
        } catch (error) {
            const axiosError = error as AxiosError<ApiResponse>;
            // Agar user messages accept nahi kar raha (403) to error popup show hoga
            toast.error("Cannot Send Message", {
                description:
                    axiosError.response?.data.message ?? "Failed to send message",
            });
        } finally {
            setIsLoading(false);
        }
    };

    // 4. Second API Hit: Trigger AI Streaming (/api/suggest-message)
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

            {/* Send Message Form */}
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

            {/* AI Suggest Messages Section */}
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

            {/* Call to Action Footer */}
            <div className="text-center">
                <div className="mb-4">Get Your Own Message Board</div>
                <Link href="/sign-up" className={buttonVariants()}>
                    Create Your Account
                </Link>
            </div>
        </div>
    );
}
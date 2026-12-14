"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import axios from "axios";
import { Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";

type PublicAnswerItem = {
    messageId: string;
    content: string;
    createdAt: string;
    answer: {
        text: string;
        visibility: "public";
        repliedAt: string;
    };
};

export default function PublicAnswersPage() {
    const params = useParams<{ username: string }>();
    const username = params.username;

    const [items, setItems] = useState<PublicAnswerItem[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    useEffect(() => {
        if (!username) return;

        let active = true;
        setIsLoading(true);
        setErrorMessage(null);

        axios
            .get(`/api/public-answers/${encodeURIComponent(username)}`)
            .then((res) => {
                if (!active) return;
                setItems(res.data.answers ?? []);
            })
            .catch(() => {
                if (!active) return;
                setErrorMessage("Could not load public answers for this user.");
            })
            .finally(() => {
                if (active) setIsLoading(false);
            });

        return () => {
            active = false;
        };
    }, [username]);

    return (
        <div className="container mx-auto my-8 p-6 bg-white rounded-xl border max-w-4xl space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold">@{username}&apos;s Public Q&amp;A</h1>
                    <p className="text-sm text-muted-foreground mt-1">
                        Publicly shared answers to anonymous messages.
                    </p>
                </div>
                <Link
                    href={`/u/${username}`}
                    className={buttonVariants({ variant: "outline" })}
                >
                    Send Anonymous Message
                </Link>
            </div>

            {isLoading ? (
                <div className="flex justify-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin" />
                </div>
            ) : errorMessage ? (
                <p className="text-sm text-red-600">{errorMessage}</p>
            ) : items.length === 0 ? (
                <div className="text-center py-12 rounded-lg border border-dashed bg-gray-50 text-sm text-muted-foreground">
                    No public answers available yet.
                </div>
            ) : (
                <div className="space-y-4">
                    {items.map((item) => (
                        <Card key={item.messageId}>
                            <CardHeader>
                                <CardTitle className="text-base font-semibold">
                                    Q: {item.content}
                                </CardTitle>
                                <p className="text-xs text-muted-foreground">
                                    Asked {new Date(item.createdAt).toLocaleString()}
                                </p>
                            </CardHeader>
                            <CardContent className="pt-0">
                                <div className="rounded-lg bg-gray-50 border p-3 space-y-1">
                                    <p className="text-sm font-medium text-gray-900">
                                        A: {item.answer.text}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Answered{" "}
                                        {new Date(item.answer.repliedAt).toLocaleString()}
                                    </p>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    );
}
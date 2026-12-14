"use client";

import React, { useState } from "react";
import axios, { AxiosError } from "axios";
import { MessageSquareReply, Pencil, X } from "lucide-react";
import { Answer, Message } from "@/model/User";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { ReplyModal } from "@/components/ReplyModal";
import { toast } from "sonner";
import { ApiResponse } from "@/types/apiResponse";
import { cn } from "@/lib/utils";

type MessageCardProps = {
    message: Message;
    onMessageDelete: (messageId: string) => void;
    onAnswerChange?: (messageId: string, answer: Answer | undefined) => void;
};

export function MessageCard({
    message,
    onMessageDelete,
    onAnswerChange,
}: MessageCardProps) {
    const [isReplyModalOpen, setIsReplyModalOpen] = useState(false);
    const messageId = String(message._id);

    const handleDeleteConfirm = async () => {
        try {
            const response = await axios.delete<ApiResponse>(
                `/api/delete-message/${messageId}`
            );
            toast.success(response.data.message);
            onMessageDelete(messageId);
        } catch (error) {
            const axiosError = error as AxiosError<ApiResponse>;
            toast.error("Error", {
                description:
                    axiosError.response?.data.message ?? "Failed to delete message",
            });
        }
    };

    const handleAnswerUpdated = (id: string, answer: Answer | undefined) => {
        onAnswerChange
    };

    return (
        <>
            <Card className="card-bordered flex flex-col justify-between">
                <CardHeader>
                    <div className="flex justify-between items-start gap-4">
                        <CardTitle className="text-lg font-semibold leading-snug">
                            {message.content}
                        </CardTitle>

                        <AlertDialog>
                            <AlertDialogTrigger
                                className={cn(
                                    buttonVariants({ variant: "destructive", size: "icon" }),
                                    "shrink-0"
                                )}
                            >
                                <X className="w-5 h-5" />
                            </AlertDialogTrigger>

                            <AlertDialogContent>
                                <AlertDialogHeader>
                                    <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        This action cannot be undone. This will permanently delete
                                        this message.
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction onClick={handleDeleteConfirm}>
                                        Continue
                                    </AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                    </div>

                    <div className="text-xs text-muted-foreground mt-2">
                        {new Date(message.createdAt).toLocaleString()}
                    </div>
                </CardHeader>

                <CardContent className="space-y-4">
                    {message.answer ? (
                        <div className="rounded-lg bg-gray-50 border p-3 space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-semibold uppercase tracking-wide text-gray-600">
                                    Your Answer
                                </span>
                                <span
                                    className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${
                                        message.answer.visibality === "public"
                                            ? "bg-green-100 text-green-800"
                                            : "bg-amber-100 text-amber-800"
                                    }`}
                                >
                                    {message.answer.visibality === "public" ? "Public" : "Private"}
                                </span>
                            </div>
                            <p className="text-sm text-gray-800 whitespace-pre-wrap">
                                {message.answer.text}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                                Answered {new Date(message.answer.repliedAt).toLocaleString()}
                            </p>
                        </div>
                    ) : (
                        <p className="text-xs text-muted-foreground italic">
                            No answer added yet.
                        </p>
                    )}

                    <div className="flex justify-end">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setIsReplyModalOpen(true)}
                        >
                            {message.answer ? (
                                <>
                                    <Pencil className="h-3.5 w-3.5 mr-1.5" />
                                    Edit Reply
                                </>
                            ) : (
                                <>
                                    <MessageSquareReply className="h-3.5 w-3.5 mr-1.5" />
                                    Reply
                                </>
                            )}
                        </Button>
                    </div>
                </CardContent>
            </Card>

            <ReplyModal
                isOpen={isReplyModalOpen}
                onClose={() => setIsReplyModalOpen(false)}
                messageId={messageId}
                messageContent={message.content}
                existingAnswer={message.answer}
                onAnswerUpdated={handleAnswerUpdated}
            />
        </>
    );
}
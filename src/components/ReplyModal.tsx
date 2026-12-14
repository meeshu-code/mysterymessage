"use client";

import React, { useEffect, useState } from "react";
import axios, { AxiosError } from "axios";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Answer, AnswerVisibility } from "@/model/User";
import { answerSchema, AnswerInput } from "@/schemas/answerSchema";
import { ApiResponse } from "@/types/apiResponse";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

type ReplyModalProps = {
    isOpen: boolean;
    onClose: () => void;
    messageId: string;
    messageContent: string;
    existingAnswer?: Answer;
    onAnswerUpdated: (messageId: string, answer: Answer | undefined) => void;
};

export function ReplyModal({
    isOpen,
    onClose,
    messageId,
    messageContent,
    existingAnswer,
    onAnswerUpdated,
}: ReplyModalProps) {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isDeletingAnswer, setIsDeletingAnswer] = useState(false);
    const [serverError, setServerError] = useState<string | null>(null);

    const isEditing = Boolean(existingAnswer);

    const {
        register,
        handleSubmit,
        reset,
        setValue,
        watch,
        formState: { errors },
    } = useForm<AnswerInput>({
        resolver: zodResolver(answerSchema),
        defaultValues: {
            text: existingAnswer?.text ?? "",
            visibality: existingAnswer?.visibality ?? "private",
        },
    });

    const visibilityValue = watch("visibality");

    useEffect(() => {
        if (isOpen) {
            setServerError(null);
            reset({
                text: existingAnswer?.text ?? "",
                visibality: existingAnswer?.visibality ?? "private",
            });
        }
    }, [isOpen, existingAnswer, reset]);

    if (!isOpen) return null;

    const onSubmit = async (data: AnswerInput) => {
        setIsSubmitting(true);
        setServerError(null);
        try {
            const endpoint = `/api/messages/${messageId}/answer`;
            const response = isEditing
                ? await axios.patch<ApiResponse & { answer: Answer }>(endpoint, data)
                : await axios.post<ApiResponse & { answer: Answer }>(endpoint, data);

            toast.success(response.data.message);
            onAnswerUpdated(messageId, response.data.answer);
            onClose();
        } catch (error) {
            const axiosError = error as AxiosError<ApiResponse>;
            const msg =
                axiosError.response?.data.message ?? "Failed to save answer";
            setServerError(msg);
            toast.error("Error", { description: msg });
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDeleteAnswer = async () => {
        setIsDeletingAnswer(true);
        setServerError(null);
        try {
            const response = await axios.delete<ApiResponse>(
                `/api/messages/${messageId}/answer`
            );
            toast.success(response.data.message);
            onAnswerUpdated(messageId, undefined);
            onClose();
        } catch (error) {
            const axiosError = error as AxiosError<ApiResponse>;
            const msg =
                axiosError.response?.data.message ?? "Failed to delete answer";
            setServerError(msg);
            toast.error("Error", { description: msg });
        } finally {
            setIsDeletingAnswer(false);
        }
    };

    const handleVisibilitySelect = (value: AnswerVisibility) => {
        setValue("visibality", value, { shouldValidate: true });
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="reply-modal-title"
        >
            <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-lg border space-y-4">
                <div className="flex items-start justify-between gap-4">
                    <div>
                        <h3 id="reply-modal-title" className="text-lg font-semibold">
                            {isEditing ? "Edit Answer" : "Reply to Message"}
                        </h3>
                        <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                            “{messageContent}”
                        </p>
                    </div>
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={onClose}
                        disabled={isSubmitting || isDeletingAnswer}
                        aria-label="Close modal"
                    >
                        <X className="h-4 w-4" />
                    </Button>
                </div>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                    <div className="space-y-1.5">
                        <label
                            htmlFor="answer-text"
                            className="text-sm font-medium block"
                        >
                            Your Answer
                        </label>
                        <Textarea
                            id="answer-text"
                            rows={4}
                            placeholder="Write your reply here..."
                            disabled={isSubmitting || isDeletingAnswer}
                            {...register("text")}
                        />
                        {errors.text && (
                            <p className="text-xs text-red-600">{errors.text.message}</p>
                        )}
                    </div>

                    <div className="space-y-1.5">
                        <span className="text-sm font-medium block">
                            Answer Visibility
                        </span>
                        <div className="grid grid-cols-2 gap-2">
                            <button
                                type="button"
                                disabled={isSubmitting || isDeletingAnswer}
                                onClick={() => handleVisibilitySelect("private")}
                                className={`rounded-md border px-3 py-2 text-left text-sm transition ${
                                    visibilityValue === "private"
                                        ? "border-black bg-gray-100 font-medium"
                                        : "border-gray-200 hover:bg-gray-50"
                                }`}
                            >
                                <div>Private</div>
                                <div className="text-xs text-muted-foreground">
                                    Only visible to you
                                </div>
                            </button>

                            <button
                                type="button"
                                disabled={isSubmitting || isDeletingAnswer}
                                onClick={() => handleVisibilitySelect("public")}
                                className={`rounded-md border px-3 py-2 text-left text-sm transition ${
                                    visibilityValue === "public"
                                        ? "border-black bg-gray-100 font-medium"
                                        : "border-gray-200 hover:bg-gray-50"
                                }`}
                            >
                                <div>Public</div>
                                <div className="text-xs text-muted-foreground">
                                    Shown on public Q&amp;A page
                                </div>
                            </button>
                        </div>
                        {errors.visibality && (
                            <p className="text-xs text-red-600">
                                {errors.visibality.message}
                            </p>
                        )}
                    </div>

                    {serverError && (
                        <div className="rounded-md bg-red-50 border border-red-200 p-2.5 text-xs text-red-700">
                            {serverError}
                        </div>
                    )}

                    <div className="flex items-center justify-between pt-2 gap-2">
                        {isEditing ? (
                            <Button
                                type="button"
                                variant="destructive"
                                size="sm"
                                onClick={handleDeleteAnswer}
                                disabled={isSubmitting || isDeletingAnswer}
                            >
                                {isDeletingAnswer ? (
                                    <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                                ) : (
                                    <Trash2 className="h-4 w-4 mr-1.5" />
                                )}
                                Delete Reply
                            </Button>
                        ) : (
                            <div />
                        )}

                        <div className="flex items-center gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={onClose}
                                disabled={isSubmitting || isDeletingAnswer}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={isSubmitting || isDeletingAnswer}
                            >
                                {isSubmitting && (
                                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                )}
                                {isEditing ? "Update Answer" : "Save Answer"}
                            </Button>
                        </div>
                    </div>
                </form>
            </div>
        </div>
    );
}
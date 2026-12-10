"use client";

import { Button } from "@/components/ui/button";
import { Suspense, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Field, FieldLabel, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { ApiResponse } from "@/types/apiResponse";
import { zodResolver } from "@hookform/resolvers/zod";
import axios, { AxiosError } from "axios";
import * as z from "zod";
import { verifySchema } from "@/schemas/verifySchema";
import { useRouter, useParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import type { ReactElement } from "react";

function VerifyAccountContent(): ReactElement {
    const router = useRouter();
    const params = useParams<{ username: string }>();

    const [isSubmitting, setIsSubmitting] = useState(false);

    const form = useForm<z.infer<typeof verifySchema>>({
        resolver: zodResolver(verifySchema),
        defaultValues: {
            code: "",
        },
    });

    const onSubmit = async (data: z.infer<typeof verifySchema>) => {
        setIsSubmitting(true);
        try {
            const response = await axios.post(`/api/verifyCode`, {
                username: params.username,
                code: data.code,
            });

            toast.success("Success", {
                description: response.data.message,
            });
            router.replace("/sign-in");
        } catch (error) {
            console.error("Error in verification of user", error);
            const axiosError = error as AxiosError<ApiResponse>;
            const errorMessage = axiosError.response?.data.message;
            toast.error("Verification Failed", {
                description: errorMessage ?? "Invalid or expired verification code",
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="flex justify-center items-center min-h-screen bg-gray-100">
            <div className="w-full max-w-md p-8 space-y-8 bg-white rounded-lg shadow-md">
                <div className="text-center">
                    <h1 className="text-4xl font-extrabold tracking-tight lg:text-5xl mb-6">
                        Verify Your Account
                    </h1>
                    <p className="mb-4">
                        Enter the Verification Code sent to your email
                    </p>
                </div>

                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    {/* Verification Code Field */}
                    <Controller
                        name="code"
                        control={form.control}
                        render={({ field, fieldState }) => (
                            <Field data-invalid={fieldState.invalid}>
                                <FieldLabel htmlFor="verification-code">
                                    Verification Code
                                </FieldLabel>
                                <Input
                                    {...field}
                                    id="verification-code"
                                    placeholder="Enter 6-digit code"
                                    aria-invalid={fieldState.invalid}
                                />
                                {fieldState.invalid && (
                                    <FieldError errors={[fieldState.error]} />
                                )}
                            </Field>
                        )}
                    />

                    {/* Submit Button */}
                    <Button type="submit" className="w-full" disabled={isSubmitting}>
                        {isSubmitting ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Verifying...
                            </>
                        ) : (
                            "Verify"
                        )}
                    </Button>
                </form>
            </div>
        </div>
    );
}

export default function VerifyAccount(): ReactElement {
    return (
        <Suspense
            fallback={
                <div className="flex justify-center items-center min-h-screen">
                    <Loader2 className="h-8 w-8 animate-spin" />
                </div>
            }
        >
            <VerifyAccountContent />
        </Suspense>
    );
}
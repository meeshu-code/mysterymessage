"use client";

import { Button } from "@/components/ui/button";
import { Suspense } from "react";
// import { Controller, Form, useForm } from "react-hook-form";
import { Controller, Form, useForm } from "react-hook-form";
import { Field, FieldLabel, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { toast } from "sonner"
import { ApiResponse } from "@/types/apiResponse";
import { zodResolver } from "@hookform/resolvers/zod";
import axios, { AxiosError } from "axios";

import * as z from "zod";
import { verifySchema } from "@/schemas/verifySchema";
import { useRouter, useParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import type { ReactElement } from "react";



export default function VerifyAccount(): ReactElement {
    const router = useRouter()
    const params = useParams<{ username: string }>();

    const [username, setUsername] = useState("");
    const [usernameMessage, setUsernameMessage] = useState("");
    const [isChecking, setIsChecking] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);


    const form = useForm<z.infer<typeof verifySchema>>({
        resolver: zodResolver(verifySchema),
    })

    const onSubmit = async (data: z.infer<typeof verifySchema>) => {
        try {
            const response = await axios.post(`/api/verify-code`, {
                username: params.username,
                code: data.code
            })

            toast.success("Success", {
                description: response.data.message,
            })
            router.replace('sign-in')
        } catch (error) {
            console.error("Error in signUp of user", error)
            const axiosError = error as AxiosError<ApiResponse>;
            let errorMessage = axiosError.response?.data.message
            toast.error("SignUp Failed", {
                description: errorMessage
            })
        }
    }



    return (
        <div className="flex justify-center items-center min-h-screen bg-grey-100">
            <div className="w-full max-w-md p-8 space-y-8 bg-white rounded-lg shadow-md">
                <div className="text-center">
                    <h1 className="text-4xl font-extrabold tracking-tight lg:text-5xl mb-6 ">
                        Verify Your Account
                    </h1>
                    <p className="mb-4">Enter the Verificatio Code send to your email</p>
                </div>

                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                        {/* Username Field */}
                        <Controller
                            name="code"
                            control={form.control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel htmlFor="verification code">Verification Code</FieldLabel>
                                    <Input
                                        {...field}
                                        id="verification code"
                                        placeholder="verification code"
                                        aria-invalid={fieldState.invalid}
                                        onChange={(e) => {
                                            field.onChange(e);
                                            setUsername(e.target.value);
                                        }}
                                    />
                                    {isChecking && <Loader2 className="h-4 w-4 animate-spin" />}
                                    {!isChecking && usernameMessage && (
                                        <p
                                            className={`text-sm ${usernameMessage === "Verification Code"
                                                ? "text-green-500"
                                                : "text-red-500"
                                                }`}
                                        >
                                            {usernameMessage}
                                        </p>
                                    )}
                                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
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
                </Form>
            </div>
        </div>
    )
}




"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useDebounceValue } from "usehooks-ts";
import { toast } from "sonner";
import { signUpSchema } from "@/schemas/signUpSchema";
import axios, { Axios } from 'axios'
import { AxiosError } from "axios";
import { ApiResponse } from "@/types/apiResponse";


import { Controller, Form } from "react-hook-form";
import { Field, FieldLabel, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";


const Page = () => {
    const [username, setUsername] = useState("");
    const [usernameMessage, setUsernameMessage] = useState("");
    const [isChecking, setIsChecking] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [debouncedUsername] = useDebounceValue(username, 500);
    const router = useRouter();

    // zod implementation
    const from = useForm<z.infer<typeof signUpSchema>>({
        resolver: zodResolver(signUpSchema),

        // from default state
        defaultValues: {
            username: "",
            email: "",
            password: ""
        }
    })

    //function for checking the username, this will trigger when the username updated
    useEffect(() => {
        const checkUsernameUnique = async () => {
            // checking the username wheather username is unique or not
            if (username) {
                setIsChecking(true)

                // set the state to empty
                setUsernameMessage("")

                try {
                    // get request bej raha aik specific route par
                    const response = await axios.get(`/api/check-username-unique?username= ${username}`)

                    setUsernameMessage(response.data.message)
                } catch (error) {
                    const axioserror = error as AxiosError<ApiResponse>;

                    setUsernameMessage(axioserror.response?.data.message ?? "Error checking username")
                } finally {
                    setIsChecking(false)
                }
            }
        }
        checkUsernameUnique() // run the above method to check wheather the username is unique or not
    }, [
        debouncedUsername
    ]
    )

    // how the submit method actually works
    const onSubmit = async (data: z.infer<typeof signUpSchema>) => { // the data containing by the onsubmit should always be contained by the submitHandler
        // activating the setIsSubmitting to show that someone is working
        setIsSubmitting(true)

        try {
            const response = await axios.post<ApiResponse>('/api/sign-up', data)

            // toast message
            toast.success("Success", {
                description: response.data.message,
            });

            // user will be redirected th the verify user to enter the verification code
            router.replace(`/verify/${username}`)
            setIsSubmitting(false)
        } catch (error) {
            console.error("Error in signUp of user", error)
            const axiosError = error as AxiosError<ApiResponse>;
            let errorMessage = axiosError.response?.data.message
            toast.error("SignUp Failed", {
                description: errorMessage
            })
            setIsSubmitting(false)
        }
    }
    return (
        <div className="flex justify-center items-center min-h-screen bg-gray-800">
            <div className="w-full max-w-md p-8 space-y-8 bg-white rounded-lg shadow-md">
                <div className="text-center">
                    <h1 className="text-4xl font-extrabold tracking-tight lg:text-5xl mb-6">
                        Join True Feedback
                    </h1>
                    <p className="mb-4">Sign up to start your anonymous adventure</p>
                </div>
                <form onSubmit={from.handleSubmit(onSubmit)} className="space-y-6">
                    {/* Username Field */}
                    <Controller
                        name="username"
                        control={from.control}
                        render={({ field, fieldState }) => (
                            <Field data-invalid={fieldState.invalid}>
                                <FieldLabel htmlFor="username">Username</FieldLabel>
                                <Input
                                    {...field}
                                    id="username"
                                    placeholder="username"
                                    aria-invalid={fieldState.invalid}
                                    onChange={(e) => {
                                        field.onChange(e);
                                        setUsername(e.target.value);
                                    }}
                                />
                                {isChecking && <Loader2 className="h-4 w-4 animate-spin" />}
                                {!isChecking && usernameMessage && (
                                    <p
                                        className={`text-sm ${usernameMessage === "Username is unique"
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

                    {/* Email Field */}
                    <Controller
                        name="email"
                        control={from.control}
                        render={({ field, fieldState }) => (
                            <Field data-invalid={fieldState.invalid}>
                                <FieldLabel htmlFor="email">Email</FieldLabel>
                                <Input
                                    {...field}
                                    id="email"
                                    type="email"
                                    placeholder="email@example.com"
                                    aria-invalid={fieldState.invalid}
                                />
                                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                            </Field>
                        )}
                    />

                    {/* Password Field */}
                    <Controller
                        name="password"
                        control={from.control}
                        render={({ field, fieldState }) => (
                            <Field data-invalid={fieldState.invalid}>
                                <FieldLabel htmlFor="password">Password</FieldLabel>
                                <Input
                                    {...field}
                                    id="password"
                                    type="password"
                                    placeholder="password"
                                    aria-invalid={fieldState.invalid}
                                />
                                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                            </Field>
                        )}
                    />

                    {/* Submit Button */}
                    <Button type="submit" className="w-full" disabled={isSubmitting}>
                        {isSubmitting ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Please wait
                            </>
                        ) : (
                            "Sign Up"
                        )}
                    </Button>
                </form>

                <div className="text-center mt-4">
                    <p>
                        Already a member?{' '}
                        <Link href="/sign-in" className="text-blue-600 hover:text-blue-800">
                            Sign In
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
};

export default Page;
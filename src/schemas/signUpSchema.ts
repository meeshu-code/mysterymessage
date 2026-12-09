import {z} from 'zod'

export const usernameValidation = z.
            string()
            .min(2, "Username must be atleat 2 characters")
            .max(20, "Username must not exceed 20 characters")
            .regex(/^[a-zA-z0-9_]+$/, "Username must not contain special characters")

export const signUpSchema = z.object({
    username : usernameValidation,
    email : z.string()
    .email({message : 'Invalid email address'}),
    password : z.
    string()
    .min(6, {message : "Password must be atleat 6 characters"})
    .max(20, {message : 'Password must not be greater then 20 characters'})
})
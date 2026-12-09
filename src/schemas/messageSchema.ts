import {z} from 'zod'

export const messageSchema = z.object({
    content : z.
    string()
    .min(20, {message : 'Content must be atleast 20 characters'})
    .max(300, {message : 'Content must be no longer then 300 characters'})
})

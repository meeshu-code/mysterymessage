import { text } from "stream/consumers"
import {z} from "zod"

export const answerSchema = z.object({
    text : z
    .string()
    .trim()
    .min(1, { message: "Answer cannot be empty" })
    .max(500, { message: "Answer must be no longer than 500 characters" }),
    visibality: z.enum(["public", "private"]),
})

export type AnswerInput = z.infer<typeof answerSchema>;
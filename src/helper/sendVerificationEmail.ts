import { resend } from "@/lib/resend";
import {verificationEmail} from "../../emails/verificationEmail";
import { ApiResponse } from "@/types/apiResponse";

export async function sendVerificationEmail(
    email : string,
    username : string,
    verifyCode : string
) :Promise<ApiResponse> {
    try {
        await resend.emails.send({
            from : 'onboarding@resend.com',
            to : email,
            subject : "Mystery Message | Verification Code",
            react : verificationEmail({username, opt : verifyCode})
        })
    } catch (emailError) {
        console.log("Error sending verification email",
            emailError
        )
        return {
            success : false, message : 'Failed to send verification email'
        }
    }
}
import dbConnect from "@/lib/dbConnect";
import UserModel from "@/model/User";
import { success } from "zod";
import { is } from "zod/locales";

export async function POST(request : Request) {
    await dbConnect()

    try {
        const {username, code} = await request.json();

        // decode the username, decode the username from the url
        const decodeUsername = decodeURIComponent(username)

        const user = await UserModel.findOne({
            username : decodeUsername
        })

        if(!user) {
            return Response.json({
                success : false,
                message : 'Username Not Found'
            }, {
                status : 500
            })
        }

        const isCodeValid = user.verifyCode === code

        const isCodeNotExpired = new Date(user.verifyCodeExpiry) > new Date

        if(isCodeValid && isCodeNotExpired){
            user.isVerified = true
            await user.save()

            return Response.json({
                success : true,
                message : 'Account Verified Successfully'
            }, {
                status : 200
            })
        } else if(isCodeNotExpired) {
            return Response.json({
                success : false,
                message : 'Verification Code has Expired, please sign-up again to get a new code '
            }, {
                status : 400
            })
        } else {
            return Response.json({
                success : false,
                message : "Incorrect Verification Code"
            }, {
                status : 400
            })
        }
    } catch (error) {
        console.error("Error Verifying user", error)

        return Response.json({
            success: false,
            message : "Error Verifying User"
        }, {
            status : 404
        })
    }
}  
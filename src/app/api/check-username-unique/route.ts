import dbConnect from "@/lib/dbConnect";
import UserModel from "@/model/User";
import {success, z} from 'zod'
import { usernameValidation } from "@/schemas/signUpSchema";

const usernameQuerySchema = z.object({
    username : usernameValidation
})

// GET method to check wheather username is existed/ valid or not

export async function GET(request : Request) {
    if(request.method !== 'GET') {
        return Response.json({
            success : false,
            message : "Method not Allowed"
        }, {
            status : 405
        })
    }
    await dbConnect()

    try {
        // get the url and extract the username from it
        const {searchParams} = new URL(request.url) // url mil gaya

        const queryParam = {
            username : searchParams.get("username")
        }

        // now validate it with zod
        const result = usernameQuerySchema.safeParse(queryParam)

        // agar parsing safe hogi , schema follow hoga to value mil jaye ge
        console.log(result);

        // if the result is not true then what would be 
        if(!result.success) {
            const usernameError = result.error.format().username?.errors || []

            return Response.json({
                success : false,
                message : usernameError?.length > 0?
                usernameError.join(',') : 'Invalid query parameter'
            } , {
                status : 400
                }
            )
        }

        // ab jo result aya hai usme se user ko lelo
        const {username} = result.data;

        const existingVerifiedUser = await UserModel.findOne({
            username, isVerified : true
        })

        if(existingVerifiedUser) {
            return Response.json({
                success : false,
                message : 'Username is Already Taken',
            }, {
                status : 400
            })
        }

        return Response.json({
            success : true,
            message : 'Username is unique'
        }, {
            status : 200
        })
    } catch (error) {
        console.error("Error checking username" , error);
        return Response.json({
            success : false,
            message : 'Error checking username'
        },{
            status : 500
        } )
    }
}
import { getServerSession } from "next-auth";
import { User } from "next-auth";
import UserModel from "@/model/User";
import dbConnect from "@/lib/dbConnect";
import { authOptions } from "../auth/[...nextauth]/options";
import { success } from "zod";
import mongoose from "mongoose";

export async function GET(request : Request) {
    // connecting database
    await dbConnect()
    // getting the user from the session
    const session = await getServerSession(authOptions)

    const user : User = session?.user as User

    if(!session || session.user) {
        return Response.json({
            success : true,
            message : "Not Authenticated"
        }, {
            status : 401
        })
    }

    // getting the userId from the user
    //const userId = user._id
    // converting this userId into mongoose objectId
    const userId = new mongoose.Types.ObjectId(user._id)

    try {
        const user = await UserModel.aggregate(
            [
                {$match : {id : userId}},
                {$unwind : '$messages'},
                {$sort : {'messages.sort.createdAt' : -1}},
                {$group : {_id : '$_id', messages : {$push : '$messages'}}}
            ]
        )

        // if the user not existed then return a response
        if(!user || user.length === 0) {
            return Response.json({
                success : false,
                message : 'User Not Found'
            }, {
                status : 401
            })
        }

        // if the user founds then return the success = true response to show that the user found
        return Response.json({
            success : true,
            message : user[0].messages
        }, {
            status : 200
        })
    } catch (error) {
        console.log("Error Getting Message");
        return Response.json({
            success : false,
            message : "Not Authenticated"
        } , {
            status : 500
        })
    }
}
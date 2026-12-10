import dbConnect from "@/lib/dbConnect";
import UserModel from "@/model/User";
import { User } from "next-auth";
import { Message } from "@/model/User";
import { success } from "zod";

export async function POST(request : Request) {
    await dbConnect()

    // get the username and content from the request coming from the frontend
    const {username, content} = await request.json()

    try {
        // find the user based on the username
        const user = await UserModel.findOne({username})

        // if the user not exists then return a respoonse
        if(!user) {
            return Response.json({
                success : false,
                message : 'User Not Found'
            }, {
                status : 404
            })
        }

        // is the user accepting the message
        if(!user.isAcceptingMessages) {
            return Response.json({
                success : false,
                message : "User is Not Accepting the Message"
            }, {
                status : 400
            })
        }

        const newMessage = {content, createdAt : new Date()}

        //push all the messages with data defined data type as Message
        user.messages.push(newMessage as Message)
        await user.save() // saving the user in database

        return Response.json({
            success : true,
            message : "Message send SuccessFully"
        }, {
            status : 200
        })
    } catch (error) {
        console.log("Error Adding Messages", error);
        return Response.json({
            success : false,
            message : "Internal server Error"
        }, {
            status : 500
        })
    }
}
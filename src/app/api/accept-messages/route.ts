import { getServerSession } from "next-auth";
import { authOptions } from "../auth/[...nextauth]/options";
import dbConnect from "@/lib/dbConnect";
import UserModel from "@/model/User";
import { User } from "next-auth";
import { success } from "zod";

// ab aik post request banaye ge to jaise he wo user par claick kare ga to wo flip ho jaye ga , on/off to accept message
export async function POST(request: Request) {
    await dbConnect()

    // want currently logged-in user
    const session = await getServerSession(authOptions)

    const user = session?.user as User
    // if session not exists or user not exists in the sessions then return an error
    if (!session || !session.user) {
        return Response.json({
            success: false,
            message: "Not Authenticated"
        }, {
            status: 401
        })
    }

    // get the userId that is injected in the user
    const userId = user._id
    // frontEnd send the flag with this request
    const { AcceptMessage } = await request.json()
    try {
        // now get the updatedUser 
        const updatedUser = await UserModel.findByIdAndUpdate(
            userId,
            { isAcceptingMessages: AcceptMessage },
            { new: true }
        )

        // if the updated user not found 
        if (!updatedUser) {
            return Response.json({
                success: false,
                message: "Failed to update user Status for Accepting Messages"
            }, { status: 401 })
        }

        return Response.json({
            success: true,
            message: "Message Acceptance status updated successfully", updatedUser
        }, {
            status: 200
        })
    } catch (error) {
        console.log("Failed to update user status to Accept Messages");

        return Response.json({
            status: false,
            message: "Failed to update user status to Accept Messages"
        }, {
            status: 401
        })
    }
}

export async function GET(request: Request) {
    const session = await getServerSession(authOptions)

    const user = session?.user as User
    if (!session || !session.user) {
        return Response.json({
            status: false,
            message: "Not Authenticated"
        }, {
            status: 401
        })
    }
    // get the userId store in the user
    const userId = user._id

    // try to get the user by userId
    try {
        const foundUser = await UserModel.findById(userId)

        // if the user not found
        if (!foundUser) {
            return Response.json({
                success: false,
                message: "User Not Found"
            }, {
                status: 404
            })
        }

        return Response.json({
            success: true,
            message: "User Found Successfully",
            isAcceptingMessages: foundUser.isAcceptingMessages
        }, {
            status: 200
        })
    } catch (error) {
        console.log("Failed to update user status to Accept Messages");

        return Response.json({
            success: false,
            message: "Failed to update user status to Accept Messages"
        }, {
            status: 500
        })
    }
}
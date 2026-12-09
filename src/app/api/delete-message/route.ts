import dbConnect from "@/lib/dbConnect";
import UserModel from "@/model/User";
import { getServerSession } from "next-auth";
import {User} from "next-auth"
import {Message} from "@/model/User"
import { NextRequest } from "next/server";
import { authOptions } from "../auth/[...nextauth]/options";
import { success } from "zod";

export async function Delete(request : Request, {params} : {params : {
    messageId : string

}}) {
        const messageId = params.messageId;
        const session = await getServerSession(authOptions);
        const user :User = session?.user as User

        if(!session || !session.user) {
            return Response.json({
                success : false,
                message : "Not Authenticated"
            }, {
                status : 401
            })
        }

        try {
            // update result
            const updateResult = await UserModel.updateOne(
                {
                    _id : user._id,
                }, {
                    $pull : {messages : {
                        _id : messageId // documentId in mongoDb
                    }}
                }
            )

            if(updateResult.modifiedCount === 0) {
                return Response.json({
                    success : false,
                    message : "Message Not Found"
                }, {
                    status : 404
                })
            }

            return Response.json({
                success : true,
                message : "Message Deleted"
            }, {status : 200})
        } catch (error) {
            return Response.json({
                success : false,
                message : "Error Deleting Message"
            }, {
                status : 500
            })
        }
}
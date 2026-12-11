import { getServerSession } from "next-auth";
import { User } from "next-auth";
import UserModel from "@/model/User";
import dbConnect from "@/lib/dbConnect";
import { authOptions } from "../../auth/[...nextauth]/options";
import mongoose from "mongoose";

export async function DELETE(
    request: Request,
    { params }: { params: Promise<{ messageid: string }> }
) {
    const { messageid } = await params;
    await dbConnect();

    const session = await getServerSession(authOptions);
    const _user: User = session?.user as User;

    if (!session || !_user) {
        return Response.json(
            { success: false, message: "Not Authenticated" },
            { status: 401 }
        );
    }

    try {
        const updateResult = await UserModel.updateOne(
            { _id: new mongoose.Types.ObjectId(_user._id) },
            { $pull: { messages: { _id: new mongoose.Types.ObjectId(messageid) } } }
        );

        if (updateResult.modifiedCount === 0) {
            return Response.json(
                { success: false, message: "Message not found or already deleted" },
                { status: 404 }
            );
        }

        return Response.json(
            { success: true, message: "Message Deleted" },
            { status: 200 }
        );
    } catch (error) {
        console.error("Error Deleting Message:", error);
        return Response.json(
            { success: false, message: "Error Deleting Message" },
            { status: 500 }
        );
    }
}
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import mongoose from "mongoose";
import { authOptions } from "@/app/api/auth/[...nextauth]/options"; // Agar authOptions kisi aur path par ho to usay adjust kar lein
import dbConnect from "@/lib/dbConnect";
import UserModel from "@/model/User";
import { answerSchema } from "@/schemas/answerSchema";

type RouteContext = {
    params: Promise<{ messageid: string }>;
};

async function getAuthenticatedUserAndValidateId(messageid: string) {
    const session = await getServerSession(authOptions);
    if (!session || !session.user?._id) {
        return {
            errorResponse: NextResponse.json(
                { success: false, message: "Not authenticated" },
                { status: 401 }
            ),
        };
    }

    if (!mongoose.Types.ObjectId.isValid(messageid)) {
        return {
            errorResponse: NextResponse.json(
                { success: false, message: "Invalid message ID" },
                { status: 400 }
            ),
        };
    }

    return {
        userId: new mongoose.Types.ObjectId(session.user._id),
        messageObjectId: new mongoose.Types.ObjectId(messageid),
    };
}

// POST: Naya answer add karna
export async function POST(request: NextRequest, context: RouteContext) {
    await dbConnect();

    const { messageid } = await context.params;
    const authCheck = await getAuthenticatedUserAndValidateId(messageid);
    if ("errorResponse" in authCheck) return authCheck.errorResponse;

    try {
        const body = await request.json();
        const parsed = answerSchema.safeParse(body);
        if (!parsed.success) {
            return NextResponse.json(
                {
                    success: false,
                    message: parsed.error.issues[0]?.message ?? "Invalid answer input",
                },
                { status: 400 }
            );
        }

        const userDoc = await UserModel.findOne(
            { _id: authCheck.userId, "messages._id": authCheck.messageObjectId },
            { "messages.$": 1 }
        );

        if (!userDoc || !userDoc.messages?.length) {
            return NextResponse.json(
                { success: false, message: "Message not found or unauthorized" },
                { status: 404 }
            );
        }

        if (userDoc.messages[0].answer) {
            return NextResponse.json(
                {
                    success: false,
                    message: "An answer already exists for this message. Use PATCH to edit.",
                },
                { status: 409 }
            );
        }

        const newAnswer = {
            text: parsed.data.text,
            visibility: parsed.data.visibality,
            repliedAt: new Date(),
        };

        await UserModel.updateOne(
            { _id: authCheck.userId, "messages._id": authCheck.messageObjectId },
            { $set: { "messages.$.answer": newAnswer } }
        );

        return NextResponse.json(
            {
                success: true,
                message: "Answer posted successfully",
                answer: newAnswer,
            },
            { status: 201 }
        );
    } catch (error) {
        console.error("Error creating answer:", error);
        return NextResponse.json(
            { success: false, message: "Error creating answer" },
            { status: 500 }
        );
    }
}

// PATCH: Mojooda answer ko update/edit karna
export async function PATCH(request: NextRequest, context: RouteContext) {
    await dbConnect();

    const { messageid } = await context.params;
    const authCheck = await getAuthenticatedUserAndValidateId(messageid);
    if ("errorResponse" in authCheck) return authCheck.errorResponse;

    try {
        const body = await request.json();
        const parsed = answerSchema.safeParse(body);
        if (!parsed.success) {
            return NextResponse.json(
                {
                    success: false,
                    message: parsed.error.issues[0]?.message ?? "Invalid answer input",
                },
                { status: 400 }
            );
        }

        const updatedAnswer = {
            text: parsed.data.text,
            visibility: parsed.data.visibality,
            repliedAt: new Date(),
        };

        const result = await UserModel.updateOne(
            { _id: authCheck.userId, "messages._id": authCheck.messageObjectId },
            { $set: { "messages.$.answer": updatedAnswer } }
        );

        if (result.matchedCount === 0) {
            return NextResponse.json(
                { success: false, message: "Message not found or unauthorized" },
                { status: 404 }
            );
        }

        return NextResponse.json(
            {
                success: true,
                message: "Answer updated successfully",
                answer: updatedAnswer,
            },
            { status: 200 }
        );
    } catch (error) {
        console.error("Error updating answer:", error);
        return NextResponse.json(
            { success: false, message: "Error updating answer" },
            { status: 500 }
        );
    }
}

// DELETE: Sirf answer ko remove karna (message baqi rahega)
export async function DELETE(_request: NextRequest, context: RouteContext) {
    await dbConnect();

    const { messageid } = await context.params;
    const authCheck = await getAuthenticatedUserAndValidateId(messageid);
    if ("errorResponse" in authCheck) return authCheck.errorResponse;

    try {
        const result = await UserModel.updateOne(
            { _id: authCheck.userId, "messages._id": authCheck.messageObjectId },
            { $unset: { "messages.$.answer": "" } }
        );

        if (result.matchedCount === 0) {
            return NextResponse.json(
                { success: false, message: "Message not found or unauthorized" },
                { status: 404 }
            );
        }

        return NextResponse.json(
            {
                success: true,
                message: "Answer deleted successfully",
            },
            { status: 200 }
        );
    } catch (error) {
        console.error("Error deleting answer:", error);
        return NextResponse.json(
            { success: false, message: "Error deleting answer" },
            { status: 500 }
        );
    }
}
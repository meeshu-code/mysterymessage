import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import UserModel from "@/model/User";

type RouteContext = {
    params: Promise<{ username: string }>;
};

export async function GET(_request: NextRequest, context: RouteContext) {
    await dbConnect();

    const { username } = await context.params;
    const normalizedUsername = username?.trim().toLowerCase();

    if (!normalizedUsername) {
        return NextResponse.json(
            { success: false, message: "Username is required" },
            { status: 400 }
        );
    }

    try {
        const result = await UserModel.aggregate([
            {
                $match: {
                    username: normalizedUsername,
                    isVerified: true,
                },
            },
            { $unwind: "$messages" },
            {
                $match: {
                    "messages.answer.visibility": "public",
                    "messages.answer.text": { $type: "string", $ne: "" },
                },
            },
            { $sort: { "messages.answer.repliedAt": -1, "messages.createdAt": -1 } },
            {
                $project: {
                    _id: 0,
                    messageId: { $toString: "$messages._id" },
                    content: "$messages.content",
                    createdAt: "$messages.createdAt",
                    answer: {
                        text: "$messages.answer.text",
                        visibility: "$messages.answer.visibility",
                        repliedAt: "$messages.answer.repliedAt",
                    },
                },
            },
        ]);

        return NextResponse.json(
            {
                success: true,
                username: normalizedUsername,
                answers: result,
            },
            { status: 200 }
        );
    } catch (error) {
        console.error("Error fetching public answers:", error);
        return NextResponse.json(
            { success: false, message: "Failed to load public answers" },
            { status: 500 }
        );
    }
}
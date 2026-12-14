import dbConnect from "@/lib/dbConnect";
import UserModel, { Message } from "@/model/User";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { messageSchema } from "@/schemas/messageSchema";

const SEND_MESSAGE_RATE_LIMIT = {
    windowMs: 60 * 1000,
    maxRequest: 5,
};

export async function POST(request: Request) {
    try {
        const ip = getClientIp(request);
        const body = await request.json();
        const { username, content } = body ?? {};

        const normalizedUsername =
            typeof username === "string" ? username.trim().toLowerCase() : "";

        if (!normalizedUsername) {
            return Response.json(
                {
                    success: false,
                    message: "Username is required",
                },
                { status: 400 }
            );
        }

        const rateLimitKey = `send-message:${ip}:${normalizedUsername}`;
        const rateStatus = checkRateLimit(rateLimitKey, SEND_MESSAGE_RATE_LIMIT);

        if (!rateStatus.allowed) {
            return Response.json(
                {
                    success: false,
                    message: `Too many messages sent. Please wait ${rateStatus.resetAfterSecond} seconds before trying again.`,
                    retryAfter: rateStatus.resetAfterSecond,
                },
                {
                    status: 429,
                    headers: {
                        "Retry-After": String(rateStatus.resetAfterSecond),
                        "X-RateLimit-Limit": String(rateStatus.limit),
                        "X-RateLimit-Remaining": String(rateStatus.remaining),
                    },
                }
            );
        }

        const parsedContent = messageSchema.safeParse({ content });
        if (!parsedContent.success) {
            return Response.json(
                {
                    success: false,
                    message:
                        parsedContent.error.issues[0]?.message ?? "Invalid message content",
                },
                { status: 400 }
            );
        }

        await dbConnect();

        const user = await UserModel.findOne({ username: normalizedUsername });

        if (!user) {
            return Response.json(
                {
                    success: false,
                    message: "User Not Found",
                },
                { status: 404 }
            );
        }

        if (!user.isAcceptingMessages) {
            return Response.json(
                {
                    success: false,
                    message: "User is Not Accepting the Message",
                },
                { status: 400 }
            );
        }

        const newMessage = {
            content: parsedContent.data.content,
            createdAt: new Date(),
        };

        user.messages.push(newMessage as Message);
        await user.save();

        return Response.json(
            {
                success: true,
                message: "Message send SuccessFully",
            },
            {
                status: 200,
                headers: {
                    "X-RateLimit-Limit": String(rateStatus.limit),
                    "X-RateLimit-Remaining": String(rateStatus.remaining),
                },
            }
        );
    } catch (error) {
        console.error("Error Adding Messages:", error);
        return Response.json(
            {
                success: false,
                message: "Internal server Error",
            },
            { status: 500 }
        );
    }
}
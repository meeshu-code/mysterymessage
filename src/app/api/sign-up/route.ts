import bcrypt from "bcryptjs";
import UserModel from "@/model/User"
import dbConnect from "@/lib/dbConnect";
import { sendVerificationEmail } from "@/helper/sendVerificationEmail";
import { ApiResponse } from "@/types/apiResponse";
import { success } from "zod";

export async function POST(request : Request) {
    await dbConnect()

    try {
        const {username, email, password} = await request.json()
        const existingUserVerifiedByUsername = await UserModel.findOne({
            username, 
            isVerified : true
        })

        if(existingUserVerifiedByUsername) {
            return Response.json({
                success : false,
                message : 'Username is Already Taken'
            }, {status : 400})
        }
        // finding the existing user by email 
        const existingUserVerifiedByEmail = await UserModel.findOne({email})
        const verifyCode = Math.floor(100000 + Math.random() * 900000).toString()

        if(existingUserVerifiedByEmail) {
            if(existingUserVerifiedByEmail.isVerified) {
                return Response.json({
                success : false,
                message : "User Already existed with this email"
            }, {status : 400})
            } else {
                const hashedPassword = await bcrypt.hash(password, 10)
                // overrigth the password
                existingUserVerifiedByEmail.password = hashedPassword;
                existingUserVerifiedByEmail.verifyCode = verifyCode;
                existingUserVerifiedByEmail.verifyCodeExpiry = new Date(Date.now() + 3600000);
                await existingUserVerifiedByEmail.save()
            }
        } else {
            // registering the user and hashing the password
            const hashedPassword = await bcrypt.hash(password, 10);
            const expiryDate = new Date()
            expiryDate.setHours(expiryDate.getHours() + 1)

            // save the user in the database
            const newUser = new UserModel({
                username,
                email,
                password: hashedPassword,
                verifyCode,
                verifyCodeExpiry: expiryDate,
                isVerified: false,
                isAcceptingMessages: true,
                messages: []
            })

            await newUser.save()
        }

        // sendVerificationEMail
        const emailResponse = await sendVerificationEmail(
            email,
            username,
            verifyCode
        )

        // if emailResponse don't have response as successfull then 
        if(!emailResponse.success) {
            return Response.json({
                success : false,
                message : emailResponse.message
            }, {status : 500})
        }

        // if gets the success then return the response
        return Response.json({
                success : true,
                message : "User registered successfully. Please verify your email"
            }, {status : 200})

    } catch (error) {
        console.log('Error registering User');
        return Response.json({
            success : false,
            message : "Error registering User"
        }, {
            status : 500
        })
    }
}
"use client";

import { User } from "next-auth";
import React from "react";
import { Link } from "lucide-react";
import { useSession, signOut } from "next-auth/react";
import { Button } from "./ui/button";
import { buttonVariants } from "@/components/ui/button";



const Navbar = () => {
    const { data: session } = useSession() // ye sirf client side par work karta hai 

    const user: User = session?.user as User

    return (
        <nav className="p-4 md:p-6 shadow-md">
            <div className="container mx-auto flex flex-col md:flex-row justify-between
            items-center">
                <a className="text-xl font-bold mb-4 md:mb-0" href="#">Mystery Message</a>
                {
                    session ? (
                        <>
                            <span className="mr-4">Welcome, {user?.username || user?.email}</span>
                            <Button className="w-full md:w-auto" onClick={() => signOut()}>Logout</Button>
                        </>
                    ) : (
                        <Link
                            href="/sign-in"
                            className={buttonVariants({ variant: "outline" })} // or default variant: buttonVariants()
                        >
                            Login
                        </Link>
                    )
                }
            </div>
        </nav>
    )
}

export default Navbar
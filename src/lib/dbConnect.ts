import mongoose from "mongoose";

type ConnectionObject = { // Define a type for the connection object
    isConnected?: number;
};

const connection: ConnectionObject = {};

async function dbConnect() : Promise<void> { // Check if we are already connected
    if(connection.isConnected) { // Use existing database connection
        console.log('Already connected to database');
        return;
    }

    try {
        const db = await mongoose.connect(process.env.MONGODB_URI as string || '', {}); // Use new database connection

        connection.isConnected = db.connections[0].readyState; // 0 = disconnected, 1 = connected, 2 = connecting, 3 = disconnecting
        console.log("DB Connected Successfully");
    } catch (error) {
        console.error('Error connecting to database:', error);
        process.exit(1); // Exit the process with an error code
    }
}

export default dbConnect; // Export the dbConnect function as the default export
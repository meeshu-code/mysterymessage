// defining rate limit entry type || it defines the structure of individual rate limit record
type RateLimitEntry = {
    timestamps: number[];
}

// defining rate limiting configuration type || this type defines the configuration of rate limit records
type RateLimitConfig = {
    windowMs: number;
    maxRequest: number;
}

// defining rate limiting result || this type defines the structure of the result returned by the checkRateLimit function
export type RateLimitResult = {
    allowed: boolean;
    limit: number;
    remaining: number;
    resetAfterSecond: number
}

// creating a global rate limit store || this store is used to keep track of the rate limit records for different clients
const globalForRateLimit = globalThis as typeof globalThis & {
    __mysteryRateLimitStore?: Map<string, RateLimitEntry>;
};

// initialize rate limit store || this store is used to keep track of the rate limit records for different clients
const rateLimitStore =
    globalForRateLimit.__mysteryRateLimitStore ?? new Map<string, RateLimitEntry>();

// saving the store globally || this is done to ensure that the rate limit records persist across different invocations of the function
if (!globalForRateLimit.__mysteryRateLimitStore) {
    globalForRateLimit.__mysteryRateLimitStore = rateLimitStore;
}

// checkRateLimit function || this function checks whether a client has exceeded the rate limit based on the provided configuration and returns the result
export function checkRateLimit(
    key: string,
    config: RateLimitConfig
): RateLimitResult {
    // getting the current timestamps
    const now = Date.now(); // getting the current timestamp in milliseconds

    // calculating the beginning of the time window
    const windowStart = now - config.windowMs // calculating the beginning of the time window by subtracting the configured window duration from the current timestamp

    // retrieving the client existing record 
    const existing = rateLimitStore.get(key);

    // filter valid timestamps
    const validTimeStamps = (existing?.timestamps ?? []).filter(ts => ts > windowStart)
    // checking wheather the client request limit exceed
    if (validTimeStamps.length >= config.maxRequest) {
        // finding the oldest timestamps
        const oldestTimestamp = validTimeStamps[0];
        // calculating reset time
        const resetAfterMs = Math.max(oldestTimestamp + config.windowMs - now, 1000);
        // convert the millisecond into second
        const resetAfterSeconds = Math.ceil(resetAfterMs / 1000);

        // updating the client record
        rateLimitStore.set(key, { timestamps: validTimeStamps });

        // returning the the rejected result
        return {
            allowed: false,
            limit: config.maxRequest,
            remaining: 0,
            resetAfterSecond: resetAfterSeconds,
        };
    }

    // adding the current timestamp
    validTimeStamps.push(now);

    // saving the updated record
    rateLimitStore.set(key, {
        timestamps: validTimeStamps
    });

    // checking the store size
    if (rateLimitStore.size > 500) {
        // iterating through the stored clients
        for (const [storedKey, entry] of rateLimitStore.entries()) {
            // filtering the active timestamps
            const active = entry.timestamps.filter((ts) => ts > windowStart);
            // removing the inactive clients
            if (active.length === 0) { // removing the inactive clients from the store if they have no active timestamps within the current time window
                rateLimitStore.delete(storedKey);
            } else { // updating the active clients
                rateLimitStore.set(storedKey, { timestamps: active });
            }
        }
    }

    return { // returning the allowed result
        allowed: true,
        limit: config.maxRequest,
        remaining: Math.max(config.maxRequest - validTimeStamps.length, 0),
        resetAfterSecond: Math.ceil(config.windowMs / 1000),
    };
}

// identifies the client ip address from an incoming http request
export function getClientIp(request: Request): string {
    const forwardedFor = request.headers.get("x-forwarded-for"); // checking for the x-forwarded-for header, which may contain the original client IP address if the request has passed through a proxy or load balancer
    if (forwardedFor) {
        const firstIp = forwardedFor.split(",")[0]?.trim(); // extracting the first IP address from the x-forwarded-for header, which may contain multiple IP addresses separated by commas
        if (firstIp) return firstIp; // returning the first IP address from the x-forwarded-for header if it exists
    }
    // checking for the real ip address from the request headers
    const realIp = request.headers.get("x-real-ip")?.trim();
    if (realIp) return realIp;

    return "unknown-ip"; // returning a default value if no IP address is found in the headers
}

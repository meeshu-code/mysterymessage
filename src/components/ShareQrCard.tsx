"use client";

import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";

import {
    Check,
    Copy,
    Download,
    ExternalLink,
    Loader2,
    QrCode,
    RefreshCw,
    Share2,
    AlertCircle,
} from "lucide-react";

import { toast } from "sonner";

import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";

import { Button } from "@/components/ui/button";

// ------------------------------------------
// TYPES
// ------------------------------------------

type ShareTarget = "ask" | "answers";

type ShareQrCardProps = {
    username: string;
};

// ------------------------------------------
// MAIN COMPONENT
// ------------------------------------------

export function ShareQrCard({
    username,
}: ShareQrCardProps) {

    // Selected sharing destination
    const [target, setTarget] = useState<ShareTarget>("ask");

    // Browser origin
    const [origin, setOrigin] = useState("");

    // QR image
    const [qrDataUrl, setQrDataUrl] = useState("");

    // Loading and error states
    const [isGeneratingQr, setIsGeneratingQr] = useState(false);
    const [qrError, setQrError] = useState("");

    // Copy state
    const [copied, setCopied] = useState(false);

    // Retry counter
    const [retryCount, setRetryCount] = useState(0);

    // ----------------------------------------
    // GET BROWSER ORIGIN
    // ----------------------------------------

    useEffect(() => {
        setOrigin(window.location.origin);
    }, []);

    // ----------------------------------------
    // GENERATE SHAREABLE URL
    // ----------------------------------------

    const {
        relativePath,
        shareUrl,
        titleText,
        helperText,
    } = useMemo(() => {

        const cleanUsername = encodeURIComponent(username.trim());

        const path =
            target === "ask"
                ? `/u/${cleanUsername}`
                : `/u/${cleanUsername}/answers`;

        return {
            relativePath: path,

            shareUrl: origin
                ? `${origin}${path}`
                : "",

            titleText:
                target === "ask"
                    ? "Anonymous Message Link & QR"
                    : "Public Q&A Link & QR",

            helperText:
                target === "ask"
                    ? "Let people send you anonymous messages."
                    : "Let people view your public answers.",
        };

    }, [origin, target, username]);

    // ----------------------------------------
    // GENERATE QR CODE
    // ----------------------------------------

    useEffect(() => {

        if (!shareUrl) return;

        let isActive = true;

        // Reset previous result
        setQrDataUrl("");
        setQrError("");
        setIsGeneratingQr(true);

        QRCode.toDataURL(shareUrl, {
            width: 320,
            margin: 2,
            errorCorrectionLevel: "M",
            type: "image/png",
        })
            .then((dataUrl) => {

                if (!isActive) return;

                setQrDataUrl(dataUrl);

            })
            .catch((error) => {

                if (!isActive) return;

                console.error("QR generation failed:", error);

                setQrError(
                    "Unable to generate QR code. Please try again."
                );

            })
            .finally(() => {

                if (!isActive) return;

                setIsGeneratingQr(false);

            });

        // Prevent stale requests from updating state
        return () => {
            isActive = false;
        };

    }, [shareUrl, retryCount]);

    // ----------------------------------------
    // COPY LINK
    // ----------------------------------------

    const handleCopyLink = async () => {

        if (!shareUrl) return;

        try {

            await navigator.clipboard.writeText(shareUrl);

            setCopied(true);

            toast.success("Link copied successfully!");

        } catch (error) {

            console.error("Clipboard error:", error);

            toast.error("Unable to copy link.");

        }

    };

    // ----------------------------------------
    // DOWNLOAD QR CODE
    // ----------------------------------------

    const handleDownloadQr = () => {

        if (!qrDataUrl) return;

        const link = document.createElement("a");

        link.href = qrDataUrl;

        link.download = `${username}-${target}-qr.png`;

        document.body.appendChild(link);

        link.click();

        document.body.removeChild(link);

        toast.success("QR code download started!");

    };

    // ----------------------------------------
    // NATIVE SHARE API
    // ----------------------------------------

    const handleNativeShare = async () => {

        if (!shareUrl) return;

        try {

            if (typeof navigator.share === "function") {

                await navigator.share({
                    title: titleText,
                    text: helperText,
                    url: shareUrl,
                });

            } else if (navigator.clipboard) {

                await navigator.clipboard.writeText(shareUrl);

                toast.success("Link copied successfully!");

            } else {

                toast.error("Sharing is not supported on this device.");

            }

        } catch (error) {

            if (
                error instanceof Error &&
                error.name === "AbortError"
            ) {
                return;
            }

            console.error("Share failed:", error);

            toast.error("Unable to share this link.");

        }

    };
    // RETRY QR GENERATION
    const handleRetry = () => {
        setRetryCount((previous) => previous + 1);

    };
    // UI
    
    return (

        <Card className="border bg-white shadow-sm">

            {/* HEADER */}

            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">

                <div className="space-y-1">

                    <CardTitle className="flex items-center gap-2 text-lg">

                        <QrCode className="h-5 w-5" />

                        {titleText}

                    </CardTitle>

                    <p className="text-sm text-muted-foreground">
                        {helperText}
                    </p>

                </div>

                {/* TARGET SELECTOR */}

                <div className="inline-flex self-start rounded-lg border bg-slate-100 p-1">

                    <button
                        type="button"
                        onClick={() => {
                            setTarget("ask");
                            setCopied(false);
                        }}
                        aria-pressed={target === "ask"}
                        className={`rounded-md px-3 py-2 text-xs font-medium ${target === "ask"
                                ? "bg-white text-slate-900 shadow-sm"
                                : "text-slate-600"
                            }`}
                    >
                        Ask Link
                    </button>

                    <button
                        type="button"
                        onClick={() => {
                            setTarget("answers");
                            setCopied(false);
                        }}
                        aria-pressed={target === "answers"}
                        className={`rounded-md px-3 py-2 text-xs font-medium ${target === "answers"
                                ? "bg-white text-slate-900 shadow-sm"
                                : "text-slate-600"
                            }`}
                    >
                        Public Q&A
                    </button>

                </div>

            </CardHeader>

            {/* MAIN CONTENT */}

            <CardContent className="grid grid-cols-1 items-center gap-6 md:grid-cols-[220px_1fr]">

                {/* QR PREVIEW */}

                <div className="flex flex-col items-center justify-center rounded-xl border bg-slate-50 p-4">

                    {isGeneratingQr && (

                        <div className="flex h-44 w-44 items-center justify-center">

                            <Loader2 className="h-8 w-8 animate-spin text-slate-500" />

                        </div>

                    )}

                    {qrError && !isGeneratingQr && (

                        <div className="flex h-44 w-44 flex-col items-center justify-center gap-3 text-center">

                            <AlertCircle className="h-8 w-8 text-red-500" />

                            <p className="text-xs text-red-600">
                                {qrError}
                            </p>

                            <Button
                                size="sm"
                                variant="outline"
                                onClick={handleRetry}
                            >
                                <RefreshCw className="mr-2 h-3 w-3" />
                                Retry
                            </Button>

                        </div>

                    )}

                    {qrDataUrl && !isGeneratingQr && !qrError && (

                        <img
                            src={qrDataUrl}
                            alt={`QR code for ${target}`}
                            className="h-44 w-44 rounded-lg border bg-white p-2"
                        />

                    )}

                    <span className="mt-3 text-xs text-slate-500">
                        Scan with phone camera
                    </span>

                </div>

                {/* SHARE LINK */}

                <div className="space-y-4">

                    <div className="space-y-2">

                        <label
                            htmlFor="shareable-url-input"
                            className="text-xs font-semibold uppercase text-slate-500"
                        >
                            Shareable URL
                        </label>

                        <div className="flex flex-col gap-2 sm:flex-row">

                            <input
                                id="shareable-url-input"
                                type="text"
                                readOnly
                                value={shareUrl}
                                placeholder="Generating share link..."
                                className="w-full min-w-0 rounded-md border bg-slate-50 px-3 py-2 text-sm"
                            />

                            <Button
                                type="button"
                                onClick={handleCopyLink}
                                disabled={!shareUrl}
                                className="shrink-0"
                            >

                                {copied ? (
                                    <>
                                        <Check className="mr-2 h-4 w-4" />
                                        Copied
                                    </>
                                ) : (
                                    <>
                                        <Copy className="mr-2 h-4 w-4" />
                                        Copy Link
                                    </>
                                )}

                            </Button>

                        </div>

                    </div>

                    {/* ACTION BUTTONS */}

                    <div className="flex flex-wrap gap-2">

                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={handleDownloadQr}
                            disabled={!qrDataUrl || isGeneratingQr}
                        >
                            <Download className="mr-2 h-4 w-4" />
                            Download PNG
                        </Button>

                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={handleNativeShare}
                            disabled={!shareUrl}
                        >
                            <Share2 className="mr-2 h-4 w-4" />
                            Share Link
                        </Button>

                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={!relativePath}
                            onClick={() => {
                                if (relativePath) {
                                    window.open(relativePath, "_blank", "noopener,noreferrer");
                                }
                            }}
                        >
                            <ExternalLink className="mr-2 h-4 w-4" />
                            Preview
                        </Button>

                    </div>

                </div>

            </CardContent>

        </Card>

    );

}
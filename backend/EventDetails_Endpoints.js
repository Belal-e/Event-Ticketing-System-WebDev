import express from 'express';
import mongoose from 'mongoose';
import crypto from 'crypto';
import { Events, Bookings } from './Database_Connection.js';
import { authenticateToken } from './auth.js';

const router = express.Router();
router.use(express.json());

//========================================================Api Calls for EventDetails======================================================================

function isValidObjectId(id) {
    return typeof id === "string" && mongoose.Types.ObjectId.isValid(id);
}

function generateTicketCode() {
    const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
    return `TKT-${suffix}`;
}

//simple fallback summarizer when GEMINI_API_KEY is not set
function buildFallbackSummary(comments, eventTitle, rating) {
    const positiveWords = ["great", "amazing", "awesome", "love", "loved", "good", "best", "fun", "enjoy", "enjoyed", "excellent", "fantastic", "organized", "clean", "nice", "perfect", "worth", "wonderful"];
    const negativeWords = ["bad", "worst", "late", "delay", "delayed", "poor", "terrible", "crowded", "rude", "scam", "expensive", "dirty", "disappointed", "horrible", "cancel", "cancelled", "slow", "chaotic"];

    let posHits = 0;
    let negHits = 0;
    const topicCounts = {};
    const topicKeywords = {
        organization: ["organized", "organization", "queue", "entry", "gate", "check-in", "checkin", "staff"],
        sound: ["sound", "audio", "music", "speaker", "loud", "quiet", "mic"],
        venue: ["venue", "stadium", "hall", "seat", "seats", "clean", "crowded", "parking", "location"],
        timing: ["late", "delay", "delayed", "time", "timing", "start", "early", "schedule"],
        price: ["price", "expensive", "cheap", "value", "worth", "ticket", "refund"]
    };

    for (const text of comments) {
        const lower = text.toLowerCase();
        for (const w of positiveWords) {
            if (lower.includes(w)) posHits += 1;
        }
        for (const w of negativeWords) {
            if (lower.includes(w)) negHits += 1;
        }
        for (const [topic, words] of Object.entries(topicKeywords)) {
            if (words.some((w) => lower.includes(w))) {
                topicCounts[topic] = (topicCounts[topic] || 0) + 1;
            }
        }
    }

    const sentiment =
        posHits > negHits ? "positive" : negHits > posHits ? "negative" : "mixed";

    const topTopics = Object.entries(topicCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([topic]) => topic);

    const highlights = [];
    if (sentiment === "positive") highlights.push("Mostly positive feedback");
    else if (sentiment === "negative") highlights.push("Several concerns raised");
    else highlights.push("Mixed attendee feedback");

    if (rating != null) highlights.push(`Average rating: ${Number(rating).toFixed(1)}/5`);
    for (const topic of topTopics) {
        highlights.push(`Frequent topic: ${topic}`);
    }

    const topicText = topTopics.length > 0
        ? ` Attendees most often mentioned ${topTopics.join(", ")}.`
        : "";
    const sentimentSentence =
        sentiment === "positive"
            ? `Attendees generally enjoyed ${eventTitle} based on ${comments.length} comment${comments.length === 1 ? "" : "s"}.`
            : sentiment === "negative"
            ? `Attendees reported several issues with ${eventTitle} across ${comments.length} comment${comments.length === 1 ? "" : "s"}.`
            : `Feedback for ${eventTitle} is mixed across ${comments.length} comment${comments.length === 1 ? "" : "s"}.`;

    return {
        summary: `${sentimentSentence}${topicText}`,
        sentiment,
        highlights,
        commentCount: comments.length,
        source: "fallback"
    };
}

//AI comment summary for an event
// /event/:eventId/summary
router.get('/:eventId/summary', async (req, res) => {
    try {
        const { eventId } = req.params;
        if (!isValidObjectId(eventId)) {
            return res.status(400).json({ error: "Invalid event ID." });
        }

        const event = await Events.findById(eventId)
            .select("title Comments Rating")
            .lean();

        if (!event) {
            return res.status(404).json({ error: "Event not found." });
        }

        const comments = (event.Comments || [])
            .map((entry) => (typeof entry === "string" ? entry : entry?.Comment || ""))
            .map((text) => text.trim())
            .filter(Boolean);

        if (comments.length === 0) {
            return res.status(200).json({
                summary: "No comments to summarize yet.",
                sentiment: "neutral",
                highlights: [],
                commentCount: 0,
                source: "none"
            });
        }

        const apiKey = process.env.GEMINI_API_KEY;
        if (apiKey) {
            try {
                const prompt = [
                    `Summarize attendee comments for the event "${event.title}".`,
                    `Return ONLY valid JSON with this exact shape: {"summary": string (2-3 sentences), "sentiment": "positive" | "mixed" | "negative" | "neutral", "highlights": string[] (up to 4 short bullet points)}.`,
                    "Comments:",
                    ...comments.map((c, idx) => `${idx + 1}. ${c}`)
                ].join("\n");

                const geminiRes = await fetch(
                    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
                    {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            contents: [{ parts: [{ text: prompt }] }],
                            generationConfig: { responseMimeType: "application/json" }
                        })
                    }
                );

                if (geminiRes.ok) {
                    const geminiJson = await geminiRes.json();
                    const rawText = geminiJson?.candidates?.[0]?.content?.parts?.[0]?.text || "";
                    const parsed = JSON.parse(rawText);
                    if (parsed && typeof parsed.summary === "string") {
                        return res.status(200).json({
                            summary: parsed.summary,
                            sentiment: ["positive", "mixed", "negative", "neutral"].includes(parsed.sentiment)
                                ? parsed.sentiment
                                : "mixed",
                            highlights: Array.isArray(parsed.highlights)
                                ? parsed.highlights.slice(0, 4).map(String)
                                : [],
                            commentCount: comments.length,
                            source: "ai"
                        });
                    }
                }
            } catch (aiError) {
                console.error("Gemini summary failed, using fallback:", aiError.message);
            }
        }

        return res.status(200).json(buildFallbackSummary(comments, event.title, event.Rating));
    } catch (error) {
        console.error("Error summarizing comments:", error);
        return res.status(500).json({ error: "Failed to summarize comments." });
    }
});

//Get event details by id
// /event/:eventId
router.get('/:eventId', async (req, res) => {
    try {
        const { eventId } = req.params;
        if (!isValidObjectId(eventId)) {
            return res.status(400).json({ error: "Invalid event ID." });
        }

        const event = await Events.findById(eventId)
            .populate("Comments._userid", "firstName lastName")
            .lean();

        if (!event) {
            return res.status(404).json({ error: "Event not found." });
        }

        return res.status(200).json({ event });
    } catch (error) {
        console.error("Error fetching event details:", error);
        return res.status(500).json({ error: "Failed to load event details." });
    }
});

//Book tickets for an event
// /event/:eventId/book
router.post('/:eventId/book', authenticateToken, async (req, res) => {
    if (!req.user?.role || req.user.role !== "Attendee") {
        return res.status(403).json({ error: "Only attendees can book tickets." });
    }

    try {
        const { eventId } = req.params;
        if (!isValidObjectId(eventId)) {
            return res.status(400).json({ error: "Invalid event ID." });
        }

        const ticketTypeName = typeof req.body?.ticketTypeName === "string"
            ? req.body.ticketTypeName.trim()
            : "";
        const quantity = Number(req.body?.quantity);

        if (!ticketTypeName) {
            return res.status(400).json({ error: "Ticket type name is required." });
        }

        if (!Number.isInteger(quantity) || quantity < 1) {
            return res.status(400).json({ error: "Quantity must be a positive whole number." });
        }

        const existingEvent = await Events.findById(eventId).lean();
        if (!existingEvent) {
            return res.status(404).json({ error: "Event not found." });
        }

        if (existingEvent.status === "Finished") {
            return res.status(400).json({ error: "This event has already finished." });
        }

        const matchingTier = (existingEvent.tickets || []).find(
            (t) => t.name === ticketTypeName
        );
        if (!matchingTier) {
            return res.status(404).json({ error: "Ticket type not found for this event." });
        }

        //reserve seats safely so we don't oversell
        const updatedEvent = await Events.findOneAndUpdate(
            {
                _id: eventId,
                tickets: {
                    $elemMatch: {
                        name: ticketTypeName,
                        availableSeats: { $gte: quantity }
                    }
                }
            },
            {
                $inc: {
                    "tickets.$.availableSeats": -quantity,
                    "tickets.$.bookedSeats": quantity
                }
            },
            { returnDocument: 'after' }
        ).lean();

        if (!updatedEvent) {
            return res.status(409).json({ error: "Not enough tickets available for this type." });
        }

        const unitPrice = Number(matchingTier.price) || 0;
        const totalPrice = unitPrice * quantity;
        const ticketCode = generateTicketCode();

        const booking = new Bookings({
            _userid: req.user.sub,
            _eventid: updatedEvent._id,
            quantity,
            totalPrice,
            bookingDate: new Date(),
            status: "Confirmed",
            paymentStatus: "Paid",
            ticketCode,
            tickets: [
                {
                    name: ticketTypeName,
                    price: unitPrice,
                    bookedSeats: quantity
                }
            ],
            checkInStatus: "Not Checked In",
            checkInTime: "",
            qrToken: crypto.randomBytes(16).toString("hex"),
            qrUsed: false
        });

        await booking.save();

        return res.status(201).json({
            booking,
            event: updatedEvent
        });
    } catch (error) {
        console.error("Error booking tickets:", error);
        return res.status(500).json({ error: "Failed to complete booking." });
    }
});

export default router;

import express from "express";
import { Events, Users } from "./Database_Connection.js";
import { authenticateToken } from "./auth.js";

const router = express.Router();

const SECTIONS = [
    { id: "concerts", title: "Top Concerts", keyword: "concert" },
    { id: "sports", title: "Top Sports", keyword: "sport" },
    { id: "standup", title: "Top Stand-up", keyword: "stand" },
];

function mapEvent(e) {
    return {
        id: e._id,
        name: e.title,
        date: e.date || "TBA",
        time: e.time || "TBA",
        venue: e.location?.venue || "TBA",
        image: e.image,
    };
}

router.get("/", async (req, res) => {
    try {
        const events = await Events.find({ status: { $ne: "Finished" } })
            .sort({ Rating: -1, createdAt: -1 })
            .lean();

        const sections = SECTIONS.map(({ id, title, keyword }) => {
            const matches = events.filter((e) =>
                (e.category || "").toLowerCase().includes(keyword));

            return {
                id, title,
                featured: matches[0] ? mapEvent(matches[0]) : null, //event matches category
                subEvents: matches.slice(1, 3).map(mapEvent),
                //grab index 1 and index 2 (slice stops BEFORE 3) for the two small cards, and run each one through mapEvent() to rename title -> name & location.venue -> venue
            };
        });
        res.json(sections);
    } catch (err) {
        console.error("Home route error: ", err);
        res.status(500).json({ error: "Failed to load events" });
    }
})

router.get("/me", authenticateToken, async (req, res) => {
  try {
    const user = await Users.findById(req.user.sub)
      .select("firstName lastName profileImage")
      .lean();

    if (!user) return res.status(404).json({ error: "User not found" });
    res.json(user);
  } catch (err) {
    console.error("User profile route error:", err);
    res.status(500).json({ error: "Failed to load user" });
  }
});

export default router; //Makes this whole mini-router importable by index.js
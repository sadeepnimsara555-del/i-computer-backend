import Feedback from "../models/feedback.js";

export async function getFeedback(req, res) {
    try {
        const feedback = await Feedback.find()
            .populate("user", "firstname lastname image")
            .sort({ createdAt: -1 });
        res.json(feedback);
    } catch (error) {
        res.status(500).json({ message: "Unable to load feedback", error });
    }
}

export async function createFeedback(req, res) {
    if (!req.user) {
        res.status(401).json({ message: "Unauthorized" });
        return;
    }

    try {
        const rating = Number(req.body.rating);
        const description = String(req.body.description || "").trim();
        if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
            res.status(400).json({ message: "Rating must be between 1 and 5" });
            return;
        }
        if (!description) {
            res.status(400).json({ message: "Description is required" });
            return;
        }
        if (description.length > 1000) {
            res.status(400).json({ message: "Description must be 1000 characters or fewer" });
            return;
        }

        const feedback = await Feedback.create({
            user: req.user.id,
            rating,
            description,
        });
        await feedback.populate("user", "firstname lastname image");
        res.status(201).json(feedback);
    } catch (error) {
        res.status(500).json({ message: "Unable to add feedback", error });
    }
}

export async function updateFeedback(req, res) {
    if (!req.user) {
        res.status(401).json({ message: "Unauthorized" });
        return;
    }

    try {
        const existing = await Feedback.findById(req.params.id);
        if (!existing) {
            res.status(404).json({ message: "Feedback not found" });
            return;
        }
        if (!req.user.isAdmin && existing.user.toString() !== req.user.id) {
            res.status(403).json({ message: "You can only edit your own feedback" });
            return;
        }
        const rating = Number(req.body.rating);
        const description = String(req.body.description || "").trim();
        if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
            res.status(400).json({ message: "Rating must be between 1 and 5" });
            return;
        }
        if (!description) {
            res.status(400).json({ message: "Description is required" });
            return;
        }
        if (description.length > 1000) {
            res.status(400).json({ message: "Description must be 1000 characters or fewer" });
            return;
        }

        const feedback = await Feedback.findByIdAndUpdate(
            req.params.id,
            { rating, description },
            { new: true, runValidators: true },
        ).populate("user", "firstname lastname image");
        if (!feedback) {
            res.status(404).json({ message: "Feedback not found" });
            return;
        }
        res.json(feedback);
    } catch (error) {
        res.status(500).json({ message: "Unable to update feedback", error });
    }
}

export async function deleteFeedback(req, res) {
    if (!req.user) {
        res.status(401).json({ message: "Unauthorized" });
        return;
    }

    try {
        const feedback = await Feedback.findById(req.params.id);
        if (!feedback) {
            res.status(404).json({ message: "Feedback not found" });
            return;
        }
        if (!req.user.isAdmin && feedback.user.toString() !== req.user.id) {
            res.status(403).json({ message: "You can only delete your own feedback" });
            return;
        }
        await feedback.deleteOne();
        res.json({ message: "Feedback deleted successfully" });
    } catch (error) {
        res.status(500).json({ message: "Unable to delete feedback", error });
    }
}

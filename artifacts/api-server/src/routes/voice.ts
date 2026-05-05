import { Router, type IRouter } from "express";
import { anthropic } from "@workspace/integrations-anthropic-ai";
import { logger } from "../lib/logger.js";

const router: IRouter = Router();

const SYSTEM_PROMPT = `You are a construction app voice assistant. A builder or contractor has spoken a command. Extract the intent and return ONLY valid JSON:

{
  "intent": "calendar" | "update" | "approval" | "unknown",
  "confidence": "high" | "low",
  "data": {
    "title": "event title or update caption or change order title",
    "date": "YYYY-MM-DD or null",
    "time": "HH:MM or null",
    "type": "Milestone|Inspection|Delivery|Meeting|Site Visit or Framing|Plumbing|Electrical|HVAC|Roofing|Milestone|General",
    "description": "optional details",
    "caption": "update text cleaned up professionally",
    "category": "Framing|Plumbing|Electrical|HVAC|Roofing|Milestone|General",
    "amount": null
  },
  "confirmationMessage": "plain english summary"
}

Today's date is provided. Interpret relative dates like tomorrow, next Friday, in 3 days using it.
For calendar intent: fill date, time, type (Milestone/Inspection/Delivery/Meeting/Site Visit), title, description.
For update intent: fill caption (professional rewrite of the spoken update), category.
For approval intent: fill title, description, amount (number or null), type as "change_order".
If intent is unclear return intent "unknown".
Return only JSON, nothing else.`;

router.post("/voice-command", async (req, res) => {
  const { transcript, projectId, currentDate } = req.body as {
    transcript?: string;
    projectId?: string;
    currentDate?: string;
  };

  if (!transcript || typeof transcript !== "string" || transcript.trim().length < 2) {
    res.status(400).json({ error: "transcript is required" });
    return;
  }

  const dateContext = currentDate || new Date().toISOString().split("T")[0];

  try {
    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-5",
      max_tokens: 500,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: `Today is ${dateContext}. Project ID: ${projectId || "unknown"}. Voice command: "${transcript.trim()}"`,
        },
      ],
    });

    const textBlock = message.content.find((b: { type: string }) => b.type === "text");
    const rawText = textBlock?.type === "text" ? textBlock.text : "";

    try {
      const parsed = JSON.parse(rawText);
      res.json({ success: true, result: parsed });
    } catch {
      logger.warn({ rawText }, "Failed to parse AI voice command JSON");
      res.json({
        success: true,
        result: {
          intent: "unknown",
          confidence: "low",
          data: {},
          confirmationMessage: "I didn't catch that — try again",
        },
      });
    }
  } catch (err) {
    logger.error({ err }, "Error calling Anthropic API for voice command");
    res.status(500).json({ error: "Failed to process voice command. Please try again." });
  }
});

export default router;

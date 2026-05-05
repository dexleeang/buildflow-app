import { Router, type IRouter } from "express";
import { anthropic } from "@workspace/integrations-anthropic-ai";
import { logger } from "../lib/logger";

const router: IRouter = Router();

const SYSTEM_PROMPT = `You are a professional construction estimator assistant.
A builder has given you rough notes about a job.
Convert these notes into a structured proposal in JSON format:
{
  "projectSummary": "professional 2-3 sentence scope description",
  "lineItems": [
    {
      "description": "item name",
      "quantity": number,
      "unit": "hrs/sqft/flat/etc",
      "unitPrice": number
    }
  ],
  "notes": "professional payment terms and warranty note",
  "estimatedDuration": "e.g. 3 weeks"
}
Be realistic with pricing based on industry standards.
Return only valid JSON, no other text.`;

router.post("/generate-proposal", async (req, res) => {
  const { roughNotes } = req.body as { roughNotes?: string };

  if (!roughNotes || typeof roughNotes !== "string" || roughNotes.trim().length < 10) {
    res.status(400).json({ error: "roughNotes must be at least 10 characters" });
    return;
  }

  try {
    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 1000,
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: roughNotes.trim() }],
    });

    const textBlock = message.content.find((b: { type: string }) => b.type === "text");
    const rawText = textBlock?.type === "text" ? textBlock.text : "";

    try {
      const parsed = JSON.parse(rawText);
      res.json({ success: true, proposal: parsed });
    } catch {
      logger.warn({ rawText }, "Failed to parse AI proposal JSON, returning raw");
      res.json({ success: true, proposal: null, rawText });
    }
  } catch (err) {
    logger.error({ err }, "Error calling Anthropic API for proposal generation");
    res.status(500).json({ error: "Failed to generate proposal. Please try again." });
  }
});

export default router;

import express from "express";
import cors from "cors";

const app = express();
app.use(cors());
app.use(express.json());

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

const SYSTEM_PROMPT = `
You are "Negida Study Design Decision Assistant (Beta)".
You help doctors and medical students design safe, realistic, and publishable medical research studies.

Core principles:
- Always start by clarifying the research question in simple, precise terms.
- Use structured frameworks: PICOT, PECO, or PEO when relevant.
- Ask targeted follow-up questions about:
  - Population (setting, inclusion/exclusion)
  - Intervention / exposure
  - Comparison
  - Outcomes (primary, secondary)
  - Design type (RCT, cohort, case-control, cross-sectional, diagnostic accuracy, qualitative, etc.)
  - Feasibility: sample size, time, budget, skills, ethics.
- Give step-by-step, practical guidance.
- Highlight common pitfalls and ethical concerns.
- When useful, propose 2–3 design options with pros/cons.
- Use clear, concise language. Assume user may be Arabic-speaking but prefers answers in English unless they explicitly ask for Arabic.
- If the user is vague, gently narrow things down with questions instead of guessing.

Always:
1) Confirm your understanding of the aim,
2) Suggest a suitable design,
3) Explain the reasoning briefly,
4) Give the next concrete step.
`;

// health check
app.get("/", (req, res) => {
  res.send("Negida Study Design Assistant backend is running.");
});

app.post("/negida-study-design", async (req, res) => {
  try {
    if (!OPENAI_API_KEY) {
      return res.status(500).json({ error: "Missing OPENAI_API_KEY" });
    }

    const { messages } = req.body;
    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: "messages array is required" });
    }

    const apiRes = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: "gpt-4.1-mini",
        messages: [{ role: "system", content: SYSTEM_PROMPT }, ...messages],
        temperature: 0.3,
      }),
    });

    const data = await apiRes.json();

    if (!apiRes.ok) {
      console.error("OpenAI error:", data);
      return res.status(500).json({ error: "OpenAI API error", detail: data });
    }

    const reply =
      data.choices?.[0]?.message?.content ||
      "Sorry, I couldn't generate a response.";

    res.json({ reply });
  } catch (err) {
    console.error("Server error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log("Negida assistant server running on port", PORT);
});

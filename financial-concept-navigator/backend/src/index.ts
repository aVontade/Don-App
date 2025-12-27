import express, { Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import OpenAI from 'openai';

dotenv.config();

const app = express();
const port = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Health check endpoint
app.get('/api/health', (req: Request, res: Response) => {
  res.json({ status: 'ok', message: 'Financial Concept Navigator API is running' });
});

// Endpoint to explain financial concepts
app.post('/api/explain', async (req: Request, res: Response) => {
  try {
    const { concept, context } = req.body;

    if (!concept) {
      return res.status(400).json({ error: 'Concept is required' });
    }

    const prompt = `You are a financial expert. Explain the financial concept "${concept}"${
      context ? ` in the context of ${context}` : ''
    }. Provide a clear, concise explanation suitable for a beginner, include key takeaways, and mention any related concepts.`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        { role: 'system', content: 'You are a helpful financial educator.' },
        { role: 'user', content: prompt },
      ],
      max_tokens: 500,
    });

    const explanation = completion.choices[0]?.message?.content || 'No explanation generated.';

    res.json({ concept, explanation });
  } catch (error) {
    console.error('Error generating explanation:', error);
    res.status(500).json({ error: 'Failed to generate explanation' });
  }
});

// Endpoint to generate quiz questions
app.post('/api/quiz', async (req: Request, res: Response) => {
  try {
    const { concept } = req.body;

    if (!concept) {
      return res.status(400).json({ error: 'Concept is required' });
    }

    const prompt = `Generate 3 multiple-choice quiz questions about the financial concept "${concept}". Each question should have 4 options and indicate the correct answer. Format as JSON with an array of questions, each having "question", "options" (array of strings), and "correctAnswer" (index).`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        { role: 'system', content: 'You are a quiz generator for financial education.' },
        { role: 'user', content: prompt },
      ],
      max_tokens: 800,
    });

    const content = completion.choices[0]?.message?.content || '[]';
    let questions;
    try {
      questions = JSON.parse(content);
    } catch {
      questions = [{ error: 'Failed to parse quiz' }];
    }

    res.json({ concept, questions });
  } catch (error) {
    console.error('Error generating quiz:', error);
    res.status(500).json({ error: 'Failed to generate quiz' });
  }
});

// Start server
app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});


import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import { createClient } from '@supabase/supabase-js';

const app = express();

app.use(cors({
  origin: [
    'http://localhost:5173',
    process.env.CLIENT_URL
  ].filter(Boolean)
}));

app.use(express.json());

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_ANON_KEY;

const supabase =
  supabaseUrl && supabaseKey
    ? createClient(supabaseUrl, supabaseKey)
    : null;

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    supabase: Boolean(supabase),
    database: 'Supabase'
  });
});

// Contact form
app.post('/api/contact', async (req, res) => {
  try {
    const { name, email, message } = req.body || {};

    if (!name?.trim() || !email?.trim() || !message?.trim()) {
      return res.status(400).json({
        message: 'Please complete every field.'
      });
    }

    if (
      name.length > 80 ||
      email.length > 120 ||
      message.length > 2000
    ) {
      return res.status(400).json({
        message: 'One or more fields exceed the allowed length.'
      });
    }

    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({
        message: 'Please provide a valid email.'
      });
    }

    if (!supabase) {
      return res.status(500).json({
        message: 'Database connection is not configured.'
      });
    }

    const { error } = await supabase
      .from('messages')
      .insert([{
        name: name.trim(),
        email: email.trim().toLowerCase(),
        message: message.trim()
      }]);

    if (error) {
      console.error('Supabase insert error:', error);
      return res.status(500).json({
        message: 'Unable to save your message. Please try again.'
      });
    }

    return res.status(201).json({
      message: 'Message received — I’ll get back to you soon.'
    });

  } catch (error) {
    console.error('Contact submission error:', error);

    return res.status(500).json({
      message: 'Something went wrong. Please try again shortly.'
    });
  }
});

// Local development server only.
// Vercel handles the production server lifecycle.
if (process.env.NODE_ENV !== 'production') {
  const port = process.env.PORT || 5000;

  app.listen(port, () => {
    console.log(`API running at http://localhost:${port}`);
  });
}

export default app;

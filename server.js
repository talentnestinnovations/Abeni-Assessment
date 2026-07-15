import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import crypto from 'crypto';

dotenv.config();

const app = express();
const port = 3001;

// Keep track of sessions in memory for this demo
// mapping session_id -> result object
const resultsDB = {};

// To parse normal json requests
app.use(express.json({
  verify: (req, res, buf) => {
    // Keep the raw body around for webhook signature verification
    req.rawBody = buf;
  }
}));

app.use(cors());

// POST /api/create-session
app.post('/api/create-session', async (req, res) => {
  const { email, name, type, webhook_url } = req.body;
  
  console.log('Sending request with API Key starting with:', process.env.ABENI_API_KEY?.substring(0, 8));
  
  try {
    const response = await fetch('https://assessment.myabeni.com/api/v1/sessions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ABENI_API_KEY,
      },
      body: JSON.stringify({
        assessment_type: type,
        candidate: {
          email: email,
          name: name
        },
        webhook_url: webhook_url, // passed from frontend (which knows the ngrok url)
      })
    });
    
    if (!response.ok) {
      const err = await response.text();
      return res.status(response.status).json({ error: err });
    }
    
    const data = await response.json();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/session/:id/result
app.get('/api/session/:id/result', (req, res) => {
  const { id } = req.params;
  const result = resultsDB[id];
  if (result) {
    res.json({ ready: true, data: result });
  } else {
    res.json({ ready: false });
  }
});

// Webhook receiver
app.post('/api/webhooks/abeni', (req, res) => {
  const sig = req.headers['x-abeni-signature'];
  const expected = crypto
    .createHmac('sha256', process.env.ABENI_WEBHOOK_SECRET)
    .update(req.rawBody)
    .digest('hex');

  let isValid = false;
  try {
    isValid = crypto.timingSafeEqual(Buffer.from(sig || '', 'hex'), Buffer.from(expected, 'hex'));
  } catch (e) {
    // Catch length mismatches
  }

  if (!isValid) {
    return res.status(401).json({ error: 'Invalid signature' });
  }

  const payload = req.body;
  
  if (payload.event === 'assessment.completed') {
    resultsDB[payload.session_id] = payload;
    console.log(`Received completed assessment for ${payload.candidate?.email} with score ${payload.score}`);
  }

  res.json({ received: true });
});

app.listen(port, () => {
  console.log(`Backend running at http://localhost:${port}`);
});

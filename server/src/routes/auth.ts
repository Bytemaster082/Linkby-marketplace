import { Router } from 'express';
import { z } from 'zod';
import { authenticateUser, AuthError } from '../services/auth.ts';

const router = Router();

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

router.post('/login', async (req, res) => {
  try {
    const body = loginSchema.parse(req.body);
    const result = await authenticateUser(body.email, body.password);
    res.json(result);
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: err.errors[0].message });
      return;
    }
    if (err instanceof AuthError) {
      res.status(401).json({ error: err.message });
      return;
    }
    console.error('Login error:', err);
    res.status(500).json({ error: 'Something went wrong. Please try again.' });
  }
});

export default router;
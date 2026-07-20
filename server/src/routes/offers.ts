import { Router } from 'express';
import { z } from 'zod';
import { authMiddleware } from '../middleware/auth.ts';
import {
  createInitialOffer,
  counterOffer,
  acceptOffer,
  OfferError,
} from '../services/offers.ts';

const router = Router();

const offerSchema = z.object({
  price: z.number().positive('Price must be greater than 0'),
});

// POST /api/products/:id/offers
// Make an initial counter-offer (buyer -> seller).
router.post('/:id/offers', authMiddleware, async (req, res) => {
  try {
    const body = offerSchema.parse(req.body);
    const offer = await createInitialOffer(req.params.id, req.user!.userId, body.price);
    res.status(201).json({ offer });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: err.errors[0].message });
      return;
    }
    if (err instanceof OfferError) {
      res.status(400).json({ error: err.message });
      return;
    }
    console.error('Error creating offer:', err);
    res.status(500).json({ error: 'Failed to create offer' });
  }
});

// POST /api/products/:id/offers/:offerId/counter
// Respond to an existing offer with a counter-offer.
router.post('/:id/offers/:offerId/counter', authMiddleware, async (req, res) => {
  try {
    const body = offerSchema.parse(req.body);
    const offer = await counterOffer(
      req.params.id,
      req.params.offerId,
      req.user!.userId,
      body.price,
    );
    res.status(201).json({ offer });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: err.errors[0].message });
      return;
    }
    if (err instanceof OfferError) {
      res.status(403).json({ error: err.message });
      return;
    }
    console.error('Error countering offer:', err);
    res.status(500).json({ error: 'Failed to counter offer' });
  }
});

// POST /api/products/:id/offers/:offerId/accept
// Accept an offer -- reserves the product for the buyer.
router.post('/:id/offers/:offerId/accept', authMiddleware, async (req, res) => {
  try {
    await acceptOffer(req.params.id, req.params.offerId, req.user!.userId);
    res.json({ success: true, message: 'Offer accepted! The product is now reserved.' });
  } catch (err) {
    if (err instanceof OfferError) {
      res.status(403).json({ error: err.message });
      return;
    }
    console.error('Error accepting offer:', err);
    res.status(500).json({ error: 'Failed to accept offer' });
  }
});

export default router;
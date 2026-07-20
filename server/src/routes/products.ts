import { Router } from 'express';
import multer from 'multer';
import { authMiddleware } from '../middleware/auth.ts';
import { saveImage, MAX_FILE_SIZE } from '../lib/storage.ts';
import { db, schema } from '../db/index.ts';
import {
  listProducts,
  getProductById,
  createProduct as createProductService,
  purchaseProduct,
  PurchaseError,
} from '../services/products.ts';
import type { Express } from 'express';

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPEG, PNG, and WebP images are allowed'));
    }
  },
});

// GET /api/products
// Public -- list all products.
router.get('/', async (_req, res) => {
  try {
    const products = await listProducts();
    res.json({ products });
  } catch (err) {
    console.error('Error fetching products:', err);
    res.status(500).json({ error: 'Failed to fetch products' });
  }
});

// GET /api/products/:id
// Public -- full product details including images and offers.
router.get('/:id', async (req, res) => {
  try {
    const product = await getProductById(req.params.id);
    if (!product) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    res.json({ product });
  } catch (err) {
    console.error('Error fetching product:', err);
    res.status(500).json({ error: 'Failed to fetch product details' });
  }
});

// POST /api/products
// Authenticated -- create a new listing.
router.post(
  '/',
  authMiddleware,
  upload.array('images', 5),
  async (req, res) => {
    try {
      const { name, price, description } = req.body;

      if (!name || typeof name !== 'string' || name.trim().length === 0) {
        res.status(400).json({ error: 'Product name is required' });
        return;
      }
      if (!price || isNaN(Number(price)) || Number(price) <= 0) {
        res.status(400).json({ error: 'A valid price greater than 0 is required' });
        return;
      }

      const files = req.files as Express.Multer.File[] | undefined;
      const imageCount = files?.length ?? 0;
      if (imageCount > 5) {
        res.status(400).json({ error: 'You can upload at most 5 images' });
        return;
      }

      // Create the product via the service layer
      const product = await createProductService({
        sellerId: req.user!.userId,
        name: name.trim(),
        price: String(Number(price).toFixed(2)),
        description: description?.trim() ?? null,
      });

      // Save images (storage concern -- stays in the route layer)
      if (files && files.length > 0) {
        const imageRecords = files.map((file, index) => {
          const imageUrl = saveImage(file.buffer, file.mimetype);
          return {
            productId: product.id,
            imageUrl,
            displayOrder: index,
          };
        });
        await db.insert(schema.productImages).values(imageRecords);
      }

      res.status(201).json({ product });
    } catch (err) {
      console.error('Error creating product:', err);
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          res.status(400).json({ error: 'Each image must be under 5 MB' });
          return;
        }
        if (err.code === 'LIMIT_UNEXPECTED_FILE') {
          res.status(400).json({ error: 'You can upload at most 5 images' });
          return;
        }
      }
      res.status(500).json({ error: 'Failed to create product' });
    }
  },
);

// POST /api/products/:id/purchase
// Authenticated -- buy a product.
router.post('/:id/purchase', authMiddleware, async (req, res) => {
  try {
    await purchaseProduct(req.params.id, req.user!.userId);
    res.json({ success: true, message: 'Purchase complete!' });
  } catch (err) {
    if (err instanceof PurchaseError) {
      res.status(400).json({ error: err.message });
      return;
    }
    console.error('Error purchasing product:', err);
    res.status(500).json({ error: 'Failed to complete purchase' });
  }
});

export default router;
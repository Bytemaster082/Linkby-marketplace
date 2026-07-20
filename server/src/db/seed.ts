/**
 * Seeds the database with test users and sample products.
 *
 * We create a handful of users so the reviewer can log in and experience
 * the full negotiation flow from both sides.
 *
 * Usage:  npm run db:seed
 */
import bcrypt from 'bcryptjs';
import { db } from './index.ts';
import { users, products, productImages } from './schema.ts';

async function seed() {
  console.log('Seeding database…');

  // Users
  const hash = await bcrypt.hash('password123', 10);

  const [alice, bob, carol] = await db
    .insert(users)
    .values([
      {
        email: 'alice@example.com',
        passwordHash: hash,
        name: 'Alice',
      },
      {
        email: 'bob@example.com',
        passwordHash: hash,
        name: 'Bob',
      },
      {
        email: 'carol@example.com',
        passwordHash: hash,
        name: 'Carol',
      },
    ])
    .returning();

  console.log(`  ✓ Created ${3} users (alice, bob, carol)`);

  // Products (Alice is selling, Bob & Carol can buy)

  const productData = [
    {
      sellerId: alice.id,
      name: 'Vintage Polaroid Camera',
      description:
        'A classic Polaroid OneStep in pristine condition. Comes with 3 packs of film. The flash works perfectly and the viewfinder is scratch-free.',
      price: '45.00',
    },
    {
      sellerId: alice.id,
      name: 'Acoustic Guitar - Yamaha F310',
      description:
        'Great entry-level acoustic guitar. Been played for about a year - plenty of life left. Has a few cosmetic scuffs but sounds wonderful.',
      price: '80.00',
    },
    {
      sellerId: bob.id,
      name: 'Mechanical Keyboard - Ducky One 3',
      description:
        'Cherry MX Brown switches, full RGB backlighting. Used for 6 months, switched to a split keyboard so this one is gathering dust.',
      price: '120.00',
    },
    {
      sellerId: bob.id,
      name: 'Sony WH-1000XM4 Headphones',
      description:
        'Industry-leading noise cancelling. Battery holds a full charge (30h+). Includes original case, USB-C cable, and audio jack.',
      price: '200.00',
    },
    {
      sellerId: carol.id,
      name: 'Mountain Bike - Trek Marlin 5',
      description:
        'Size M, 29" wheels. Great for trails and commuting. Recently serviced - brakes and gears are dialled in. Helmet included.',
      price: '350.00',
    },
    {
      sellerId: carol.id,
      name: 'Kindle Paperwhite (11th Gen)',
      description:
        '6.8" display, warm light, 8 GB storage. No ads. Used for about 3 months - I just prefer reading physical books.',
      price: '90.00',
    },
  ];

  for (const p of productData) {
    await db.insert(products).values(p);
  }

  console.log(`   Created ${productData.length} products`);
  console.log('');
  console.log('╔══════════════════════════════════════════════════╗');
  console.log('║  Test accounts (password: password123)          ║');
  console.log('║  ───────────────────────────────                ║');
  console.log('║  alice@example.com  - sells camera & guitar     ║');
  console.log('║  bob@example.com    - sells keyboard & headphones║');
  console.log('║  carol@example.com  - sells bike & kindle       ║');
  console.log('╚══════════════════════════════════════════════════╝');

  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
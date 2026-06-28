import 'dotenv/config';
import { db } from './storage/db.js';

const seedProperties = [
  {
    name: 'Green Valley Layout',
    location: 'Shamshabad, Hyderabad',
    pricePerSqYard: '₹12,500',
    totalPrice: '₹18,75,000',
    size: '150 – 500 Sq.Yds',
    type: 'Residential Plot',
    category: 'residential',
    image: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=800&h=600&fit=crop',
    featured: true,
    isActive: true,
  },
  {
    name: 'Sunrise Farm Estate',
    location: 'Sangareddy, Telangana',
    pricePerSqYard: '₹8,500',
    totalPrice: '₹42,50,000',
    size: '1 – 5 Acres',
    type: 'Farm Land',
    category: 'farm',
    image: 'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=800&h=600&fit=crop',
    featured: true,
    isActive: true,
  },
  {
    name: 'Royal Meadows Gated Community',
    location: 'Maheshwaram, Hyderabad',
    pricePerSqYard: '₹18,000',
    totalPrice: '₹90,00,000',
    size: '200 – 800 Sq.Yds',
    type: 'Gated Community',
    category: 'gated',
    image: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800&h=600&fit=crop',
    featured: true,
    isActive: true,
  },
];

async function seed() {
  const email = process.env.ADMIN_EMAIL || 'admin@ramland.com';
  const password = process.env.ADMIN_PASSWORD || 'admin123';

  let admin = await db.getAdminByEmail(email);
  if (!admin) {
    admin = await db.createAdmin({ email, password, name: 'RAM Admin' });
    console.log(`Admin created: ${email}`);
  } else {
    console.log(`Admin already exists: ${email}`);
  }

  const count = await db.countProperties();
  if (count === 0) {
    await db.insertManyProperties(seedProperties);
    console.log(`Seeded ${seedProperties.length} properties`);
  } else {
    console.log(`Properties already exist (${count}), skipping seed`);
  }

  console.log('\nDefault login credentials:');
  console.log(`  Email: ${email}`);
  console.log(`  Password: ${password}`);

  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});

import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { supabase } from './config/supabaseClient.js';

// One-time migration: copies existing data/db.json (admins + properties) into
// Supabase, preserving _id and timestamps. Existing rows with the same _id are
// upserted, so it is safe to run more than once.
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, '../data/db.json');

async function run() {
  if (!fs.existsSync(DB_PATH)) {
    console.log('No data/db.json found, nothing to import.');
    return;
  }

  const { admins = [], properties = [] } = JSON.parse(fs.readFileSync(DB_PATH, 'utf-8'));

  if (admins.length) {
    const rows = admins.map((a) => ({
      _id: a._id,
      email: a.email.toLowerCase(),
      password: a.password, // already a bcrypt hash
      name: a.name || 'Admin',
      createdAt: a.createdAt || new Date().toISOString(),
    }));
    const { error } = await supabase.from('admins').upsert(rows, { onConflict: '_id' });
    if (error) throw new Error(`admins import failed: ${error.message}`);
    console.log(`Imported ${rows.length} admin(s).`);
  }

  if (properties.length) {
    const rows = properties.map((p) => ({
      _id: p._id,
      name: p.name,
      location: p.location,
      pricePerSqYard: p.pricePerSqYard,
      totalPrice: p.totalPrice,
      size: p.size,
      type: p.type,
      category: p.category,
      images: p.images?.length ? p.images : p.image ? [p.image] : [],
      image: p.image || (p.images?.[0] ?? null),
      featured: !!p.featured,
      isActive: p.isActive !== false,
      createdAt: p.createdAt || new Date().toISOString(),
      updatedAt: p.updatedAt || new Date().toISOString(),
    }));
    const { error } = await supabase.from('properties').upsert(rows, { onConflict: '_id' });
    if (error) throw new Error(`properties import failed: ${error.message}`);
    console.log(`Imported ${rows.length} property(ies).`);
  }

  console.log('Import complete.');
}

run()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });

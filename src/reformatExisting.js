import 'dotenv/config';
import { supabase } from './config/supabaseClient.js';
import { formatRupees, formatSize } from './utils/format.js';

// One-time cleanup: reformats pricePerSqYard, totalPrice and size on every
// existing property so older rows match the new formatting. Safe to re-run.
async function run() {
  const { data: properties, error } = await supabase
    .from('properties')
    .select('_id, pricePerSqYard, totalPrice, size');

  if (error) throw new Error(error.message);
  if (!properties?.length) {
    console.log('No properties to reformat.');
    return;
  }

  let updated = 0;

  for (const p of properties) {
    const next = {
      pricePerSqYard: formatRupees(p.pricePerSqYard),
      totalPrice: formatRupees(p.totalPrice),
      size: formatSize(p.size),
    };

    const changed =
      next.pricePerSqYard !== p.pricePerSqYard ||
      next.totalPrice !== p.totalPrice ||
      next.size !== p.size;

    if (!changed) continue;

    const { error: updateError } = await supabase
      .from('properties')
      .update(next)
      .eq('_id', p._id);

    if (updateError) throw new Error(updateError.message);
    updated += 1;
    console.log(`Reformatted ${p._id}: ${next.pricePerSqYard} | ${next.totalPrice} | ${next.size}`);
  }

  console.log(`Done. Reformatted ${updated} of ${properties.length} properties.`);
}

run()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });

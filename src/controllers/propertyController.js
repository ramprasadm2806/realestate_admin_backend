import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { db } from '../storage/db.js';
import { formatRupees, formatSize } from '../utils/format.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MAX_IMAGES = 3;

const PROPERTY_TYPES = [
  'Residential Plot',
  'Farm Land',
  'Agricultural Land',
  'Investment Plot',
  'Gated Community',
  'Open Plot',
];

const CATEGORIES = ['residential', 'farm', 'open', 'gated', 'agricultural'];

function parseKeepImages(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  try {
    return JSON.parse(value);
  } catch {
    return [];
  }
}

function buildImageUrl(req, filename) {
  return `${req.protocol}://${req.get('host')}/uploads/${filename}`;
}

function deleteImageFile(imageUrl) {
  if (!imageUrl?.includes('/uploads/')) return;
  const filename = imageUrl.split('/uploads/').pop();
  const filePath = path.join(__dirname, '../../uploads', filename);
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
}

function deleteImageFiles(imageUrls = []) {
  imageUrls.forEach(deleteImageFile);
}

function getPropertyImages(property) {
  if (property.images?.length) return property.images;
  if (property.image) return [property.image];
  return [];
}

export function normalizePropertyOutput(property) {
  const images = getPropertyImages(property);
  return {
    ...property,
    images,
    image: images[0] || property.image || '',
  };
}

function validatePropertyBody(body) {
  const required = [
    'name', 'location', 'pricePerSqYard', 'totalPrice', 'size', 'type', 'category',
  ];
  for (const field of required) {
    if (!body[field]?.trim?.() && !body[field]) {
      throw new Error(`${field} is required`);
    }
  }
  if (!PROPERTY_TYPES.includes(body.type)) throw new Error('Invalid property type');
  if (!CATEGORIES.includes(body.category)) throw new Error('Invalid category');
}

export async function getProperties(req, res) {
  try {
    const filter = {};
    if (req.query.active !== 'false') filter.isActive = true;
    if (req.query.featured === 'true') filter.featured = true;
    if (req.query.type) filter.type = req.query.type;
    if (req.query.category) filter.category = req.query.category;

    const properties = (await db.getProperties(filter)).map(normalizePropertyOutput);
    res.json({ success: true, count: properties.length, data: properties });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

export async function getAllPropertiesAdmin(req, res) {
  try {
    const properties = (await db.getProperties({})).map(normalizePropertyOutput);
    res.json({ success: true, count: properties.length, data: properties });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

export async function getProperty(req, res) {
  try {
    const property = await db.getPropertyById(req.params.id);
    if (!property) {
      return res.status(404).json({ success: false, message: 'Property not found' });
    }
    res.json({ success: true, data: normalizePropertyOutput(property) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

export async function createProperty(req, res) {
  const uploadedUrls = [];

  try {
    const files = req.files || [];
    if (files.length === 0) {
      return res.status(400).json({ success: false, message: 'At least one property image is required' });
    }
    if (files.length > MAX_IMAGES) {
      return res.status(400).json({ success: false, message: `Maximum ${MAX_IMAGES} images allowed` });
    }

    validatePropertyBody(req.body);

    const images = files.map((file) => {
      const url = buildImageUrl(req, file.filename);
      uploadedUrls.push(url);
      return url;
    });

    const property = await db.createProperty({
      name: req.body.name.trim(),
      location: req.body.location.trim(),
      pricePerSqYard: formatRupees(req.body.pricePerSqYard),
      totalPrice: formatRupees(req.body.totalPrice),
      size: formatSize(req.body.size),
      type: req.body.type,
      category: req.body.category,
      phase: req.body.phase?.trim() || null,
      coordinates: req.body.coordinates?.trim() || null,
      images,
      image: images[0],
      featured: req.body.featured === 'true' || req.body.featured === true,
      isActive: req.body.isActive !== 'false',
    });

    res.status(201).json({ success: true, data: normalizePropertyOutput(property) });
  } catch (error) {
    deleteImageFiles(uploadedUrls);
    res.status(400).json({ success: false, message: error.message });
  }
}

export async function updateProperty(req, res) {
  const uploadedUrls = [];

  try {
    const property = await db.getPropertyById(req.params.id);
    if (!property) {
      return res.status(404).json({ success: false, message: 'Property not found' });
    }

    const updates = {};
    const fields = [
      'name', 'location', 'pricePerSqYard', 'totalPrice', 'size', 'type', 'category',
      'phase', 'coordinates',
    ];
    fields.forEach((f) => {
      if (req.body[f] !== undefined) updates[f] = req.body[f].trim?.() ?? req.body[f];
    });

    if (updates.pricePerSqYard !== undefined) updates.pricePerSqYard = formatRupees(updates.pricePerSqYard);
    if (updates.totalPrice !== undefined) updates.totalPrice = formatRupees(updates.totalPrice);
    if (updates.size !== undefined) updates.size = formatSize(updates.size);

    if (req.body.featured !== undefined) {
      updates.featured = req.body.featured === 'true' || req.body.featured === true;
    }
    if (req.body.isActive !== undefined) {
      updates.isActive = req.body.isActive !== 'false' && req.body.isActive !== false;
    }

    const currentImages = getPropertyImages(property);
    const keepImages = parseKeepImages(req.body.keepImages);
    const newFiles = req.files || [];

    if (keepImages.length > 0 || newFiles.length > 0) {
      const newUrls = newFiles.map((file) => {
        const url = buildImageUrl(req, file.filename);
        uploadedUrls.push(url);
        return url;
      });

      const finalImages = [...keepImages, ...newUrls].slice(0, MAX_IMAGES);

      if (finalImages.length === 0) {
        deleteImageFiles(uploadedUrls);
        return res.status(400).json({ success: false, message: 'At least one image is required' });
      }

      const removed = currentImages.filter((url) => !finalImages.includes(url));
      deleteImageFiles(removed);

      updates.images = finalImages;
      updates.image = finalImages[0];
    }

    const updated = await db.updateProperty(req.params.id, updates);
    res.json({ success: true, data: normalizePropertyOutput(updated) });
  } catch (error) {
    deleteImageFiles(uploadedUrls);
    res.status(400).json({ success: false, message: error.message });
  }
}

export async function deleteProperty(req, res) {
  try {
    const property = await db.getPropertyById(req.params.id);
    if (!property) {
      return res.status(404).json({ success: false, message: 'Property not found' });
    }

    deleteImageFiles(getPropertyImages(property));
    await db.deleteProperty(req.params.id);

    res.json({ success: true, message: 'Property deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

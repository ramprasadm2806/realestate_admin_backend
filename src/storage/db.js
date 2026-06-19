import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, '../../data/db.json');

function readDB() {
  const raw = fs.readFileSync(DB_PATH, 'utf-8');
  return JSON.parse(raw);
}

function writeDB(data) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}

export const db = {
  getProperties(filter = {}) {
    let items = readDB().properties;
    if (filter.isActive !== undefined) items = items.filter((p) => p.isActive === filter.isActive);
    if (filter.featured) items = items.filter((p) => p.featured);
    if (filter.type) items = items.filter((p) => p.type === filter.type);
    if (filter.category) items = items.filter((p) => p.category === filter.category);
    return items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  getPropertyById(id) {
    return readDB().properties.find((p) => p._id === id) || null;
  },

  createProperty(data) {
    const dbData = readDB();
    const property = {
      _id: randomUUID(),
      ...data,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    dbData.properties.push(property);
    writeDB(dbData);
    return property;
  },

  updateProperty(id, updates) {
    const dbData = readDB();
    const index = dbData.properties.findIndex((p) => p._id === id);
    if (index === -1) return null;
    dbData.properties[index] = {
      ...dbData.properties[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    writeDB(dbData);
    return dbData.properties[index];
  },

  deleteProperty(id) {
    const dbData = readDB();
    const index = dbData.properties.findIndex((p) => p._id === id);
    if (index === -1) return null;
    const [removed] = dbData.properties.splice(index, 1);
    writeDB(dbData);
    return removed;
  },

  getAdminByEmail(email) {
    return readDB().admins.find((a) => a.email === email.toLowerCase()) || null;
  },

  getAdminById(id) {
    return readDB().admins.find((a) => a._id === id) || null;
  },

  async createAdmin({ email, password, name }) {
    const dbData = readDB();
    const admin = {
      _id: randomUUID(),
      email: email.toLowerCase(),
      password: await bcrypt.hash(password, 12),
      name: name || 'Admin',
      createdAt: new Date().toISOString(),
    };
    dbData.admins.push(admin);
    writeDB(dbData);
    return admin;
  },

  async comparePassword(admin, candidate) {
    return bcrypt.compare(candidate, admin.password);
  },

  countProperties() {
    return readDB().properties.length;
  },

  insertManyProperties(items) {
    const dbData = readDB();
    const now = new Date().toISOString();
    const withIds = items.map((item) => ({
      _id: randomUUID(),
      ...item,
      createdAt: now,
      updatedAt: now,
    }));
    dbData.properties.push(...withIds);
    writeDB(dbData);
    return withIds;
  },
};

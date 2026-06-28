import jwt from 'jsonwebtoken';
import { db } from '../storage/db.js';

function signToken(id) {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

export async function login(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required' });
    }

    const admin = await db.getAdminByEmail(email);
    if (!admin || !(await db.comparePassword(admin, password))) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const token = signToken(admin._id);

    res.json({
      success: true,
      token,
      admin: { id: admin._id, email: admin.email, name: admin.name },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

export async function getMe(req, res) {
  try {
    const admin = await db.getAdminById(req.admin.id);
    if (!admin) {
      return res.status(404).json({ success: false, message: 'Admin not found' });
    }
    const { password, ...safe } = admin;
    res.json({ success: true, admin: safe });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

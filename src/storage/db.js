import bcrypt from 'bcryptjs';
import { supabase } from '../config/supabaseClient.js';

const PROPERTIES = 'properties';
const ADMINS = 'admins';

function fail(error) {
  // Surface Supabase errors as normal Errors so controllers' try/catch handle them.
  throw new Error(error.message || 'Database error');
}

export const db = {
  async getProperties(filter = {}) {
    let query = supabase.from(PROPERTIES).select('*');

    if (filter.isActive !== undefined) query = query.eq('isActive', filter.isActive);
    if (filter.featured) query = query.eq('featured', true);
    if (filter.type) query = query.eq('type', filter.type);
    if (filter.category) query = query.eq('category', filter.category);

    const { data, error } = await query.order('createdAt', { ascending: false });
    if (error) fail(error);
    return data ?? [];
  },

  async getPropertyById(id) {
    const { data, error } = await supabase
      .from(PROPERTIES)
      .select('*')
      .eq('_id', id)
      .maybeSingle();
    if (error) fail(error);
    return data;
  },

  async createProperty(data) {
    const { data: row, error } = await supabase
      .from(PROPERTIES)
      .insert([data])
      .select()
      .single();
    if (error) fail(error);
    return row;
  },

  async updateProperty(id, updates) {
    const { data, error } = await supabase
      .from(PROPERTIES)
      .update(updates)
      .eq('_id', id)
      .select()
      .maybeSingle();
    if (error) fail(error);
    return data;
  },

  async deleteProperty(id) {
    const { data, error } = await supabase
      .from(PROPERTIES)
      .delete()
      .eq('_id', id)
      .select()
      .maybeSingle();
    if (error) fail(error);
    return data;
  },

  async getAdminByEmail(email) {
    const { data, error } = await supabase
      .from(ADMINS)
      .select('*')
      .eq('email', email.toLowerCase())
      .maybeSingle();
    if (error) fail(error);
    return data;
  },

  async getAdminById(id) {
    const { data, error } = await supabase
      .from(ADMINS)
      .select('*')
      .eq('_id', id)
      .maybeSingle();
    if (error) fail(error);
    return data;
  },

  async createAdmin({ email, password, name }) {
    const hashed = await bcrypt.hash(password, 12);
    const { data, error } = await supabase
      .from(ADMINS)
      .insert([{ email: email.toLowerCase(), password: hashed, name: name || 'Admin' }])
      .select()
      .single();
    if (error) fail(error);
    return data;
  },

  async comparePassword(admin, candidate) {
    return bcrypt.compare(candidate, admin.password);
  },

  async countProperties() {
    const { count, error } = await supabase
      .from(PROPERTIES)
      .select('*', { count: 'exact', head: true });
    if (error) fail(error);
    return count ?? 0;
  },

  async insertManyProperties(items) {
    const { data, error } = await supabase
      .from(PROPERTIES)
      .insert(items)
      .select();
    if (error) fail(error);
    return data ?? [];
  },
};

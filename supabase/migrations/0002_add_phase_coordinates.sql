-- =============================================================================
-- Migration: 0002_add_phase_coordinates
-- Adds the optional `phase` and `coordinates` columns to properties.
-- Run this in the Supabase SQL Editor if you already created the table with
-- 0001_init.sql. Safe to run more than once.
-- =============================================================================

alter table public.properties
  add column if not exists "phase"       text,
  add column if not exists "coordinates" text;

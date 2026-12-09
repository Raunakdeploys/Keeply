# Keeply living spec

Keeply is an ownership-management dashboard for purchase receipts, return deadlines, and warranties. The demo uses a real Mongo-backed API with an idempotent demo seed, no login gate, and a responsive paper-trail interface.

## Data model
Purchases contain seller, invoice number, purchase date, integer paise Money, notes, items, files, version, and timestamps. Items contain category, price, return deadline, and warranties with calculated coverage status. Notifications and notification settings are persisted.

## Key flows
Dashboard shows what needs attention soon; Add purchase creates a purchase and refreshes the dashboard; Purchases view searches and filters saved records; Settings updates reminder preferences. Receipt upload opens a file picker, shows extraction progress, presents editable extracted seller/item/amount/date/warranty fields, and confirms through the real purchase-create flow.

## Current limitation
Receipt extraction is a FRONTEND MOCK based on the selected filename/demo receipt values; the contract-shaped file upload and OCR backend are not yet connected.

## Auth
Demo mode returns a fixed User from GET /api/v1/auth/me. No credentials are required.
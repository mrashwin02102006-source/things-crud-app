const express = require('express');
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const app = express();
const port = Number(process.env.PORT) || 3000;
const dataDir = path.join(__dirname, 'data');
fs.mkdirSync(dataDir, { recursive: true });
const db = new DatabaseSync(path.join(dataDir, 'items.db'));

db.exec(`
  CREATE TABLE IF NOT EXISTS items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 120),
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  )
`);

const listItems = db.prepare('SELECT id, name, created_at AS createdAt, updated_at AS updatedAt FROM items ORDER BY id DESC');
const getItem = db.prepare('SELECT id, name, created_at AS createdAt, updated_at AS updatedAt FROM items WHERE id = ?');
const createItem = db.prepare('INSERT INTO items (name) VALUES (?)');
const updateItem = db.prepare("UPDATE items SET name = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?");
const deleteItem = db.prepare('DELETE FROM items WHERE id = ?');

app.use(express.json({ limit: '16kb' }));
app.use(express.static(path.join(__dirname, 'public')));

function parseId(rawId) {
  const id = Number(rawId);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function readName(body) {
  if (!body || typeof body.name !== 'string') return null;
  const name = body.name.trim();
  return name.length >= 1 && name.length <= 120 ? name : null;
}

app.get('/api/items', (req, res) => {
  res.json(listItems.all());
});

app.get('/api/items/:id', (req, res) => {
  const id = parseId(req.params.id);
  const item = id && getItem.get(id);
  if (!item) return res.status(404).json({ error: 'Item not found' });
  return res.json(item);
});

app.post('/api/items', (req, res) => {
  const name = readName(req.body);
  if (!name) return res.status(400).json({ error: 'Name must be a non-empty string of at most 120 characters' });
  const result = createItem.run(name);
  return res.status(201).json(getItem.get(Number(result.lastInsertRowid)));
});

app.put('/api/items/:id', (req, res) => {
  const id = parseId(req.params.id);
  if (!id || !getItem.get(id)) return res.status(404).json({ error: 'Item not found' });
  const name = readName(req.body);
  if (!name) return res.status(400).json({ error: 'Name must be a non-empty string of at most 120 characters' });
  updateItem.run(name, id);
  return res.json(getItem.get(id));
});

app.delete('/api/items/:id', (req, res) => {
  const id = parseId(req.params.id);
  if (!id || !getItem.get(id)) return res.status(404).json({ error: 'Item not found' });
  deleteItem.run(id);
  return res.status(204).end();
});

app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'Request body must be valid JSON' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request body is too large' });
  }
  return next(err);
});

app.listen(port, () => {
  console.log(`CRUD app listening on http://localhost:${port}`);
});

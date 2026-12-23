// In-memory store with a DB-like async interface so it is easy to swap for SQL later.
export function createStore() {
  const items = new Map();

  return {
    async save(record) {
      items.set(record.id, { ...record });
      return { ...record };
    },
    async findById(id) {
      const found = items.get(id);
      return found ? { ...found } : null;
    },
    async list() {
      return Array.from(items.values(), (item) => ({ ...item }));
    },
    async clear() {
      items.clear();
    }
  };
}

export class InMemoryRepository {
  constructor() {
    this.store = new Map();
  }

  async save(record) {
    this.store.set(record.id, { ...record });
    return { ...record };
  }

  async findById(id) {
    const found = this.store.get(id);
    return found ? { ...found } : null;
  }

  async list() {
    return Array.from(this.store.values(), (item) => ({ ...item }));
  }

  async clear() {
    this.store.clear();
  }
}

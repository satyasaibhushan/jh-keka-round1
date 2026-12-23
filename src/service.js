import crypto from "node:crypto";

export class EchoService {
  constructor({ repository, httpClient, logger }) {
    this.repository = repository;
    this.httpClient = httpClient;
    this.logger = logger;
  }

  async createEcho({ message }) {
    const record = {
      id: crypto.randomUUID(),
      message,
      createdAt: new Date().toISOString()
    };

    await this.repository.save(record);
    this.logger.info({ id: record.id }, "echo_saved");
    return record;
  }

  async getEcho(id) {
    return this.repository.findById(id);
  }

  async listEchoes() {
    return this.repository.list();
  }
}

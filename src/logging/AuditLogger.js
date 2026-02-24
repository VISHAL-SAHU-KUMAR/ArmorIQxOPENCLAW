import fs from "node:fs/promises";
import path from "node:path";

export class AuditLogger {
  constructor({ logDir, runLabel }) {
    this.logDir = logDir;
    this.filePath = path.join(
      logDir,
      `${new Date().toISOString().replace(/[:.]/g, "-")}-${runLabel}.jsonl`
    );
  }

  async log(eventType, payload) {
    await fs.mkdir(this.logDir, { recursive: true });
    const record = {
      timestamp: new Date().toISOString(),
      eventType,
      payload
    };
    await fs.appendFile(this.filePath, `${JSON.stringify(record)}\n`, "utf8");
  }
}

/** Server-owned storage. Implement replace atomically and never persist bearer tickets. */
export interface CheckpointStore {
  read(): string | undefined;
  replace(serialized: string): void;
}
export class Checkpoint<T> {
  constructor(
    private store: CheckpointStore,
    private schema: number,
    private validate: (value: unknown) => T,
    private migrate?: (payload: unknown, from: number) => unknown,
  ) {
    if (!Number.isSafeInteger(schema) || schema < 1) throw RangeError('Schema version');
  }
  read(): T | undefined {
    const text = this.store.read();
    if (text === undefined) return;
    if (text.length > 262144) throw RangeError('Checkpoint limit');
    const record = JSON.parse(text);
    if (
      !Number.isSafeInteger(record?.version) ||
      record.version < 1 ||
      record.version > this.schema ||
      !Object.hasOwn(record, 'payload')
    )
      throw Error('Unsupported checkpoint');
    let payload: unknown = record.payload;
    if (record.version < this.schema) {
      if (!this.migrate) throw Error('Missing migration');
      payload = this.migrate(payload, record.version);
    }
    return this.validate(payload);
  }
  write(value: T) {
    const payload = this.validate(value);
    const text = JSON.stringify({ version: this.schema, payload });
    if (payload === undefined || text.length > 262144) throw RangeError('Checkpoint limit');
    this.store.replace(text);
  }
}

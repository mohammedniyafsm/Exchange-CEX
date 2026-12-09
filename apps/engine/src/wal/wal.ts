import { closeSync, existsSync, fsyncSync, mkdirSync, openSync, readFileSync, renameSync, writeFileSync, writeSync } from "fs";
import { dirname } from "path";

export interface WalEntry {
    seq: number;
    streamId: string;
    orderId?: string;
    timestamp: number;
    clientId: string;
    message: {
        type: string;
        data: any;
    };
}

export class WriteAheadLog {
    private readonly walPath: string;
    private nextSeq: number;

    constructor(walPath: string, initialSeq = 0) {
        this.walPath = walPath;
        mkdirSync(dirname(this.walPath), { recursive: true });
        let maxExistingSeq = initialSeq;
        if (existsSync(this.walPath)) {
            const content = readFileSync(this.walPath, "utf-8");
            for (const line of content.split("\n")) {
                const trimmed = line.trim();
                if (!trimmed) continue;
                try {
                    const parsed = JSON.parse(trimmed) as Partial<WalEntry>;
                    if (typeof parsed.seq === "number" && parsed.seq > maxExistingSeq) {
                        maxExistingSeq = parsed.seq;
                    }
                } catch {
                    // Ignore trailing partial line if a prior crash interrupted a write.
                }
            }
        }
        this.nextSeq = maxExistingSeq + 1;
    }

    append(entry: Omit<WalEntry, "seq">): WalEntry {
        const record: WalEntry = {
            seq: this.nextSeq++,
            ...entry,
        };
        const fd = openSync(this.walPath, "a");
        try {
            writeSync(fd, JSON.stringify(record) + "\n", undefined, "utf-8");
            fsyncSync(fd);
        } finally {
            closeSync(fd);
        }
        return record;
    }

    readAfter(lastSeq: number): WalEntry[] {
        if (!existsSync(this.walPath)) {
            return [];
        }
        const entries: WalEntry[] = [];
        const content = readFileSync(this.walPath, "utf-8");
        for (const line of content.split("\n")) {
            const trimmed = line.trim();
            if (!trimmed) continue;
            try {
                const parsed = JSON.parse(trimmed) as WalEntry;
                if (typeof parsed.seq === "number" && parsed.seq > lastSeq) {
                    entries.push(parsed);
                }
            } catch {
                // Ignore trailing partial line on crash recovery.
            }
        }
        return entries.sort((a, b) => a.seq - b.seq);
    }

    getAllStreamIds(): Set<string> {
        const ids = new Set<string>();
        if (!existsSync(this.walPath)) {
            return ids;
        }
        const content = readFileSync(this.walPath, "utf-8");
        for (const line of content.split("\n")) {
            const trimmed = line.trim();
            if (!trimmed) continue;
            try {
                const parsed = JSON.parse(trimmed) as Partial<WalEntry>;
                if (typeof parsed.streamId === "string" && parsed.streamId) {
                    ids.add(parsed.streamId);
                }
            } catch {
                // Ignore trailing partial line on crash recovery.
            }
        }
        return ids;
    }

    compact(upToSeq: number): void {
        if (!existsSync(this.walPath)) return;
        const retained = this.readAfter(upToSeq);
        const tmpPath = `${this.walPath}.${process.pid}.tmp`;
        const content = retained.map((entry) => JSON.stringify(entry)).join("\n") + (retained.length ? "\n" : "");
        writeFileSync(tmpPath, content, "utf-8");
        renameSync(tmpPath, this.walPath);
    }
}

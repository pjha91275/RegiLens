import { ObjectId } from "mongodb";
import { getDatabase, isMongoConfigured } from "./mongodb";
import type { BatchCheckResult, BatchSummary, ParsedIdentifier } from "./parser";

const COLLECTION_NAME = "checks";
const MAX_STORED_RESULTS = 250; // keeps Atlas documents compact even on 5,000-line uploads

export interface CheckHistoryItem {
  id: string;
  label: string;
  createdAt: string;
  summary: BatchSummary;
  sampleIdentifiers: string[];
  resultsTruncated: boolean;
}

export interface StoredCheckDocument extends CheckHistoryItem {
  rawInputPreview: string;
  results: ParsedIdentifier[];
}

let indexesEnsured = false;

async function ensureIndexes() {
  if (indexesEnsured) return;
  const db = await getDatabase();
  if (!db) return;
  const col = db.collection(COLLECTION_NAME);
  await col.createIndex({ createdAtDate: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 30 });
  await col.createIndex({ createdAtDate: -1 });
  indexesEnsured = true;
}

export async function saveCheckBatch(
  rawText: string,
  batch: BatchCheckResult
): Promise<{ id: string; persisted: boolean }> {
  if (!isMongoConfigured()) {
    return { id: "", persisted: false };
  }

  try {
    const db = await getDatabase();
    if (!db) return { id: "", persisted: false };

    await ensureIndexes();

    const firstValid = batch.results[0]?.normalized ?? "Batch check";
    const label =
      batch.summary.totalLines === 1
        ? firstValid
        : `${batch.summary.totalLines} identifiers · ${firstValid}`;

    const resultsTruncated = batch.results.length > MAX_STORED_RESULTS;
    const doc = {
      label,
      createdAt: batch.checkedAt,
      createdAtDate: new Date(batch.checkedAt),
      summary: batch.summary,
      sampleIdentifiers: batch.results.slice(0, 4).map((r) => r.normalized),
      rawInputPreview: rawText.slice(0, 8000),
      results: resultsTruncated ? batch.results.slice(0, MAX_STORED_RESULTS) : batch.results,
      resultsTruncated,
    };

    const res = await db.collection(COLLECTION_NAME).insertOne(doc);
    return { id: res.insertedId.toString(), persisted: true };
  } catch (error) {
    console.error("[RegiLens] Failed to persist check batch to MongoDB:", error);
    return { id: "", persisted: false };
  }
}

export async function listRecentChecks(limit = 15): Promise<{
  connected: boolean;
  items: CheckHistoryItem[];
}> {
  if (!isMongoConfigured()) {
    return { connected: false, items: [] };
  }

  try {
    const db = await getDatabase();
    if (!db) return { connected: false, items: [] };

    const docs = await db
      .collection(COLLECTION_NAME)
      .find(
        {},
        {
          projection: {
            label: 1,
            createdAt: 1,
            summary: 1,
            sampleIdentifiers: 1,
            resultsTruncated: 1,
          },
        }
      )
      .sort({ createdAtDate: -1 })
      .limit(limit)
      .toArray();

    return {
      connected: true,
      items: docs.map((d) => ({
        id: d._id.toString(),
        label: String(d.label ?? "Batch check"),
        createdAt: String(d.createdAt ?? new Date().toISOString()),
        summary: d.summary as BatchSummary,
        sampleIdentifiers: Array.isArray(d.sampleIdentifiers) ? d.sampleIdentifiers : [],
        resultsTruncated: Boolean(d.resultsTruncated),
      })),
    };
  } catch (error) {
    console.error("[RegiLens] Failed to list recent checks:", error);
    return { connected: false, items: [] };
  }
}

export async function getCheckById(id: string): Promise<StoredCheckDocument | null> {
  if (!isMongoConfigured() || !ObjectId.isValid(id)) {
    return null;
  }

  try {
    const db = await getDatabase();
    if (!db) return null;

    const doc = await db.collection(COLLECTION_NAME).findOne({ _id: new ObjectId(id) });
    if (!doc) return null;

    return {
      id: doc._id.toString(),
      label: String(doc.label ?? "Batch check"),
      createdAt: String(doc.createdAt ?? new Date().toISOString()),
      summary: doc.summary as BatchSummary,
      sampleIdentifiers: Array.isArray(doc.sampleIdentifiers) ? doc.sampleIdentifiers : [],
      rawInputPreview: String(doc.rawInputPreview ?? ""),
      results: Array.isArray(doc.results) ? (doc.results as ParsedIdentifier[]) : [],
      resultsTruncated: Boolean(doc.resultsTruncated),
    };
  } catch (error) {
    console.error("[RegiLens] Failed to fetch check by id:", error);
    return null;
  }
}

export async function deleteCheckById(id: string): Promise<boolean> {
  if (!isMongoConfigured() || !ObjectId.isValid(id)) {
    return false;
  }

  try {
    const db = await getDatabase();
    if (!db) return false;
    const result = await db.collection(COLLECTION_NAME).deleteOne({ _id: new ObjectId(id) });
    return result.deletedCount > 0;
  } catch (error) {
    console.error("[RegiLens] Failed to delete check:", error);
    return false;
  }
}

import { MongoClient, type Db } from "mongodb";

const uri = process.env.MONGODB_URI?.trim();
const dbName = process.env.MONGODB_DB_NAME?.trim() || "regilens";

declare global {
  var _regilensMongoClientPromise: Promise<MongoClient> | undefined;
}

export function isMongoConfigured(): boolean {
  return Boolean(uri && (uri.startsWith("mongodb://") || uri.startsWith("mongodb+srv://")));
}

export async function getDatabase(): Promise<Db | null> {
  if (!isMongoConfigured() || !uri) {
    return null;
  }

  if (!global._regilensMongoClientPromise) {
    const client = new MongoClient(uri, {
      maxPoolSize: 5,
      serverSelectionTimeoutMS: 4000,
    });
    global._regilensMongoClientPromise = client.connect().catch((err) => {
      global._regilensMongoClientPromise = undefined;
      throw err;
    });
  }

  const client = await global._regilensMongoClientPromise;
  return client.db(dbName);
}

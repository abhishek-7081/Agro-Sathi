const { getDb, waitForReady } = require('../config/database');
const mockDatabase = require('../config/mockDatabase');

/**
 * Unified data store for the Logistics & Shipment module.
 * Uses native MongoDB collections when available (with atomic updates and filters),
 * and seamlessly falls back to mockDatabase in offline/test environments.
 */
async function getCollection(name) {
  await waitForReady();
  const db = getDb();
  if (db) {
    return {
      isMongo: true,
      col: db.collection(name),
    };
  }
  return {
    isMongo: false,
    col: mockDatabase.__getStore(name),
  };
}

function matchInMemory(doc, filter = {}) {
  for (const [key, val] of Object.entries(filter)) {
    if (key === '$or' && Array.isArray(val)) {
      if (!val.some((clause) => matchInMemory(doc, clause))) return false;
      continue;
    }
    const docVal = doc[key];
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      if ('$in' in val) {
        if (!val.$in.includes(docVal)) return false;
      } else if ('$ne' in val) {
        if (docVal === val.$ne) return false;
      } else if ('$gte' in val || '$lte' in val) {
        if ('$gte' in val && !(docVal >= val.$gte)) return false;
        if ('$lte' in val && !(docVal <= val.$lte)) return false;
      } else if ('$regex' in val) {
        const re = new RegExp(val.$regex, val.$options || '');
        if (!re.test(String(docVal || ''))) return false;
      } else if (docVal !== val) {
        return false;
      }
    } else if (docVal !== val) {
      return false;
    }
  }
  return true;
}

exports.find = async (table, filter = {}, options = {}) => {
  const { isMongo, col } = await getCollection(table);
  const { sort = null, limit = null } = options;

  if (isMongo) {
    let cursor = col.find(filter);
    if (sort) cursor = cursor.sort(sort);
    if (limit) cursor = cursor.limit(limit);
    return cursor.toArray();
  }

  const all = await col.find({});
  let results = all.filter((item) => matchInMemory(item, filter));
  if (sort) {
    const entries = Object.entries(sort);
    results = [...results].sort((a, b) => {
      for (const [k, dir] of entries) {
        const av = a[k] ?? '';
        const bv = b[k] ?? '';
        if (av < bv) return dir === -1 ? 1 : -1;
        if (av > bv) return dir === -1 ? -1 : 1;
      }
      return 0;
    });
  }
  if (limit) results = results.slice(0, limit);
  return results;
};

exports.findOne = async (table, filter = {}) => {
  const { isMongo, col } = await getCollection(table);
  if (isMongo) {
    return col.findOne(filter);
  }
  const all = await col.find({});
  return all.find((item) => matchInMemory(item, filter)) || null;
};

exports.insertOne = async (table, doc) => {
  const { isMongo, col } = await getCollection(table);
  if (isMongo) {
    await col.insertOne({ ...doc });
    return doc;
  }
  return col.insertOne(doc);
};

exports.insertMany = async (table, docs) => {
  if (!docs || docs.length === 0) return [];
  const { isMongo, col } = await getCollection(table);
  if (isMongo) {
    await col.insertMany(docs.map((d) => ({ ...d })));
    return docs;
  }
  for (const d of docs) {
    await col.insertOne(d);
  }
  return docs;
};

exports.findOneAndUpdate = async (table, filter, setFields) => {
  const { isMongo, col } = await getCollection(table);
  if (isMongo) {
    const res = await col.findOneAndUpdate(
      filter,
      { $set: setFields },
      { returnDocument: 'after' }
    );
    // Support both mongodb driver v4/v5 ({ value }) and v6/v7 (direct doc or { value })
    if (res && typeof res === 'object' && 'value' in res) {
      return res.value;
    }
    return res || null;
  }
  const all = await col.find({});
  const target = all.find((item) => matchInMemory(item, filter));
  if (!target) return null;
  return col.findOneAndUpdate({ id: target.id || target.shipment_id }, { $set: setFields });
};

exports.updateMany = async (table, filter, setFields) => {
  const { isMongo, col } = await getCollection(table);
  if (isMongo) {
    return col.updateMany(filter, { $set: setFields });
  }
  const all = await col.find({});
  const targets = all.filter((item) => matchInMemory(item, filter));
  let modifiedCount = 0;
  for (const t of targets) {
    await col.findOneAndUpdate({ id: t.id || t.shipment_id }, { $set: setFields });
    modifiedCount++;
  }
  return { modifiedCount };
};

exports.deleteOne = async (table, filter) => {
  const { isMongo, col } = await getCollection(table);
  if (isMongo) {
    return col.deleteOne(filter);
  }
  return col.deleteOne(filter);
};

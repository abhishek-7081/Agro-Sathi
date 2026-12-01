const { MongoClient, ObjectId } = require('mongodb');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });
const mockDatabase = require('./mockDatabase');

const uri = process.env.MONGODB_URI || process.env.VITE_MONGODB_URI;
const dbName = "smart_agri";

let client;
let db;
let mongoUnavailable = !uri;
let readyResolve;
const readyPromise = new Promise((resolve) => {
  readyResolve = resolve;
});

async function ensureLogisticsIndexes(database) {
  try {
    await Promise.all([
      database.collection('vehicles').createIndex({ id: 1 }, { unique: true, sparse: true }),
      database.collection('vehicles').createIndex(
        { registration_number_normalized: 1 },
        { unique: true, partialFilterExpression: { registration_number_normalized: { $type: 'string', $gt: '' } } }
      ),
      database.collection('vehicles').createIndex({ owner_id: 1, availability_status: 1 }),
      database.collection('shipment_requests').createIndex({ id: 1 }, { unique: true, sparse: true }),
      database.collection('shipment_requests').createIndex({ request_code: 1 }, { unique: true, sparse: true }),
      database.collection('shipment_requests').createIndex({ farmer_id: 1, status: 1 }),
      database.collection('bookings').createIndex({ id: 1 }, { unique: true, sparse: true }),
      database.collection('bookings').createIndex({ booking_code: 1 }, { unique: true, sparse: true }),
      database.collection('bookings').createIndex({ vehicle_id: 1, status: 1 }),
      database.collection('bookings').createIndex({ owner_id: 1, status: 1 }),
      database.collection('bookings').createIndex({ farmer_id: 1, status: 1 }),
      database.collection('shipments').createIndex({ shipment_id: 1 }),
      database.collection('shipments').createIndex({ farmer_id: 1, status: 1 }),
      database.collection('shipments').createIndex({ provider_id: 1, status: 1 }),
      database.collection('shipments').createIndex({ vehicle_id: 1, status: 1 }),
      database.collection('shipment_tracking').createIndex({ shipment_id: 1, created_at: 1 }),
      database.collection('shipment_messages').createIndex({ shipment_id: 1, created_at: 1 }),
      database.collection('logistics_notifications').createIndex({ user_id: 1, created_at: -1 }),
    ]);
  } catch (idxErr) {
    console.warn('⚠ Logistics index setup warning:', idxErr.message);
  }
}

async function connectToMongo() {
  if (!uri) {
    console.warn('⚠ VITE_MONGODB_URI is not set. Using in-memory mockDatabase fallback.');
    mongoUnavailable = true;
    readyResolve(false);
    return;
  }
  try {
    client = new MongoClient(uri);
    await client.connect();
    db = client.db(dbName);
    mongoUnavailable = false;
    console.log('✓ Connected to MongoDB database successfully');
    
    // Auto-seed data if empty
    await seedDataIfEmpty();
    await ensureLogisticsIndexes(db);
    readyResolve(true);
  } catch (error) {
    mongoUnavailable = true;
    console.warn('⚠ Failed to connect to MongoDB. Falling back to in-memory mockDatabase:', error.message);
    readyResolve(false);
  }
}

const connectPromise = connectToMongo();

async function seedDataIfEmpty() {
  try {
    const marketsInfo = await db.collection('market_prices').find({}).limit(1).toArray();
    if (marketsInfo.length === 0) {
      console.log('Seeding market_prices...');
      // To mimic mockDatabase, we can just let it be empty, or import realMarketPrices from mockDatabase.js
      // Let's just import them here for convenience
      const mockDb = require('./mockDatabase');
      const marketRes = await mockDb.from('market_prices').select().execute();
      if (marketRes.data && marketRes.data.length > 0) {
        await db.collection('market_prices').insertMany(marketRes.data);
      }
      console.log('Seeded market_prices');
      
      const schemesRes = await mockDb.from('schemes').select().execute();
      if(schemesRes.data && schemesRes.data.length > 0) {
         await db.collection('schemes').insertMany(schemesRes.data);
         console.log('Seeded schemes');
      }
    }
  } catch (e) {
    console.error('Seeding error', e);
  }
}

// Convert Supabase queries to MongoDB queries (with in-memory mockDatabase fallback)
const mongoDatabase = {
  async waitForReady() {
    return readyPromise;
  },
  isMongoConnected() {
    return !mongoUnavailable && Boolean(db);
  },
  getDb() {
    return !mongoUnavailable && db ? db : null;
  },
  getClient() {
    return !mongoUnavailable && client ? client : null;
  },
  from(table) {
    if (mongoUnavailable || !db) {
      return mockDatabase.from(table);
    }

    let state = {
      table,
      match: {},
      sort: {},
      limitValue: null,
      offsetValue: null,
      countMode: false
    };

    const queryBuilder = {
      select(columns = '*', options = {}) {
        if (options.count) state.countMode = options.count === 'exact';
        return this;
      },
      eq(column, value) {
        state.match[column] = value;
        return this;
      },
      ilike(column, searchVal) {
        const val = searchVal.replace(/%/g, '');
        const escaped = val.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        state.match[column] = { $regex: escaped, $options: 'i' };
        return this;
      },
      gte(column, value) {
        if (!state.match[column]) state.match[column] = {};
        state.match[column].$gte = value;
        return this;
      },
      in(column, values) {
        state.match[column] = { $in: Array.isArray(values) ? values : [values] };
        return this;
      },
      or(expression) {
        if (!expression) return this;
        const clauses = expression.split(',').map((s) => s.trim()).filter(Boolean);
        const orList = [];
        for (const clause of clauses) {
          const parts = clause.split('.');
          if (parts.length >= 3 && parts[1] === 'ilike') {
            const col = parts[0];
            const val = parts.slice(2).join('.').replace(/%/g, '');
            const escaped = val.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            orList.push({ [col]: { $regex: escaped, $options: 'i' } });
          } else if (parts.length >= 3 && parts[1] === 'eq') {
            orList.push({ [parts[0]]: parts.slice(2).join('.') });
          }
        }
        if (orList.length > 0) {
          if (state.match.$or) {
            state.match.$and = [...(state.match.$and || []), { $or: orList }];
          } else {
            state.match.$or = orList;
          }
        }
        return this;
      },
      limit(num) {
        state.limitValue = num;
        return this;
      },
      range(from, to) {
        state.offsetValue = from;
        state.limitValue = (to - from) + 1;
        return this;
      },
      order(column, options = {}) {
        state.sort[column] = options.ascending !== false ? 1 : -1;
        return this;
      },
      single() {
        return {
          then(onFulfilled, onRejected) {
            const promise = Promise.resolve().then(async () => {
              if(!db) return { data: null, error: new Error('DB not connected') };
              try {
                let cursor = db.collection(state.table).find(state.match);
                if (Object.keys(state.sort).length > 0) cursor = cursor.sort(state.sort);
                const results = await cursor.limit(1).toArray();
                return { data: results[0] || null, error: null };
              } catch (e) {
                return { data: null, error: e };
              }
            });
            return promise.then(onFulfilled, onRejected);
          }
        };
      },
      async execute() {
        if(!db) return { data: null, error: new Error('DB not connected') };
        try {
          let cursor = db.collection(state.table).find(state.match);
          if (Object.keys(state.sort).length > 0) cursor = cursor.sort(state.sort);
          
          let totalCount = 0;
          if (state.countMode) {
             totalCount = await db.collection(state.table).countDocuments(state.match);
          }
          
          if (state.offsetValue !== null) cursor = cursor.skip(state.offsetValue);
          if (state.limitValue !== null) cursor = cursor.limit(state.limitValue);
          
          const data = await cursor.toArray();
          return state.countMode ? { data, error: null, count: totalCount } : { data, error: null };
        } catch (e) {
             return { data: null, error: e };
        }
      },
      then(onFulfilled, onRejected) {
        return this.execute().then(onFulfilled, onRejected);
      },
      "async": async function() {
        return this.execute();
      }
    };

    return {
      select(columns = '*', options = {}) {
        if (options.count) state.countMode = options.count === 'exact';
        return queryBuilder;
      },
      insert(records) {
        let insertPromise = null;
        const executeInsert = () => {
          if (!insertPromise) {
            insertPromise = (async () => {
              if (!db) return { data: null, error: new Error('DB not connected') };
              try {
                const now = new Date().toISOString();
                const docs = (Array.isArray(records) ? records : [records]).map((r) => ({
                  ...r,
                  id: r.id || new ObjectId().toString(),
                  created_at: r.created_at || now,
                  updated_at: r.updated_at || now,
                }));
                await db.collection(state.table).insertMany(docs);
                return { data: docs, error: null };
              } catch (e) {
                return { data: null, error: e };
              }
            })();
          }
          return insertPromise;
        };

        const resultBuilder = {
          then(onFulfilled, onRejected) {
            return executeInsert().then(onFulfilled, onRejected);
          },
          async single() {
            const res = await executeInsert();
            if (res.error) return { data: null, error: res.error };
            return { data: res.data[0] || null, error: null };
          },
          "async": async function() {
            return executeInsert();
          }
        };

        return {
          select() {
            return resultBuilder;
          },
          then(onFulfilled, onRejected) {
            return resultBuilder.then(onFulfilled, onRejected);
          }
        };
      },
      update(updates) {
        return {
          eq(column, value) {
            state.match[column] = value;
            return {
              select() {
                return {
                  then(onFulfilled, onRejected) {
                     const promise = Promise.resolve().then(async () => {
                         if(!db) return { data: null, error: new Error('DB not connected') };
                         try {
                             await db.collection(state.table).updateMany(state.match, { $set: updates });
                             const data = await db.collection(state.table).find(state.match).toArray();
                             return { data, error: null };
                         } catch(e) {
                             return { data: null, error: e };
                         }
                     });
                     return promise.then(onFulfilled, onRejected);
                  },
                  async single() {
                     if(!db) return { data: null, error: new Error('DB not connected') };
                     try {
                         await db.collection(state.table).updateOne(state.match, { $set: updates });
                         const doc = await db.collection(state.table).findOne(state.match);
                         return { data: doc, error: null };
                     } catch(e) {
                         return { data: null, error: e };
                     }
                  }
                };
              },
              then(onFulfilled, onRejected) {
                const promise = Promise.resolve().then(async () => {
                   if(!db) return { data: null, error: new Error('DB not connected') };
                   try {
                       await db.collection(state.table).updateMany(state.match, { $set: updates });
                       return { data: null, error: null };
                   } catch(e) {
                       return { data: null, error: e };
                   }
                });
                return promise.then(onFulfilled, onRejected);
              }
            };
          }
        };
      },
      delete() {
        return {
          eq(column, value) {
            return {
              then(onFulfilled, onRejected) {
                const promise = Promise.resolve().then(async () => {
                   if(!db) return { data: null, error: new Error('DB not connected') };
                   try {
                       await db.collection(state.table).deleteMany({[column]: value});
                       return { data: null, error: null };
                   } catch(e) {
                       return { data: null, error: e };
                   }
                });
                return promise.then(onFulfilled, onRejected);
              },
              "async": async function() {
                 if(!db) return { data: null, error: new Error('DB not connected') };
                 try {
                     await db.collection(state.table).deleteMany({[column]: value});
                     return { data: null, error: null };
                 } catch(e) {
                     return { data: null, error: e };
                 }
              }
            };
          }
        };
      }
    };
  }
};

module.exports = mongoDatabase;

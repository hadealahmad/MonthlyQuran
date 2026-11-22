
const fs = require('fs');
const path = require('path');

// Mock Browser Environment
const storageMap = new Map();
global.localStorage = {
    getItem: (key) => storageMap.get(key) || null,
    setItem: (key, val) => storageMap.set(key, String(val)),
    removeItem: (key) => storageMap.delete(key),
    clear: () => storageMap.clear()
};
global.window = global;
global.Logger = { error: console.error };

// Load Adapter
const adapterPath = path.resolve(__dirname, '../core/js/adapter/storage.js');
const adapterCode = fs.readFileSync(adapterPath, 'utf8');
eval(adapterCode);

// Test Logic
async function runTest() {
    console.log('Starting Storage Migration Test...');

    const MOCK_CONFIG = {
        unit_type: 'page',
        target: 'hizb',
        start_date: '2025-01-01',
        progression_name: 'Test Progression'
    };
    const KEY = 'quran_memorization_config';

    // 1. Simulate existing data from old app
    // The old app stored data as JSON strings in localStorage
    const rawOldData = JSON.stringify(MOCK_CONFIG);
    localStorage.setItem(KEY, rawOldData);
    console.log(`[Setup] Wrote legacy data to localStorage: ${rawOldData}`);

    // 2. Attempt to read using the new (patched) StorageAdapter
    try {
        const retrieved = await global.StorageAdapter.get(KEY);
        console.log(`[Read] Retrieved from StorageAdapter: ${retrieved}`);

        if (typeof retrieved !== 'string') {
            throw new Error(`Expected string, got ${typeof retrieved}`);
        }

        // 3. Parse as the Application would
        const parsed = JSON.parse(retrieved);
        console.log('[Parse] Parsed JSON:', parsed);

        // 4. Validate fields
        if (parsed.unit_type === MOCK_CONFIG.unit_type &&
            parsed.progression_name === MOCK_CONFIG.progression_name) {
            console.log('✅ SUCCESS: Data preserved and correctly readable.');
        } else {
            throw new Error('Data mismatch.');
        }


    // 5. Test Storage.getConfig() backward compatibility for legacy unit_type
    console.log("Starting Storage.getConfig() Legacy Normalization Test...");
    const constantsCode = fs.readFileSync(path.resolve(__dirname, "../core/js/constants.js"), "utf8");
    eval(constantsCode);
    const storageCode = fs.readFileSync(path.resolve(__dirname, "../core/js/storage.js"), "utf8");
    eval(storageCode);

    // Test legacy "verse" -> "ayah"
    localStorage.setItem(global.STORAGE_KEYS.CONFIG, JSON.stringify({ unit_type: "verse" }));
    const verseConfig = await global.Storage.getConfig();
    if (verseConfig.unit_type !== "ayah") {
        throw new Error("Failed to normalize legacy unit_type verse to ayah");
    }
    console.log("✅ SUCCESS: Legacy unit_type verse normalized to ayah.");

    // Test legacy "quarter_hizb" -> "rubu_al_hizb"
    localStorage.setItem(global.STORAGE_KEYS.CONFIG, JSON.stringify({ unit_type: "quarter_hizb" }));
    const quarterConfig = await global.Storage.getConfig();
    if (quarterConfig.unit_type !== "rubu_al_hizb") {
        throw new Error("Failed to normalize legacy unit_type quarter_hizb to rubu_al_hizb");
    }
    console.log("✅ SUCCESS: Legacy unit_type quarter_hizb normalized to rubu_al_hizb.");

    } catch (e) {
        console.error('❌ FAILURE:', e);
        process.exit(1);
    }
}

runTest();

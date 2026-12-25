
const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

const dbPath = path.join(__dirname, 'image_credentials.db');

let db;

const dbReady = initSqlJs().then(SQL => {
    const fileExists = fs.existsSync(dbPath);

    db = fileExists
        ? new SQL.Database(fs.readFileSync(dbPath))
        : new SQL.Database();

    db.run(`
        CREATE TABLE IF NOT EXISTS image_credentials (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_identifier TEXT UNIQUE,
            click_points TEXT,
            image_urls TEXT
        )
    `);

    saveDatabase();
    return db;
});

function saveDatabase() {
    if (db) {
        fs.writeFileSync(dbPath, Buffer.from(db.export()));
    }
}

module.exports = { dbReady, saveDatabase };

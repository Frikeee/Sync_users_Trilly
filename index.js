const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const { v4: uuidv4 } = require('uuid');
const crypto = require('crypto');

const csvPath = path.join(__dirname, 'Final_Unique_Customer_Data.csv');

function parseCSV(filePath) {
    const data = fs.readFileSync(filePath, 'utf-8');
    const lines = data.trim().split('\n');
    const headers = lines[0].split(',');
    return lines.slice(1).map(line => {
        const values = line.split(',');
        return headers.reduce((obj, key, i) => {
            obj[key.trim()] = values[i]?.trim();
            return obj;
        }, {});
    });
}

(async () => {
    const users = parseCSV(csvPath);

    const pool = await mysql.createPool({
        host: '127.0.0.1',
        user: 'discord-bot',
        password: '!x010203',
        database: 'discord_bot',
    });

    for (const user of users) {
        const email = user.Email;
        const discordId = user.discord_member_id;
        const removeTime = parseInt(user.remove_time, 10);
        const seed = crypto.randomUUID();
        let totalAmount = 0;
        if (user.Plan === 'price_1Rh2geAeVUHzlWH3hZA2PHOG') {
            totalAmount = 1000;
        } else if (user.Plan === 'price_1Rh2gfAeVUHzlWH3JOQj4q1j') {
            totalAmount = 10000;
        }


        const [existing] = await pool.execute('SELECT id FROM users WHERE email = ?', [email]);

        if (existing.length > 0) {
            await pool.execute(
                'UPDATE users SET discord_id = ? WHERE email = ?',
                [discordId, email]
            );
            console.log(`Updated discord_id for ${email}`);
        } else {
            await pool.execute(
                'INSERT INTO users (id, discord_id, role_id, remove_time, email, total_amount, seed) VALUES (?, ?, ?, ?, ?, ?, ?)',
                [uuidv4(), discordId, 1, removeTime, email, totalAmount, seed]
            );
            console.log(`Inserted new user ${email}`);
        }
    }

    await pool.end();
})();


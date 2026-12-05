
const bcrypt = require("bcrypt");
const db = require("./config/db");

async function createAdmin() {
    try {
        const username = "admin";
        const password = "Admin12345";

        const [existing] = await db.query(
            "SELECT admin_id FROM admins WHERE username = ?",
            [username]
        );

        if (existing.length > 0) {
            console.log("Admin username already exists.");
            return;
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        await db.query(
            "INSERT INTO admins (username, password) VALUES (?, ?)",
            [username, hashedPassword]
        );

        console.log("Admin account created successfully!");
        console.log("Username:", username);
        console.log("Password:", password);

    } catch (error) {
        console.error("Error creating admin:", error.message);
    } finally {
        await db.end();
    }
}

createAdmin();

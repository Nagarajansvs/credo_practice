// Usage (PowerShell):
//   $env:MONGO_URL="mongodb+srv://credouser:PASSWORD@cluster0.ahnlhtq.mongodb.net/logindb"
//   node setUserAtlas.js admin Admin@123 nagarajansvs@gmail.com

import bcrypt from "bcryptjs";
import { MongoClient } from "mongodb";

const [username, password, email] = process.argv.slice(2);
const url = process.env.MONGO_URL;

if (!url || !username || !password || !email) {
  console.log("Usage: node setUserAtlas.js <username> <password> <email>");
  console.log("MONGO_URL env set pannunga");
  process.exit(1);
}

const client = new MongoClient(url);

try {
  await client.connect();
  const users = client.db("logindb").collection("users");

  const hashed = await bcrypt.hash(password, 10);
  await users.updateOne(
    { username },
    { $set: { password: hashed, email } },
    { upsert: true },
  );

  const user = await users.findOne({ username });
  const ok = await bcrypt.compare(password, user.password);
  console.log("username :", user.username);
  console.log("email    :", user.email);
  console.log("password check:", ok ? "✅ OK" : "❌ FAIL");
} finally {
  await client.close();
}

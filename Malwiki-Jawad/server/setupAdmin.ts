// server/setupAdmin.ts - Run this script to create admin user
import "dotenv/config";
import connectDB from "./db";
import { User } from "./models";
import bcrypt from "bcryptjs";

async function createAdminUser() {
  try {
    await connectDB();
    
    const adminUsername = process.env.ADMIN_USERNAME || "admin";
    const adminPassword = process.env.ADMIN_PASSWORD || "admin123456";
    
    // Check if admin already exists
    const existingAdmin = await User.findOne({ username: adminUsername });
    
    if (existingAdmin) {
      console.log(`Admin user '${adminUsername}' already exists`);
      process.exit(0);
    }
    
    // Create admin user
    const hashedPassword = await bcrypt.hash(adminPassword, 10);
    
    await User.create({
      username: adminUsername,
      password: hashedPassword,
      role: "admin",
      email: process.env.ADMIN_EMAIL || "admin@malwiki.com",
    });
    
    console.log(`✅ Admin user created successfully!`);
    console.log(`Username: ${adminUsername}`);
    console.log(`Password: ${adminPassword}`);
    console.log(`\n⚠️  IMPORTANT: Change the password after first login!`);
    
    process.exit(0);
  } catch (error) {
    console.error("Error creating admin user:", error);
    process.exit(1);
  }
}

createAdminUser();

// Add to package.json scripts:
// "setup:admin": "tsx server/setupAdmin.ts"
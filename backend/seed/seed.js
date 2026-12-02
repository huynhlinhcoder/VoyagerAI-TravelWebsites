const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
require("dotenv").config();

const User = require("../models/User");

class SeedAdmin {
  async connect() {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB Connected");
  }

  async createAdmin() {
    const email = "admin@example1.com";

    const exists = await User.findOne({ email });

    if (exists) {
      console.log("Admin already exists");
      return;
    }

    const password = await bcrypt.hash("Admin@098765", 10);

    await User.create({
      name: "System Administrator",
      email,
      password,
      role: "admin"
    });

    console.log("Admin created");
  }

  async run() {
    try {
      await this.connect();
      await this.createAdmin();
    } finally {
      await mongoose.disconnect();
    }
  }
}

new SeedAdmin().run();
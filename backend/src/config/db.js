

const mongoose = require("mongoose");

const connectDB = async () => {
  const connection = mongoose.connection;

  connection.on("disconnected", () => {
    console.warn("MongoDB disconnected. Waiting for reconnection...");
  });

  connection.on("reconnected", () => {
    console.log("MongoDB reconnected successfully.");
  });

  connection.on("error", (error) => {
    console.error("MongoDB connection error:", error.message);
  });

  try {
    const connected = await mongoose.connect(
      process.env.MONGODB_URI
    );

    console.log(
      `MongoDB connected: ${connected.connection.host}`
    );
  } catch (error) {
    console.error(
      "Initial MongoDB connection failed:",
      error.message
    );
    process.exit(1);
  }
};

module.exports = connectDB;

const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema({
  text: String,
  slug: {
    type: String,
    unique: true,
    sparse: true,
  },
});

module.exports = mongoose.model("Message", messageSchema);

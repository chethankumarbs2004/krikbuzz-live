
const mongoose = require("mongoose");
const Match = require("../models/Match");

async function findMatch(matchId) {
  if (matchId === "demo") {
    return Match.findOne({ slug: "demo" });
  }

  if (!mongoose.isValidObjectId(matchId)) {
    return null;
  }

  return Match.findById(matchId);
}

module.exports = findMatch;

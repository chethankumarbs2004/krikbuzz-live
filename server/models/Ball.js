const mongoose = require('mongoose');

const ballSchema = new mongoose.Schema(
    {
        matchId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Match',
            required: true,
            index: true
        },

        innings: {
            type: Number,
            required: true
        },

        seq: {
            type: Number,
            required: true
        },

        over: {
            type: Number,
            required: true
        },

        ball: {
            type: Number,
            required: true
        },

        batter: {
            type: String,
            required: true
        },

        bowler: {
            type: String,
            required: true
        },

        runs: {
            type: Number,
            default: 0
        },

        extras: {
            type: Number,
            default: 0
        },

        wickets: {
            type: Number,
            default: 0
        },

        isLegal: {
            type: Boolean,
            default: true
        },

        commentary: {
            type: String,
            default: ''
        }
    },
    {
        timestamps: true
    }
);

// Every delivery sequence must be unique within a match.
ballSchema.index(
    { matchId: 1, seq: 1 },
    { unique: true }
);

const Ball = mongoose.model('Ball', ballSchema);

module.exports = Ball;
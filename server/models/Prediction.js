
const mongoose = require('mongoose');

const predictionSchema = new mongoose.Schema({

    matchId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Match',
        required: true
    },

    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },

    innings: {
        type: Number,
        required: true
    },

    over: {
        type: Number,
        required: true
    },

    bucket: {
    type: String,
    required: true,
    enum: ['0-5', '6-10', '11+']
},

    points: {
        type: Number,
        default: 0
    }

}, {
    timestamps: true
});

// One prediction per user per match, innings and over
predictionSchema.index(
    {
        matchId: 1,
        userId: 1,
        innings: 1,
        over: 1
    },
    {
        unique: true
    }
);

module.exports = mongoose.model(
    'Prediction',
    predictionSchema
);

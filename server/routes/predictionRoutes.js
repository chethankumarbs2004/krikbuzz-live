
const express = require('express');
const router = express.Router();

const Match = require('../models/Match');
const Ball = require('../models/Ball');
const Prediction = require('../models/Prediction');

const {
    protect,
    adminOnly
} = require('../middleware/authMiddleware');

const {
    calculatePredictionPoints
} = require('../utils/predictionCalculator');


// 1. SUBMIT PREDICTION
router.post('/:id/predictions', protect, async (req, res) => {
    try {
        const { innings, over, bucket } = req.body;
        const matchId = req.params.id;

        if (
            !Number.isInteger(innings) ||
            innings < 1 ||
            !Number.isInteger(over) ||
            over < 0 ||
            !['0-5', '6-10', '11+'].includes(bucket)
        ) {
            return res.status(400).json({
                message: 'Invalid innings, over or prediction bucket'
            });
        }

        const match = await Match.findById(matchId);

        if (!match) {
            return res.status(404).json({
                message: 'Match not found'
            });
        }

        const existingBall = await Ball.findOne({
            matchId,
            innings,
            over
        });

        if (existingBall) {
            return res.status(403).json({
                message: 'Predictions are locked for this over'
            });
        }

        const prediction = await Prediction.create({
            matchId,
            userId: req.user._id,
            innings,
            over,
            bucket
        });

        return res.status(201).json({
            message: 'Prediction submitted successfully',
            prediction
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: 'You have already predicted for this over'
            });
        }

        console.error('Prediction error:', error.message);

        return res.status(500).json({
            message: 'Failed to submit prediction'
        });
    }
});


// 2. SETTLE PREDICTIONS (ADMIN ONLY)
router.post('/:id/predictions/settle', protect, adminOnly, async (req, res) => {
    try {
        const { innings, over } = req.body;
        const matchId = req.params.id;

        if (
            !Number.isInteger(innings) ||
            innings < 1 ||
            !Number.isInteger(over) ||
            over < 0
        ) {
            return res.status(400).json({
                message: 'Invalid innings or over'
            });
        }

        const match = await Match.findById(matchId);

        if (!match) {
            return res.status(404).json({
                message: 'Match not found'
            });
        }

        const balls = await Ball.find({
            matchId,
            innings,
            over
        });

        if (balls.length === 0) {
            return res.status(404).json({
                message: 'No deliveries found for this over'
            });
        }

        const legalBalls = balls.filter(
            ball => ball.isLegal
        ).length;

        if (legalBalls < 6) {
            return res.status(400).json({
                message: 'Over is not completed yet'
            });
        }

        const actualRuns = balls.reduce(
            (total, ball) => total + ball.runs + ball.extras,
            0
        );

        const predictions = await Prediction.find({
            matchId,
            innings,
            over
        });

        const updates = predictions.map(prediction => ({
            updateOne: {
                filter: { _id: prediction._id },
                update: {
                    $set: {
                        points: calculatePredictionPoints(
                            prediction.bucket,
                            actualRuns
                        )
                    }
                }
            }
        }));

        if (updates.length > 0) {
            await Prediction.bulkWrite(updates);
        }

        return res.status(200).json({
            message: 'Predictions scored successfully',
            actualRuns,
            predictionsScored: predictions.length
        });

    } catch (error) {
        console.error('Settlement error:', error.message);

        return res.status(500).json({
            message: 'Failed to settle predictions'
        });
    }
});


// 3. GET LEADERBOARD
router.get('/:id/leaderboard', async (req, res) => {
    try {
        const matchId = req.params.id;

        const predictions = await Prediction.find({
            matchId
        }).populate('userId', 'name');

        const leaderboard = {};

        predictions.forEach(prediction => {
            if (!prediction.userId) return;

            const userId = prediction.userId._id.toString();

            if (!leaderboard[userId]) {
                leaderboard[userId] = {
                    userId,
                    name: prediction.userId.name,
                    totalPoints: 0,
                    predictions: 0
                };
            }

            leaderboard[userId].totalPoints += prediction.points;
            leaderboard[userId].predictions += 1;
        });

        const rankings = Object.values(leaderboard)
            .sort((a, b) => b.totalPoints - a.totalPoints);

        const result = rankings.map((fan, index) => ({
            rank: index + 1,
            ...fan
        }));

        return res.status(200).json({
            leaderboard: result
        });

    } catch (error) {
        console.error('Leaderboard error:', error.message);

        return res.status(500).json({
            message: 'Failed to fetch leaderboard'
        });
    }
});

module.exports = router;

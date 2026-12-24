
function calculateLiveScore(balls) {

    let runs = 0;
    let wickets = 0;
    let legalBalls = 0;

    balls.forEach((ball) => {

        // Add batter runs and extras
        runs += Number(ball.runs || 0) + Number(ball.extras || 0);

        // Count wickets
        wickets += Number(ball.wickets || 0);

        // Count only legal deliveries
        if (ball.isLegal) {
            legalBalls++;
        }

    });

    // Convert legal balls into overs
    const completedOvers = Math.floor(legalBalls / 6);
    const remainingBalls = legalBalls % 6;

    const overs = `${completedOvers}.${remainingBalls}`;

    // Calculate run rate
    const runRate = legalBalls > 0
        ? (runs / (legalBalls / 6)).toFixed(2)
        : '0.00';

    return {
        runs,
        wickets,
        legalBalls,
        overs,
        runRate
    };
}

export default calculateLiveScore;

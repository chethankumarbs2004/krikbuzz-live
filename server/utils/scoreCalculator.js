const calculateScore = (balls) => {
    let totalRuns = 0;
    let totalWickets = 0;
    let legalBalls = 0;

    balls.forEach((ball) => {
        totalRuns += ball.runs + ball.extras;
        totalWickets += ball.wickets;

        if (ball.isLegal) {
            legalBalls++;
        }
    });

    // Convert legal balls into cricket overs.
    const overs = `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;

    // Calculate run rate.
    const runRate = legalBalls > 0
        ? Number((totalRuns / (legalBalls / 6)).toFixed(2))
        : 0;

    return {
        runs: totalRuns,
        wickets: totalWickets,
        overs,
        legalBalls,
        runRate
    };
};

module.exports = calculateScore;
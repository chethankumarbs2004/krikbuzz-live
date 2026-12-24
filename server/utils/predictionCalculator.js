
function getActualBucket(runs) {
    if (runs <= 5) {
        return '0-5';
    }

    if (runs <= 10) {
        return '6-10';
    }

    return '11+';
}

function calculatePredictionPoints(predictedBucket, actualRuns) {
    const actualBucket = getActualBucket(actualRuns);

    const buckets = ['0-5', '6-10', '11+'];

    if (predictedBucket === actualBucket) {
        return 10;
    }

    const predictedIndex = buckets.indexOf(predictedBucket);
    const actualIndex = buckets.indexOf(actualBucket);

    if (Math.abs(predictedIndex - actualIndex) === 1) {
        return 3;
    }

    return 0;
}

module.exports = {
    getActualBucket,
    calculatePredictionPoints
};

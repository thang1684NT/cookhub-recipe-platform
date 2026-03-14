import React from 'react';
import type { RatingSummary } from '../types/rating.types';
import styles from '../styles/RatingDisplay.module.scss';

interface RatingDisplayProps {
    summary: RatingSummary;
}

const RatingDisplay: React.FC<RatingDisplayProps> = ({ summary }) => {
    const { averageScore, totalRatings, starDistribution } = summary;

    // Calculate percentage for each star rating
    const getPercentage = (starLevel: number): number => {
        if (totalRatings === 0) return 0;
        const count = starDistribution[starLevel] || 0;
        return (count / totalRatings) * 100;
    };

    // Render stars
    const renderStars = (count: number = 5, filled: boolean = true) => {
        return Array.from({ length: count }, (_, index) => (
            <span key={index} className={filled ? styles.starFilled : styles.starEmpty}>
                ★
            </span>
        ));
    };

    return (
        <div className={styles.ratingContainer}>
            {/* Left Side: Overall Rating */}
            <div className={styles.overallRating}>
                <div className={styles.scoreDisplay}>
                    <span className={styles.score}>{averageScore.toFixed(1)}</span>
                    <span className={styles.maxScore}>/5.0</span>
                </div>
                <div className={styles.starsDisplay}>
                    {renderStars(5, true)}
                </div>
                <div className={styles.ratingsCount}>
                    {totalRatings} ratings
                </div>
            </div>

            {/* Right Side: Star Distribution */}
            <div className={styles.distributionContainer}>
                {[5, 4, 3, 2, 1].map((starLevel) => {
                    const count = starDistribution[starLevel] || 0;
                    const percentage = getPercentage(starLevel);

                    // Màu vàng nếu có vote (count > 0), xám nếu không
                    const barColor = count > 0 ? '#FDB022' : '#D0D0D0';

                    // Đảm bảo thanh bar hiển thị tối thiểu 10% khi có vote để dễ nhìn
                    const displayWidth = count > 0 ? Math.max(percentage, 10) : 0;

                    return (
                        <div key={starLevel} className={styles.distributionRow}>
                            <div className={styles.starLabel}>
                                <span className={styles.starIcon}>★</span>
                                <span className={styles.starNumber}>{starLevel}</span>
                            </div>
                            <div className={styles.barContainer}>
                                <div
                                    className={styles.barFill}
                                    style={{
                                        width: `${displayWidth}%`,
                                        backgroundColor: barColor
                                    }}
                                />
                            </div>
                            <div className={styles.voteCount}>
                                <span className={styles.count}>{count}</span>
                                <span className={styles.votesLabel}> votes</span>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default RatingDisplay;
